import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createVault, decryptCycleData, encryptCycleData, initCrypto, lock } from './crypto';
import { clearAllData, db } from './db';
import { insertIndependentCycle } from './periodHistory';
import { deletePeriodStart, movePeriodStart } from './periodStart';
import { addRecords } from './recordWrites';
import type { CycleData } from './types';

const day = (offset: number) => new Date(2026, 2, 1 + offset).getTime();
const cycles = async () => (await db.cycles.toArray()).map(decryptCycleData)
  .filter(cycle => !cycle.deletedAt).sort((a, b) => a.startDate - b.startDate);
const start = (offset: number) =>
  db.transaction('rw', db.records, db.cycles, () => insertIndependentCycle(day(offset)));
const log = (offset: number) => addRecords([
  { type: 'period', data: { date: day(offset), flowIntensity: 'medium' }, tags: [] },
]);

describe('correcting a period start that was not logged', () => {
  beforeAll(async () => {
    await initCrypto();
    await clearAllData();
    await createVault('period start tests');
  });
  afterAll(async () => {
    lock();
    await clearAllData();
  });
  beforeEach(async () => {
    await db.records.clear();
    await db.cycles.clear();
  });

  it('moves the start and recalculates the length up to a logged period', async () => {
    const { id } = await start(0);
    await log(28);
    await movePeriodStart(id, day(2));
    expect(await cycles()).toMatchObject([
      { id, startDate: day(2), endDate: day(28), cycleLength: 26 },
      { startDate: day(28) },
    ]);
  });

  it('keeps the previous supplied cycle joined to a moved start', async () => {
    const first = await start(0);
    const second = await start(28);
    await movePeriodStart(second.id, day(30));
    expect(await cycles()).toMatchObject([
      { id: first.id, endDate: day(30), cycleLength: 30 },
      { id: second.id, startDate: day(30) },
    ]);
  });

  it('refuses to move past a neighbouring start or into the future, changing nothing', async () => {
    const first = await start(0);
    const second = await start(28);
    const before = await cycles();
    await expect(movePeriodStart(second.id, day(0))).rejects.toThrow(/another period start/i);
    await expect(movePeriodStart(first.id, day(29))).rejects.toThrow(/another period start/i);
    await expect(movePeriodStart(second.id, Date.now() + 3 * 86_400_000)).rejects.toThrow(/future/i);
    expect(await cycles()).toEqual(before);
  });

  it('drops a saved period end that would fall before the new start', async () => {
    const { id } = await start(0);
    const [cycle] = await cycles();
    await db.cycles.put(encryptCycleData({ ...cycle, periodEndDate: day(4), periodLength: 5 }));
    await movePeriodStart(id, day(1));
    expect(await cycles()).toMatchObject([{ periodEndDate: day(4), periodLength: 4 }]);
    await movePeriodStart(id, day(6));
    const [moved] = await cycles();
    expect(moved).not.toHaveProperty('periodEndDate');
    expect(moved).not.toHaveProperty('periodLength');
  });

  it('deletes a middle start, joins its neighbours and leaves an empty tombstone', async () => {
    const first = await start(0);
    const middle = await start(28);
    const last = await start(56);
    await deletePeriodStart(middle.id);
    expect(await cycles()).toMatchObject([
      { id: first.id, endDate: day(56), cycleLength: 56 },
      { id: last.id },
    ]);
    const row = decryptCycleData((await db.cycles.get(middle.id))!) as CycleData;
    expect(row).toMatchObject({ startDate: 0, deletedAt: expect.any(Number) });
  });

  it('reopens the previous cycle when the latest start is deleted', async () => {
    await start(0);
    const last = await start(28);
    await deletePeriodStart(last.id);
    const [reopened] = await cycles();
    expect(reopened).not.toHaveProperty('endDate');
    expect(reopened).not.toHaveProperty('cycleLength');
  });
});
