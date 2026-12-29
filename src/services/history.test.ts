import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PeriodDayConflict } from '../lib/errors';
import type { CycleData, HealthRecord } from '../lib/types';
import { db, decryptCycleData, decryptRecord, encryptCycleData } from '../vault';
import { createServices } from './createServices';
import type { NewRecord, Observe } from './types';

const { vault, records, cycles, profile } = createServices();
const day = (offset: number, hour = 0) => new Date(2026, 2, 1 + offset, hour).getTime();
const period = (offset: number, hour = 0): NewRecord => ({
  type: 'period', data: { date: day(offset, hour), flowIntensity: 'medium' }, tags: [],
});
const note = (content: string): NewRecord => ({ type: 'note', data: { date: day(0), content }, tags: [] });
const user = { id: 'primary', weekStartsOn: 1 as const, createdAt: 1, updatedAt: 2 };
const garbage = { id: 'garbage', nonce: 'AAAA', ciphertext: 'AAAA', version: 3 };

const current = <T>(observe: Observe<T>) =>
  new Promise<T>((resolve, reject) => {
    const off = observe((data) => { queueMicrotask(() => off()); resolve(data); }, reject);
  });
const history = () => current<CycleData[]>(cycles.observe);
/** Save a start as setup does: supplied by the user, not logged. */
const supply = async (offset: number) => {
  await profile.save(user, day(offset));
  return (await history()).find((cycle) => cycle.startDate === day(offset))!;
};
const rows = async () => [await db.records.toArray(), await db.cycles.toArray()];

describe('records, cycles and profile services', () => {
  beforeAll(async () => {
    await vault.init();
    await vault.erase();
    await vault.create('history vault password');
  });
  beforeEach(async () => {
    await Promise.all([db.records.clear(), db.cycles.clear(), db.userProfile.clear()]);
  });

  it('derives cycles from logged days, inserting and removing a backdated one', async () => {
    await records.add([period(56)]);
    await records.add([period(0)]);
    const [first, last] = await history();
    const middle = await records.add([period(28), period(29), period(30)]);
    expect(await history()).toMatchObject([
      { id: first.id, cycleNumber: 1, startDate: day(0), cycleLength: 28 },
      { cycleNumber: 2, startDate: day(28), endDate: day(56), periodLength: 3 },
      { id: last.id, cycleNumber: 3, startDate: day(56) },
    ]);
    const inserted = (await history())[1];

    await records.remove(middle[0].id);
    expect((await history())[1]).toMatchObject({ startDate: day(29), periodLength: 2 });
    await records.remove(middle[1].id);
    await records.remove(middle[2].id);
    expect(await history()).toEqual([first, last]);
    expect(decryptCycleData((await db.cycles.get(inserted.id))!)).toEqual({
      id: inserted.id, cycleNumber: 0, startDate: 0, deletedAt: expect.any(Number),
    });
  });

  it('leaves a content-free tombstone for a deleted record, which cannot be edited again', async () => {
    const [saved] = await records.add([{ ...note('SECRET'), type: 'mood', tags: ['x'] }]);
    await records.remove(saved.id);
    const tombstone = decryptRecord((await db.records.get(saved.id))!);
    expect(tombstone).toEqual({
      id: saved.id, type: 'note', data: {}, tags: [], deletedAt: expect.any(Number),
      createdAt: tombstone.deletedAt, updatedAt: tombstone.deletedAt,
    });
    expect(await current(records.observe)).toEqual([]);
    await expect(records.update(saved.id, { tags: [] })).rejects.toThrow('Record not found');
  });

  it('allows one period per day, rolling back a conflicting range, move or concurrent write', async () => {
    const attempts = await Promise.allSettled([records.add([period(12)]), records.add([period(12, 23)])]);
    expect(attempts.map((attempt) => attempt.status).sort()).toEqual(['fulfilled', 'rejected']);
    const [other] = await records.add([period(10)]);
    const before = await rows();

    await expect(records.add([period(11), period(12), period(13)])).rejects.toThrow(PeriodDayConflict);
    await expect(records.update(other.id, { data: period(12, 21).data })).rejects.toThrow(PeriodDayConflict);
    expect(await rows()).toEqual(before);
  });

  it('keeps supplied starts independent of the logs around them', async () => {
    const imported: CycleData = {
      id: 'imported', cycleNumber: 6, startDate: day(-28), endDate: day(0), cycleLength: 28,
      periodEndDate: day(-24), periodLength: 5,
    };
    const setup: CycleData = { id: 'setup', cycleNumber: 7, startDate: day(0) };
    await db.cycles.bulkPut([imported, setup].map(encryptCycleData));
    const saved = await records.add([period(-28), period(-1), period(0), period(1), period(28)]);
    expect((await history()).slice(0, 2)).toMatchObject([
      { id: 'imported', periodLength: 5 },
      { id: 'setup', endDate: day(28), cycleLength: 28, periodLength: 2 },
    ]);
    for (const record of saved) await records.remove(record.id);
    expect(await history()).toEqual([imported, setup]);
  });

  it('moves a supplied start, keeping its neighbours consistent, and refuses impossible dates', async () => {
    const first = await supply(0);
    const second = await supply(28);
    await records.add([period(56)]);
    await cycles.moveStart(second.id, day(30));
    expect(await history()).toMatchObject([
      { id: first.id, endDate: day(30), cycleLength: 30 },
      { id: second.id, startDate: day(30), endDate: day(56), cycleLength: 26 },
      { startDate: day(56) },
    ]);

    const before = await history();
    await expect(cycles.moveStart(second.id, day(0))).rejects.toThrow(/another period start/);
    await expect(cycles.moveStart(first.id, day(31))).rejects.toThrow(/another period start/);
    await expect(cycles.moveStart(second.id, Date.now() + 3 * 86_400_000)).rejects.toThrow(/future/);
    expect(await history()).toEqual(before);

    await db.cycles.put(encryptCycleData({ ...before[1], periodEndDate: day(34), periodLength: 5 }));
    await cycles.moveStart(second.id, day(31));
    expect((await history())[1]).toMatchObject({ periodLength: 4 });
    await cycles.moveStart(second.id, day(36));
    expect((await history())[1]).not.toHaveProperty('periodLength');
  });

  it('removes a supplied start, joining or reopening the cycle before it', async () => {
    const first = await supply(0);
    const middle = await supply(28);
    const last = await supply(56);
    await cycles.removeStart(middle.id);
    expect(await history()).toMatchObject([{ id: first.id, endDate: day(56), cycleLength: 56 }, { id: last.id }]);
    expect(decryptCycleData((await db.cycles.get(middle.id))!)).toEqual({
      id: middle.id, cycleNumber: 0, startDate: 0, deletedAt: expect.any(Number),
    });
    await cycles.removeStart(last.id);
    const [reopened] = await history();
    expect(reopened).not.toHaveProperty('endDate');
    expect(reopened).not.toHaveProperty('cycleLength');
  });

  // What a damaged record held is unknown, so nothing calculated may be lost to it.
  it('keeps calculated cycles when one of their records is damaged, and still follows edits', async () => {
    const saved = await records.add([
      period(0), period(28), period(29), period(30), ...Array.from({ length: 10 }, (_, i) => period(56 + i)),
    ]);
    const before = await history();
    const damage = (index: number) => db.records.put({ ...garbage, id: saved[index].id });
    // The only day of a cycle, the last day of one, and one deep inside a long one
    for (const index of [0, 3, 12]) await damage(index);
    await db.cycles.put(garbage);

    const [added] = await records.add([period(84)]);
    expect(await history()).toMatchObject([
      before[0], before[1], { ...before[2], endDate: day(84), cycleLength: 28 }, { startDate: day(84) },
    ]);
    // A removed or moved day is known to be gone, whatever else is unreadable
    await records.remove(added.id);
    expect(await history()).toEqual(before);
    await records.update(saved[1].id, { data: period(31).data });
    expect((await history())[1]).toMatchObject({ startDate: day(29), periodEndDate: day(31) });
    // The day of a damaged entry can be logged again
    await records.add([period(0)]);
    expect((await history())[0]).toMatchObject({ id: before[0].id, startDate: day(0) });
  });

  it('refuses period changes once another tab has replaced the key', async () => {
    const [saved] = await records.add([period(0)]);
    const key = (await db.keyStore.get('primary'))!;
    const before = await rows();
    try {
      await db.keyStore.put({ ...key, encryptedVaultKey: 'replaced' });
      await expect(records.update(saved.id, { data: period(3).data })).rejects.toThrow('Vault is locked');
      expect(vault.isUnlocked()).toBe(false);
      expect(await rows()).toEqual(before);
    } finally {
      await db.keyStore.put(key);
      await vault.unlock('history vault password');
    }
  });

  it('saves a profile with its first period start atomically', async () => {
    const fail = () => { throw new Error('cycle write failed'); };
    db.cycles.hook('creating', fail);
    try {
      await expect(profile.save(user, day(0))).rejects.toThrow(/cycle write failed/);
    } finally {
      db.cycles.hook('creating').unsubscribe(fail);
    }
    expect(await profile.get()).toBeNull();

    await supply(0);
    expect(await profile.get()).toEqual(user);
    expect(await history()).toMatchObject([{ startDate: day(0), cycleNumber: 1 }]);
  });

  it('throws on an unreadable profile rather than reporting none', async () => {
    await db.userProfile.put({ ...garbage, id: 'primary' });
    await expect(profile.get()).rejects.toThrow();
  });

  it('observes readable rows in order, updates after writes and empties when locked', async () => {
    const onData = vi.fn<(data: HealthRecord[]) => void>();
    const off = records.observe(onData, vi.fn());
    const seen = () => onData.mock.lastCall?.[0].map((record) => record.id);

    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(1000);
    const [older] = await records.add([note('older')]);
    vi.setSystemTime(2000);
    const [newer] = await records.add([note('newer')]);
    await db.records.put(garbage);
    await vi.waitFor(() => expect(seen()).toEqual([newer.id, older.id]));

    vi.setSystemTime(3000);
    await records.update(older.id, { tags: ['edited'] });
    await vi.waitFor(() => expect(seen()).toEqual([older.id, newer.id]));
    vi.useRealTimers();
    off();

    await db.cycles.put(garbage);
    await supply(28);
    await supply(0);
    expect((await history()).map((cycle) => cycle.startDate)).toEqual([day(0), day(28)]);

    vault.lock();
    expect(await current(records.observe)).toEqual([]);
    expect(await history()).toEqual([]);
  });
});
