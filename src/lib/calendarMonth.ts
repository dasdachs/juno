import { getCycleDayForDate, isDateInPredictedPeriod, isSuppliedStart, startOfDay } from './predictions';
import type { CycleData, CyclePrediction, DayData, HealthRecord } from './types';

export interface MonthInput {
  year: number;
  month: number;
  records: HealthRecord[];
  /** Chronological. */
  cycles: CycleData[];
  weekStartsOn: 0 | 1;
  prediction: CyclePrediction | null;
  today: number;
}

/** What was logged on one day. */
function logged(records: HealthRecord[], timestamp: number) {
  const onDay = records.filter(
    (record) => startOfDay('date' in record.data ? record.data.date : 0) === timestamp
  );
  const has = (type: HealthRecord['type']) => onDay.some((record) => record.type === type);
  // Older vaults can contain duplicates. Records are newest first.
  const period = onDay.find((record) => record.type === 'period');

  return {
    isPeriod: period !== undefined,
    flowIntensity: period && 'flowIntensity' in period.data ? period.data.flowIntensity : undefined,
    hasIntimacy: has('intimacy'),
    hasSymptoms: has('symptom'),
    hasMood: has('mood'),
    hasNote: has('note'),
  };
}

/** The six-week grid showing `month`, including days of the neighbouring months. */
export function monthDays(input: MonthInput): DayData[] {
  const { year, month, records, cycles, weekStartsOn, prediction, today } = input;
  const daysFromPrevMonth = (new Date(year, month, 1).getDay() - weekStartsOn + 7) % 7;
  let cycleIndex = -1;

  return Array.from({ length: 42 }, (_, i) => {
    const date = new Date(year, month, 1 - daysFromPrevMonth + i);
    const timestamp = startOfDay(date.getTime());
    const entries = logged(records, timestamp);

    // Both lists are chronological. Backdated logs belong to the cycle
    // that was active on this day, even when a newer cycle exists.
    while (cycleIndex + 1 < cycles.length && startOfDay(cycles[cycleIndex + 1].startDate) <= timestamp) {
      cycleIndex++;
    }
    const cycle = cycles[cycleIndex];

    return {
      date,
      timestamp,
      isToday: timestamp === today,
      isCurrentMonth: date.getMonth() === month,
      ...entries,
      isPredictedPeriod:
        !entries.isPeriod && prediction !== null && isDateInPredictedPeriod(timestamp, prediction),
      cycleDay: cycle ? getCycleDayForDate(timestamp, cycle.startDate) : undefined,
      suppliedStart: cycles.find((c) => isSuppliedStart(c) && startOfDay(c.startDate) === timestamp),
    };
  });
}
