import { t } from 'i18next';
import { addDays, differenceInCalendarDays } from 'date-fns';
import {
  db,
  decryptCycleData,
  decryptRecord,
  encryptCycleData,
  generateId,
  isVaultKeyCurrent,
  toCycleTombstone,
} from '../vault';
import { PeriodDayConflict } from './errors';
import { startOfDay } from './predictions';
import { readRows } from './readRows';
import type { CycleData } from './types';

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
 * The logged days a calculated cycle proves. Its first and last day were
 * logged, and so was every day past the seven-day window (see samePeriod).
 */
function provenDays(cycle: CycleData): number[] {
  const first = startOfDay(cycle.startDate);
  const days = cycle.derived?.start ? [first] : [];
  if (cycle.derived?.period && cycle.periodEndDate != null) {
    const last = startOfDay(cycle.periodEndDate);
    days.push(last);
    for (let day = addDays(first, 7).getTime(); day < last; day = addDays(day, 1).getTime()) days.push(day);
  }
  return days;
}

/**
 * Run inside the same write transaction as the change, over records, cycles
 * and keyStore. Dates stay inside encrypted rows. Reading after the writes also
 * catches concurrent additions without relying on a mounted view's snapshot.
 *
 * `removedDays` are days whose entry this change deleted or moved away.
 */
export async function reconcilePeriodHistory(newEntries: Set<string> = new Set(), removedDays: number[] = []) {
  // With a replaced key every older row looks damaged. Checked here, inside the
  // transaction, so that a password change cannot slip in between.
  if (!(await isVaultKeyCurrent())) throw new Error(t('errors.vaultLocked'));

  const byDay = new Map<number, string>();
  const records = readRows(await db.records.toArray(), decryptRecord);
  for (const record of records.items) {
    if (record.deletedAt || record.type !== 'period') continue;
    const day = startOfDay(record.data.date);
    if (!Number.isFinite(day)) throw new Error('Invalid period date');
    const previous = byDay.get(day);
    if (previous && (newEntries.has(previous) || newEntries.has(record.id))) {
      throw new PeriodDayConflict();
    }
    byDay.set(day, record.id);
  }

  const cycles = readRows(await db.cycles.toArray(), decryptCycleData).items.filter(c => !c.deletedAt);
  const days = new Set(byDay.keys());
  if (records.unreadable > 0) {
    // A damaged record may be the log a cycle was calculated from. Until it is
    // gone, trust the earlier calculation rather than erase that cycle.
    const removed = new Set(removedDays.map(startOfDay));
    cycles.flatMap(provenDays).filter(day => !removed.has(day)).forEach(day => days.add(day));
  }
  const history = buildHistory(days, cycles);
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

/** Save a user-supplied start inside the caller's records + cycles + keyStore transaction. */
export async function insertIndependentCycle(date: number): Promise<CycleData> {
  const startDate = startOfDay(date);
  const history = readRows(await db.cycles.toArray(), decryptCycleData).items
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
