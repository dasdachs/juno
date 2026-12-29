import { differenceInCalendarDays } from 'date-fns';
import { db } from './db';
import { decryptCycleData, encryptCycleData, toCycleTombstone } from './crypto';
import { reconcilePeriodHistory } from './periodHistory';
import { startOfDay } from './predictions';
import type { CycleData } from './types';

/** The chosen date cannot be used; the message is meant for the user. */
export class PeriodStartConflict extends Error {}

/** A start supplied at setup or restored, rather than built from daily logs. */
export const isSuppliedStart = (cycle: CycleData) => !cycle.derived?.start;

function withEnd(cycle: CycleData, endDate?: number): CycleData {
  const updated = { ...cycle };
  delete updated.endDate;
  delete updated.cycleLength;
  if (endDate === undefined) return updated;
  return { ...updated, endDate, cycleLength: differenceInCalendarDays(endDate, cycle.startDate) };
}

async function findWithNeighbours(id: string) {
  const cycles = (await db.cycles.toArray()).map(decryptCycleData)
    .filter(cycle => !cycle.deletedAt && isSuppliedStart(cycle))
    .sort((a, b) => a.startDate - b.startDate);
  const cycle = cycles.find(candidate => candidate.id === id);
  if (!cycle) throw new Error('Period start not found');
  const day = startOfDay(cycle.startDate);
  const previous = cycles.filter(other => startOfDay(other.startDate) < day).pop();
  const next = cycles.find(other => startOfDay(other.startDate) > day);
  // Ends worked out from logs are rebuilt anyway; only a stored one needs care.
  const joined = previous?.endDate != null && !previous.derived?.end && startOfDay(previous.endDate) === day;
  return { cycle, previous, next, joined };
}

/** Correct the date of a supplied start, keeping the cycles around it consistent. */
export async function movePeriodStart(id: string, date: number): Promise<void> {
  const startDate = startOfDay(date);
  if (startDate > startOfDay(Date.now())) {
    throw new PeriodStartConflict("A period can't start in the future.");
  }
  await db.transaction('rw', db.records, db.cycles, async () => {
    const { cycle, previous, next, joined } = await findWithNeighbours(id);
    const limit = cycle.derived?.end ? next?.startDate : cycle.endDate ?? next?.startDate;
    if ((previous && startDate <= startOfDay(previous.startDate)) || (limit != null && startDate >= startOfDay(limit))) {
      throw new PeriodStartConflict('There is another period start on or beyond that date. Choose a different date.');
    }

    const moved: CycleData = { ...cycle, startDate };
    if (cycle.endDate != null) moved.cycleLength = differenceInCalendarDays(cycle.endDate, startDate);
    if (cycle.periodEndDate != null) {
      if (cycle.periodEndDate >= startDate) {
        moved.periodLength = differenceInCalendarDays(cycle.periodEndDate, startDate) + 1;
      } else {
        delete moved.periodEndDate;
        delete moved.periodLength;
      }
    }
    await db.cycles.put(encryptCycleData(moved));
    if (previous && joined) await db.cycles.put(encryptCycleData(withEnd(previous, startDate)));
    await reconcilePeriodHistory();
  });
}

/** Delete a supplied start; the cycle before it runs on to the next one. */
export async function deletePeriodStart(id: string): Promise<void> {
  await db.transaction('rw', db.records, db.cycles, async () => {
    const { previous, next, joined } = await findWithNeighbours(id);
    await db.cycles.put(encryptCycleData(toCycleTombstone(id, Date.now())));
    if (previous && joined) await db.cycles.put(encryptCycleData(withEnd(previous, next?.startDate)));
    await reconcilePeriodHistory();
  });
}
