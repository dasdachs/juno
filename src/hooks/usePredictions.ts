import { useEffect, useMemo, useState } from 'react';
import { addDays } from 'date-fns';
import { useCycles } from './useCycles';
import { useProfile } from './useProfile';
import {
  predictNextCycle,
  getCurrentCycleDay,
  getDaysUntilNextPeriod,
  calculateCycleStatistics,
  startOfDay,
  isDateInPredictedPeriod,
  getCycleDayForDate,
} from '../lib/predictions';
import { isSuppliedStart } from '../lib/periodStart';
import type { CycleStatistics } from '../lib/predictions';
import type {
  CyclePrediction,
  DayData,
  CalendarMonthData,
  FlowIntensity,
  HealthRecord,
} from '../lib/types';

interface UsePredictionsReturn {
  today: number;
  prediction: CyclePrediction | null;
  currentCycleDay: number | null;
  daysUntilPeriod: number | null;
  statistics: CycleStatistics | null;
  isLoading: boolean;
  getMonthData: (
    year: number,
    month: number,
    records: HealthRecord[]
  ) => CalendarMonthData;
}

function useToday(): number {
  const [today, setToday] = useState(() => startOfDay(Date.now()));

  useEffect(() => {
    let timer: number | undefined;
    const refresh = () => {
      window.clearTimeout(timer);
      const now = Date.now();
      setToday(startOfDay(now));
      const nextDay = startOfDay(addDays(now, 1).getTime());
      timer = window.setTimeout(refresh, nextDay - now);
    };

    refresh();
    window.addEventListener('focus', refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  return today;
}

export function usePredictions(): UsePredictionsReturn {
  const { cycles, currentCycle, isLoading: cyclesLoading } = useCycles();
  const { profile, isLoading: profileLoading } = useProfile();
  const today = useToday();

  const isLoading = cyclesLoading || profileLoading;

  const prediction = useMemo(() => {
    if (!profile || cycles.length === 0) {
      return null;
    }

    return predictNextCycle({ cycles, profile });
  }, [cycles, profile]);

  const currentCycleDay = currentCycle ? getCurrentCycleDay(currentCycle.startDate, today) : null;
  const daysUntilPeriod = currentCycle && prediction
    ? getDaysUntilNextPeriod(currentCycle.startDate, prediction.cycleLength, today)
    : null;

  const statistics = useMemo(() => {
    return calculateCycleStatistics(cycles);
  }, [cycles]);

  const getMonthData = useMemo(() => {
    return (
      year: number,
      month: number,
      records: HealthRecord[]
    ): CalendarMonthData => {
      const days: DayData[] = [];

      // Get the first day of the month
      const firstDayOfMonth = new Date(year, month, 1);

      // Get the day of week for the first day (0 = Sunday)
      const firstDayOfWeek = firstDayOfMonth.getDay();
      const weekStartsOn = profile?.weekStartsOn ?? 0;

      // Calculate days from previous month to show
      let daysFromPrevMonth = firstDayOfWeek - weekStartsOn;
      if (daysFromPrevMonth < 0) daysFromPrevMonth += 7;

      // Start date (may be in previous month)
      const startDate = new Date(year, month, 1 - daysFromPrevMonth);

      // Calculate total days to show (6 weeks = 42 days)
      const totalDays = 42;

      let cycleIndex = -1;

      for (let i = 0; i < totalDays; i++) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + i);
        const timestamp = startOfDay(date.getTime());

        const isToday = timestamp === today;
        const isCurrentMonth = date.getMonth() === month;

        // Check if this date is in a period
        let isPeriod = false;
        let flowIntensity: FlowIntensity | undefined;
        let hasIntimacy = false;
        let hasSymptoms = false;
        let hasMood = false;
        let hasNote = false;

        // Check records for this date
        for (const record of records) {
          const recordDate = startOfDay(
            'date' in record.data ? (record.data as { date: number }).date : 0
          );

          if (recordDate === timestamp) {
            switch (record.type) {
              case 'period':
                isPeriod = true;
                // Older vaults can contain duplicates. Records are newest first.
                flowIntensity ??= (record.data as { flowIntensity: FlowIntensity })
                  .flowIntensity;
                break;
              case 'intimacy':
                hasIntimacy = true;
                break;
              case 'symptom':
                hasSymptoms = true;
                break;
              case 'mood':
                hasMood = true;
                break;
              case 'note':
                hasNote = true;
                break;
            }
          }
        }

        // Check if this date is in predicted period
        let isPredictedPeriod = false;
        if (prediction && !isPeriod) {
          isPredictedPeriod = isDateInPredictedPeriod(timestamp, prediction);
        }

        // Both lists are chronological. Backdated logs belong to the cycle
        // that was active on this day, even when a newer cycle exists.
        while (cycleIndex + 1 < cycles.length && startOfDay(cycles[cycleIndex + 1].startDate) <= timestamp) {
          cycleIndex++;
        }
        const cycle = cycles[cycleIndex];
        const cycleDay = cycle ? getCycleDayForDate(timestamp, cycle.startDate) : undefined;

        days.push({
          date,
          timestamp,
          isToday,
          isCurrentMonth,
          isPeriod,
          isPredictedPeriod,
          flowIntensity,
          hasIntimacy,
          hasSymptoms,
          hasMood,
          hasNote,
          cycleDay,
          suppliedStart: cycles.find(c => isSuppliedStart(c) && startOfDay(c.startDate) === timestamp),
        });
      }

      return {
        year,
        month,
        days,
        currentCycleDay: currentCycleDay ?? undefined,
        daysUntilPeriod: daysUntilPeriod ?? undefined,
        prediction: prediction ?? undefined,
      };
    };
  }, [profile, cycles, prediction, currentCycleDay, daysUntilPeriod, today]);

  return {
    today,
    prediction,
    currentCycleDay,
    daysUntilPeriod,
    statistics,
    isLoading,
    getMonthData,
  };
}
