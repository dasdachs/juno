import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { t } from 'i18next';
import { useToast } from '../../contexts/ToastContext';
import { logger } from '../../lib/logger';
import { PeriodStartConflict } from '../../lib/errors';
import { useServices } from '../../services/ServicesContext';
import type { CycleData } from '../../lib/types';
import { useDraftGuard } from '../logging/useDraftGuard';

/** State and save/delete handlers behind `PeriodStartForm`. */
export function usePeriodStartForm(start: CycleData, onClose: () => void, onComplete: (date: number) => void) {
  const { showToast } = useToast();
  const { cycles } = useServices();
  const [date, setDate] = useState(format(start.startDate, 'yyyy-MM-dd'));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const guard = useDraftGuard([date], onClose);

  const run = async (action: () => Promise<void>, doneToast: string, day: number) => {
    setIsSubmitting(true);
    try {
      await action();
      showToast(doneToast, 'announced');
      onComplete(day);
    } catch (error) {
      if (!(error instanceof PeriodStartConflict)) logger.error('Failed to change period start:', error);
      showToast(
        error instanceof PeriodStartConflict ? error.message : t('periodStart.failed'),
        'error'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSave = () => {
    const day = parseISO(date).getTime();
    return run(() => cycles.moveStart(start.id, day), t('periodStart.updated'), day);
  };
  const handleDelete = () => run(() => cycles.removeStart(start.id), t('periodStart.deleted'), start.startDate);

  return { date, setDate, isSubmitting, guard, handleSave, handleDelete };
}
