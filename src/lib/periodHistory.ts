import { differenceInCalendarDays } from 'date-fns';
import { db } from './db';
import { decryptCycleData, decryptRecord, encryptCycleData, generateId, toCycleTombstone } from './crypto';
import { startOfDay } from './predictions';
import type { CycleData } from './types';

export class PeriodDayConflict extends Error {
  constructor() {
    super('A period is already logged on one of these days. Edit that entry or choose different dates.');
  }
}

// Remove only previous calculations. A date match alone cannot distinguish
// an old log from a cycle entered at setup or supplied in a backup.
function independentFields(cycle: CycleData): CycleData {
  const base = { ...cycle };
  if (cycle.derived?.end) {
    delete base.endDate;
    delete base.cycleLength;
  }
  if (cycle.derived?.period) {
    delete base.periodEndDate;
    delete base.periodLength;
  }
  delete base.derived;
  return base;
}

// Keep the seven-day start window, including continuous runs beyond a week.
function samePeriod(cycle: CycleData, day: number, lastLog?: number) {
  return differenceInCalendarDays(day, cycle.startDate) <= 7 ||
    (lastLog !== undefined && differenceInCalendarDays(day, lastLog) === 1) ||
    (cycle.periodEndDate !== undefined && day <= cycle.periodEndDate);
}

function buildHistory(days: Set<number>, cycles: CycleData[]): CycleData[] {
  const existing = new Map<number, string>();
  const anchors = new Map<number, CycleData[]>();
  for (const cycle of cycles) {
    const day = startOfDay(cycle.startDate);
    if (cycle.derived?.start) {
      existing.set(day, cycle.id);
    } else {
      const group = anchors.get(day) ?? [];
      group.push(independentFields(cycle));
      anchors.set(day, group);
    }
  }

  const dates = new Set([...days, ...anchors.keys()]);
  const history: CycleData[] = [];
  let lastLog: number | undefined;
  for (const day of [...dates].sort((a, b) => a - b)) {
    const starts = anchors.get(day);
    if (starts) {
      // Earlier logs in the same period must not create a short cycle
      // immediately before an independently supplied start.
      const prior = history[history.length - 1];
      if (prior?.derived?.start && samePeriod(prior, day, lastLog)) history.pop();
      history.push(...starts);
    }
    if (!days.has(day)) continue;

    let current = history[history.length - 1];
    if (!current || !samePeriod(current, day, lastLog)) {
      current = {
        id: existing.get(day) ?? generateId(),
        cycleNumber: Math.max(history.length, current?.cycleNumber ?? 0) + 1,
        startDate: day,
        derived: { start: true },
      };
      history.push(current);
    }

    lastLog = day;
    if (current.derived?.period || (current.periodEndDate == null && current.periodLength == null)) {
      current.periodEndDate = day;
      current.periodLength = differenceInCalendarDays(day, current.startDate) + 1;
      current.derived = { ...current.derived, period: true };
    }
  }

  history.forEach((cycle, i) => {
    const next = history[i + 1];
    if (!next || (!cycle.derived?.start && !next.derived?.start)) return;
    if (cycle.endDate != null || cycle.cycleLength != null) return;
    cycle.endDate = next.startDate;
    cycle.cycleLength = differenceInCalendarDays(next.startDate, cycle.startDate);
    cycle.derived = { ...cycle.derived, end: true };
  });
  return history;
}

/**
 * Run inside the same records + cycles write transaction as the change.
 * Dates stay inside encrypted rows. Reading after the writes also catches
 * concurrent additions without relying on a mounted view's snapshot.
 */
export async function reconcilePeriodHistory(newEntries: Set<string> = new Set()) {
  const byDay = new Map<number, string>();
  for (const row of await db.records.toArray()) {
    const record = decryptRecord(row);
    if (record.deletedAt || record.type !== 'period') continue;
    const day = startOfDay(record.data.date);
    if (!Number.isFinite(day)) throw new Error('Invalid period date');
    const previous = byDay.get(day);
    if (previous && (newEntries.has(previous) || newEntries.has(record.id))) {
      throw new PeriodDayConflict();
    }
    byDay.set(day, record.id);
  }

  const cycles = (await db.cycles.toArray()).map(decryptCycleData).filter(c => !c.deletedAt);
  const history = buildHistory(new Set(byDay.keys()), cycles);
  const remaining = new Map(cycles.map(c => [c.id, c]));
  const changes: CycleData[] = [];
  for (const cycle of history) {
    const previous = remaining.get(cycle.id);
    if (JSON.stringify(previous) !== JSON.stringify(cycle)) changes.push(cycle);
    remaining.delete(cycle.id);
  }
  for (const cycle of remaining.values()) {
    if (cycle.derived?.start) changes.push(toCycleTombstone(cycle.id, Date.now()));
  }
  if (changes.length) await db.cycles.bulkPut(changes.map(encryptCycleData));
}

/** Save a user-supplied start inside the caller's records + cycles transaction. */
export async function insertIndependentCycle(date: number): Promise<CycleData> {
  const startDate = startOfDay(date);
  const history = (await db.cycles.toArray()).map(decryptCycleData)
    .filter(cycle => !cycle.deletedAt && !cycle.derived?.start)
    .sort((a, b) => a.startDate - b.startDate);
  const existing = history.find(cycle => startOfDay(cycle.startDate) === startDate);
  if (existing) return existing;

  const previous = history[history.length - 1];
  if (previous && previous.startDate < startDate && previous.endDate == null && previous.cycleLength == null) {
    await db.cycles.put(encryptCycleData({
      ...previous,
      endDate: startDate,
      cycleLength: differenceInCalendarDays(startDate, previous.startDate),
    }));
  }
  const cycle = { id: generateId(), cycleNumber: history.length + 1, startDate };
  await db.cycles.add(encryptCycleData(cycle));
  await reconcilePeriodHistory();
  return cycle;
}
