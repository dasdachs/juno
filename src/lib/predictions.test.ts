import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { monthDays } from './calendarMonth';
import {
  calculateCycleStatistics, getCurrentCycleDay, getDaysUntilNextPeriod, isDateInPredictedPeriod, predictNextCycle,
} from './predictions';
import type { CycleData, HealthRecord, UserProfile } from './types';

const day = (month: number, date: number, hour = 0) => new Date(2026, month, date, hour).getTime();
const profile: UserProfile = {
  id: 'primary', weekStartsOn: 1, averageCycleLength: 30, averagePeriodLength: 6, createdAt: 0, updatedAt: 0,
};

/** Completed cycles of these lengths, followed by the current one. */
function cyclesOf(...lengths: number[]): CycleData[] {
  let start = new Date(2025, 0, 1);
  return [...lengths, undefined].map((cycleLength, i) => {
    const cycle = { id: `c${i}`, cycleNumber: i + 1, startDate: start.getTime(), cycleLength, periodLength: 5 };
    start = new Date(start.getFullYear(), start.getMonth(), start.getDate() + (cycleLength ?? 0));
    return cycle;
  });
}

describe('predictions', () => {
  const zone = process.env.TZ;
  beforeAll(() => { process.env.TZ = 'Europe/Ljubljana'; });
  afterAll(() => { process.env.TZ = zone; });

  it('weights recent cycles more, whatever order they arrive in', () => {
    const cycles = cyclesOf(26, 28, 34);
    cycles[2].periodLength = 9;
    const prediction = predictNextCycle({ cycles: [...cycles].reverse(), profile })!;
    // Weights 4:6:9, where a plain mean would give 29 and 6
    expect(prediction).toMatchObject({ cycleLength: 30, periodLength: 7, basedOnCycles: 3 });
    expect(calculateCycleStatistics(cycles)).toMatchObject({
      averageCycleLength: 30, shortestCycle: 26, longestCycle: 34, totalCyclesTracked: 3,
    });
  });

  it('falls back to the profile without history, and has nothing to say without a cycle', () => {
    expect(predictNextCycle({ cycles: [], profile })).toBeNull();
    expect(predictNextCycle({ cycles: cyclesOf(), profile })).toMatchObject({ cycleLength: 30, periodLength: 6 });
  });

  it('rates confidence by how many cycles there are and how much they vary', () => {
    const rate = (...lengths: number[]) => predictNextCycle({ cycles: cyclesOf(...lengths), profile })!.confidence;
    expect(rate(28, 28, 28, 28, 28, 28)).toBe('high');
    expect(rate(28, 28, 29)).toBe('medium');
    expect(rate(28, 28)).toBe('low');
    expect(rate(21, 35, 21, 35, 21, 35)).toBe('low');
  });

  it('uses at most the last twelve cycles', () => {
    expect(predictNextCycle({ cycles: cyclesOf(...Array(14).fill(28)), profile })!.basedOnCycles).toBe(12);
  });

  it('predicts local days across a clock change, excluding the end of the window', () => {
    const current = [{ id: 'c', cycleNumber: 1, startDate: day(9, 20) }];
    const prediction = predictNextCycle({ cycles: current, profile })!;
    expect(prediction).toMatchObject({ nextPeriodStart: day(10, 19), nextPeriodEnd: day(10, 25) });
    const inWindow = [18, 19, 24, 25].map((d) => isDateInPredictedPeriod(day(10, d, 23), prediction));
    expect(inWindow).toEqual([false, true, true, false]);
  });

  it('counts calendar days across a clock change', () => {
    expect(getCurrentCycleDay(day(2, 28, 19), day(2, 30, 8))).toBe(3);
    expect(getDaysUntilNextPeriod(day(2, 1), 28, day(2, 29))).toBe(0);
    expect(getDaysUntilNextPeriod(day(2, 1), 28, day(3, 5))).toBe(-7);
  });

  it.each([
    // Not day(): this table is built before beforeAll sets the time zone
    [1 as const, [1, 23] as const],
    [0 as const, [2, 1] as const],
  ])('lays out a six-week month for week start %i', (weekStartsOn, firstDay) => {
    const records = [
      { id: 'p', type: 'period', data: { date: day(2, 3, 12), flowIntensity: 'heavy' } },
      { id: 'n', type: 'note', data: { date: day(2, 3), content: '' } },
    ] as HealthRecord[];
    const cycles = [{ id: 'c', cycleNumber: 1, startDate: day(2, 3) }];
    const prediction = predictNextCycle({ cycles, profile });
    const days = monthDays({ year: 2026, month: 2, records, cycles, weekStartsOn, prediction, today: day(2, 10) });
    const at = (month: number, date: number) => days.find((d) => d.timestamp === day(month, date))!;

    expect(days).toHaveLength(42);
    expect(days[0]).toMatchObject({ timestamp: day(firstDay[0], firstDay[1]) });
    expect(at(2, 3)).toMatchObject({
      isPeriod: true, flowIntensity: 'heavy', hasNote: true, hasMood: false, cycleDay: 1, suppliedStart: cycles[0],
    });
    expect(at(2, 10)).toMatchObject({ isToday: true, isPeriod: false, cycleDay: 8 });
    expect([at(3, 1).isPredictedPeriod, at(3, 2).isPredictedPeriod]).toEqual([false, true]);
  });
});
