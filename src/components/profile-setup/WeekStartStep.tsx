import { useTranslation } from 'react-i18next';
import { formatLongDate, type DateFormatStyle } from '../../lib/dateFormat';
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
  const { t } = useTranslation();
  return (
    <StepLayout
      title={t('setup.calendar.title')}
      description={t('setup.calendar.weekStart')}
      icon="calendar_month"
      onBack={onBack}
    >
      <SegmentedButton
        label={t('setup.calendar.weekStart')}
        segments={[
          { value: '1', label: t('weekStart.monday') },
          { value: '0', label: t('weekStart.sunday') },
        ]}
        value={value === 0 ? '0' : '1'}
        onChange={(day) => onChange(day === '0' ? 0 : 1)}
      />

      <Select label={t('setup.calendar.dateFormat')} value={dateFormat} onChange={(style) => onDateFormatChange(style as DateFormatStyle)}>
        {dateFormats.map((style) => (
          <option key={style} value={style}>
            {t(`dateFormat.${style}`)} ({formatLongDate(previewDate, style)})
          </option>
        ))}
      </Select>

      <Button onClick={onNext} fullWidth>
        {t('common.continue')}
      </Button>
    </StepLayout>
  );
}
