import { format } from 'date-fns';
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
  const form = usePeriodStartForm(start, onClose, onComplete);

  return (
    <CenteredSheet isOpen onClose={form.guard.requestClose} title="Edit period start">
      <div className="stack">
        <p className="supporting">Your cycle days and estimates are counted from this date.</p>
        <TextField
          label="Start date"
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
