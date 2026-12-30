import { parse, eachDayOfInterval } from 'date-fns';
import { useServices } from '../../services/ServicesContext';
import { useToast } from '../../contexts/ToastContext';
import { startOfDay } from '../../lib/predictions';
import type { FlowIntensity, PeriodData } from '../../lib/types';

export interface PeriodDraft {
  existingId?: string;
  date: number;
  flowIntensity: FlowIntensity | null;
  notes: string;
  mode: 'single' | 'multi';
  startDate: string;
  endDate: string;
  /** Asks the user to check an unusually long range; true once they have. */
  confirmLongRange: (days: number) => boolean;
}

/** Longest range saved without a second look; matches the setup wizard's maximum. */
const LONG_RANGE_DAYS = 14;
const FUTURE_MESSAGE = "Periods can't be logged for future dates.";

/** Persists a period entry: an update, a single day, or one record per day of a range. */
export function usePeriodSave(draft: PeriodDraft) {
  const { showToast } = useToast();
  const { records } = useServices();

  return async (flowIntensity = draft.flowIntensity): Promise<boolean | void> => {
    const { existingId, notes, mode } = draft;
    if (!flowIntensity) return false;
    const dataFor = (date: number): PeriodData => ({ date, flowIntensity, notes: notes.trim() || undefined });
    const normalizedDate = startOfDay(draft.date);

    const today = startOfDay(Date.now());

    if (existingId) {
      await records.update(existingId, { data: dataFor(normalizedDate) });
    } else if (mode === 'single') {
      if (normalizedDate > today) {
        showToast(FUTURE_MESSAGE, 'error');
        return false;
      }
      await records.add([{ type: 'period', data: dataFor(normalizedDate), tags: [] }]);
    } else {
      // Parse with date-fns so the range is interpreted in local time.
      const start = parse(draft.startDate, 'yyyy-MM-dd', new Date());
      const end = parse(draft.endDate, 'yyyy-MM-dd', new Date());
      if (start > end) {
        showToast('The start date must be on or before the end date.', 'error');
        return false;
      }
      if (end.getTime() > today) {
        showToast(FUTURE_MESSAGE, 'error');
        return false;
      }
      const days = eachDayOfInterval({ start, end });
      if (days.length > LONG_RANGE_DAYS && !draft.confirmLongRange(days.length)) return false;
      await records.add(days.map(day => ({
        type: 'period', data: dataFor(day.getTime()), tags: [],
      })));
    }
  };
}
