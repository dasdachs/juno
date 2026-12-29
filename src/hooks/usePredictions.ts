import { useCallback, useMemo } from 'react';
import { useCycles } from './useCycles';
import { useProfile } from './useProfile';
import { useToday } from './useToday';
import {
  predictNextCycle,
  getCurrentCycleDay,
  getDaysUntilNextPeriod,
  calculateCycleStatistics,
} from '../lib/predictions';
import { monthDays } from '../lib/calendarMonth';
import type { CalendarMonthData, HealthRecord } from '../lib/types';

export function usePredictions() {
  const { cycles, currentCycle, isLoading: cyclesLoading } = useCycles();
  const { profile, isLoading: profileLoading } = useProfile();
  const today = useToday();

  const prediction = useMemo(
    () => (profile && cycles.length > 0 ? predictNextCycle({ cycles, profile }) : null),
    [cycles, profile]
  );
  const currentCycleDay = currentCycle ? getCurrentCycleDay(currentCycle.startDate, today) : null;
  const daysUntilPeriod = currentCycle && prediction
    ? getDaysUntilNextPeriod(currentCycle.startDate, prediction.cycleLength, today)
    : null;
  const statistics = useMemo(() => calculateCycleStatistics(cycles), [cycles]);

  const getMonthData = useCallback(
    (year: number, month: number, records: HealthRecord[]): CalendarMonthData => ({
      year,
      month,
      days: monthDays({
        year, month, records, cycles, prediction, today,
        weekStartsOn: profile?.weekStartsOn ?? 0,
      }),
      currentCycleDay: currentCycleDay ?? undefined,
      daysUntilPeriod: daysUntilPeriod ?? undefined,
      prediction: prediction ?? undefined,
    }),
    [profile, cycles, prediction, currentCycleDay, daysUntilPeriod, today]
  );

  return {
    today,
    prediction,
    currentCycleDay,
    daysUntilPeriod,
    statistics,
    isLoading: cyclesLoading || profileLoading,
    getMonthData,
  };
}
