import { format, parseISO, subDays } from 'date-fns';
import { formatLongDate, openDatePicker, type DateFormatStyle } from '../../lib/dateFormat';
import { Button, Notice, TextField } from '../ui';
import { BusyLabel } from '../unlock/BusyLabel';
import { StepLayout } from './StepLayout';

interface LastPeriodStepProps {
  value?: number;
  dateFormat: DateFormatStyle;
  onChange: (value?: number) => void;
  onComplete: (lastPeriodStart: number | undefined) => void;
  onBack: () => void;
  isSubmitting: boolean;
  error?: string;
}

export function LastPeriodStep({ value, dateFormat, onChange, onComplete, onBack, isSubmitting, error }: LastPeriodStepProps) {
  const today = new Date();
  const maxDate = format(today, 'yyyy-MM-dd');
  const minDate = format(subDays(today, 90), 'yyyy-MM-dd');

  const handleDateChange = (dateString: string) => {
    // A date input represents a local calendar day. parseISO keeps it local.
    onChange(dateString ? parseISO(dateString).getTime() : undefined);
  };

  return (
    <StepLayout
      title="When did your last period start?"
      description="This helps us make accurate predictions right away. You can skip this and log it later."
      onBack={onBack}
      backDisabled={isSubmitting}
    >
      <TextField
        label="Start date"
        type="date"
        value={value !== undefined ? format(value, 'yyyy-MM-dd') : ''}
        disabled={isSubmitting}
        onChange={handleDateChange}
        onClick={openDatePicker}
        onFocus={openDatePicker}
        max={maxDate}
        min={minDate}
      />

      {value !== undefined && (
        <Notice tone="success" icon="event">
          Selected: <strong>{formatLongDate(value, dateFormat)}</strong>
        </Notice>
      )}

      {error && <Notice tone="error">{error}</Notice>}
      <div className="stack tight">
        <Button
          variant="text"
          fullWidth
          disabled={isSubmitting}
          onClick={() => onComplete(undefined)}
        >
          Skip for now
        </Button>
        <Button onClick={() => onComplete(value)} disabled={isSubmitting} fullWidth>
          {isSubmitting ? <BusyLabel>Setting up...</BusyLabel> : 'Complete Setup'}
        </Button>
      </div>
    </StepLayout>
  );
}
