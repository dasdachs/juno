import { DATE_FORMAT_LABELS, formatLongDate, type DateFormatStyle } from '../../lib/dateFormat';
import { Button, SegmentedButton, Select } from '../ui';
import { StepLayout } from './StepLayout';

interface WeekStartStepProps {
  value: 0 | 1;
  onChange: (value: 0 | 1) => void;
  dateFormat: DateFormatStyle;
  onDateFormatChange: (value: DateFormatStyle) => void;
  onNext: () => void;
  onBack: () => void;
}

const dateFormats: DateFormatStyle[] = ['us', 'international', 'iso'];
const previewDate = new Date(2026, 0, 15);

export function WeekStartStep({ value, onChange, dateFormat, onDateFormatChange, onNext, onBack }: WeekStartStepProps) {
  return (
    <StepLayout
      title="Calendar preferences"
      description="Which day should the week start on?"
      icon="calendar_month"
      onBack={onBack}
    >
      <SegmentedButton
        label="Which day should the week start on?"
        segments={[
          { value: '1', label: 'Monday' },
          { value: '0', label: 'Sunday' },
        ]}
        value={value === 0 ? '0' : '1'}
        onChange={(day) => onChange(day === '0' ? 0 : 1)}
      />

      <Select label="Date format" value={dateFormat} onChange={(style) => onDateFormatChange(style as DateFormatStyle)}>
        {dateFormats.map((style) => (
          <option key={style} value={style}>
            {DATE_FORMAT_LABELS[style]} ({formatLongDate(previewDate, style)})
          </option>
        ))}
      </Select>

      <Button onClick={onNext} fullWidth>
        Continue
      </Button>
    </StepLayout>
  );
}
