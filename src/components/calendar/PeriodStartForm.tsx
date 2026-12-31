import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { openDatePicker } from '../../lib/dateFormat';
import type { CycleData } from '../../lib/types';
import { LogFormActions } from '../logging/LogFormActions';
import { CenteredSheet, TextField } from '../ui';
import { usePeriodStartForm } from './usePeriodStartForm';

interface PeriodStartFormProps {
  start: CycleData;
  onClose: () => void;
  /** Runs after a save or delete with the day to show next. */
  onComplete: (date: number) => void;
}

/** Corrects a period start that has no daily entry, such as the one from setup. */
export function PeriodStartForm({ start, onClose, onComplete }: PeriodStartFormProps) {
  const { t } = useTranslation();
  const form = usePeriodStartForm(start, onClose, onComplete);

  return (
    <CenteredSheet isOpen onClose={form.guard.requestClose} title={t('periodStart.title')}>
      <div className="stack">
        <p className="supporting">{t('periodStart.description')}</p>
        <TextField
          label={t('periodStart.date')}
          type="date"
          value={form.date}
          max={format(new Date(), 'yyyy-MM-dd')}
          onChange={form.setDate}
          onClick={openDatePicker}
        />
        <LogFormActions
          onSave={form.handleSave}
          guard={form.guard}
          onDelete={form.handleDelete}
          canSave={Boolean(form.date)}
          isSubmitting={form.isSubmitting}
        />
      </div>
    </CenteredSheet>
  );
}
