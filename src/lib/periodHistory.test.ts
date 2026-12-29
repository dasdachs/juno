import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createVault, decryptCycleData, decryptRecord, encryptCycleData, initCrypto, lock } from './crypto';
import { clearAllData, db } from './db';
import { PeriodDayConflict } from './periodHistory';
import { addRecords, deleteRecord, updateRecord } from './recordWrites';
import type { CycleData } from './types';

const day = (offset: number, hour = 0) => new Date(2026, 2, 1 + offset, hour).getTime();
const period = (offset: number, hour = 0) => ({
  type: 'period' as const,
  data: { date: day(offset, hour), flowIntensity: 'medium' as const },
  tags: [],
});
const cycles = async () => (await db.cycles.toArray()).map(decryptCycleData)
  .filter(cycle => !cycle.deletedAt).sort((a, b) => a.startDate - b.startDate);

describe('period history in the encrypted vault', () => {
  beforeAll(async () => {
    await initCrypto();
    await clearAllData();
    await createVault('period history tests');
  });

  afterAll(async () => {
    lock();
    await clearAllData();
  });

  beforeEach(async () => {
    await db.records.clear();
    await db.cycles.clear();
  });

  it('inserts a backdated cycle between two others, then reconnects them on deletion', async () => {
    const [last] = await addRecords([period(56)]);
    await addRecords([period(0)]);
    const [firstCycle, lastCycle] = await cycles();
    const [middle] = await addRecords([period(28)]);
    expect(await cycles()).toMatchObject([
      { id: firstCycle.id, cycleNumber: 1, startDate: day(0), endDate: day(28), cycleLength: 28 },
      { cycleNumber: 2, startDate: day(28), endDate: day(56), cycleLength: 28 },
      { id: lastCycle.id, cycleNumber: 3, startDate: day(56) },
    ]);
    await deleteRecord(middle.id);
    expect(await cycles()).toEqual([firstCycle, lastCycle]);
    await deleteRecord(last.id);
    const [reopened] = await cycles();
    expect(reopened).not.toHaveProperty('endDate');
    expect(reopened).not.toHaveProperty('cycleLength');
  });

  it('rebuilds the period span after removing either end and scrubs the final cycle', async () => {
    const [first, middle, last] = await addRecords([period(27), period(28), period(29)]);
    expect(await cycles()).toMatchObject([{ startDate: day(27), periodEndDate: day(29), periodLength: 3 }]);
    await deleteRecord(first.id);
    expect(await cycles()).toMatchObject([{ startDate: day(28), periodEndDate: day(29), periodLength: 2 }]);
    await deleteRecord(last.id);
    const [cycle] = await cycles();
    expect(cycle).toMatchObject({ startDate: day(28), periodEndDate: day(28), periodLength: 1 });
    await deleteRecord(middle.id);
    expect(await cycles()).toEqual([]);
    expect(decryptCycleData((await db.cycles.get(cycle.id))!)).toEqual({
      id: cycle.id, startDate: 0, cycleNumber: 0, deletedAt: expect.any(Number),
    });
  });

  it('keeps a continuous long range together, then splits it when corrected', async () => {
    const entries = await addRecords(Array.from({ length: 10 }, (_, i) => period(i)));
    expect(await cycles()).toMatchObject([{ startDate: day(0), periodLength: 10 }]);
    await deleteRecord(entries[8].id);
    expect(await cycles()).toMatchObject([
      { startDate: day(0), periodLength: 8, cycleLength: 9 },
      { startDate: day(9), periodLength: 1 },
    ]);
  });

  it('serializes competing writes for the same local day and permits a new log after deletion', async () => {
    const attempts = await Promise.allSettled([addRecords([period(28)]), addRecords([period(28, 23)])]);
    expect(attempts.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    expect(attempts.find(result => result.status === 'rejected')).toMatchObject({
      reason: expect.any(PeriodDayConflict),
    });
    const [row] = await db.records.toArray();
    expect(await db.records.count()).toBe(1);
    await deleteRecord(row.id);
    await addRecords([period(28)]);
    expect(await cycles()).toHaveLength(1);
  });

  it('rejects a range or moved entry that overlaps a saved day without changing any row', async () => {
    const [record] = await addRecords([period(10), period(12)]);
    const before = await db.records.toArray();
    const history = await db.cycles.toArray();
    await expect(addRecords([period(11), period(12), period(13)])).rejects.toThrow(PeriodDayConflict);
    await expect(updateRecord(record.id, { data: period(12, 21).data })).rejects.toThrow(PeriodDayConflict);
    expect(await db.records.toArray()).toEqual(before);
    expect(await db.cycles.toArray()).toEqual(history);
  });

  it('rolls back all the records if a cycle write fails', async () => {
    const fail = () => { throw new Error('Cycle write failed'); };
    db.cycles.hook('creating', fail);
    try {
      await expect(addRecords([period(0), period(1), period(2)])).rejects.toThrow(/cycle write failed/i);
    } finally {
      db.cycles.hook('creating').unsubscribe(fail);
    }
    expect(await db.records.count()).toBe(0);
    expect(await db.cycles.count()).toBe(0);
  });

  it('rolls back the first day when the middle of a range fails to save', async () => {
    let writes = 0;
    const failSecond = () => {
      if (++writes === 2) throw new Error('Second day failed');
    };
    db.records.hook('creating', failSecond);
    try {
      await expect(addRecords([period(0), period(1), period(2)])).rejects.toThrow(/second day failed/i);
    } finally {
      db.records.hook('creating').unsubscribe(failSecond);
    }
    expect(await db.records.count()).toBe(0);
    expect(await db.cycles.count()).toBe(0);
  });

  it('does not split a backfilled range around an independent start', async () => {
    const setup = { id: 'setup', startDate: day(5), cycleNumber: 1 };
    await db.cycles.put(encryptCycleData(setup));
    const entries = await addRecords([period(4), period(5), period(6)]);
    expect(await cycles()).toMatchObject([{ ...setup, periodEndDate: day(6), periodLength: 2 }]);
    await deleteRecord(entries[1].id);
    await deleteRecord(entries[2].id);
    expect(await cycles()).toEqual([setup]);
  });

  it('does not rewrite unaffected cycles on a flow edit or leak dates outside ciphertext', async () => {
    const [record] = await addRecords([period(0)]);
    const before = await db.cycles.toArray();
    expect(Object.keys(before[0]).sort()).toEqual(['ciphertext', 'id', 'nonce', 'version']);
    await updateRecord(record.id, { data: { date: day(0), flowIntensity: 'heavy' } });
    expect(await db.cycles.toArray()).toEqual(before);
    expect(decryptRecord((await db.records.get(record.id))!).data).toMatchObject({ flowIntensity: 'heavy' });
  });

  it('preserves independent dates and lengths, undoing only values inferred from logs', async () => {
    const imported: CycleData = {
      id: 'imported', cycleNumber: 6, startDate: day(-28), endDate: day(0), cycleLength: 28,
      periodEndDate: day(-24), periodLength: 5,
    };
    const setup: CycleData = { id: 'setup', cycleNumber: 7, startDate: day(0) };
    await db.cycles.bulkPut([imported, setup].map(encryptCycleData));
    const [old, same, later] = await addRecords([period(-28), period(0), period(28)]);
    expect(await cycles()).toMatchObject([
      imported,
      { ...setup, endDate: day(28), cycleLength: 28, periodLength: 1 },
      { startDate: day(28) },
    ]);
    for (const record of [old, same, later]) await deleteRecord(record.id);
    expect(await cycles()).toEqual([imported, setup]);
  });
});
