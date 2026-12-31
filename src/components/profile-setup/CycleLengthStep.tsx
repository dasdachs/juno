import { useTranslation } from 'react-i18next';
import { DayCountActions } from './DayCountActions';
import { DayCountPicker } from './DayCountPicker';
import { StepLayout } from './StepLayout';

interface CycleLengthStepProps {
  value?: number;
  onChange: (value?: number) => void;
  onNext: () => void;
  onBack: () => void;
}

export function CycleLengthStep({ value, onChange, onNext, onBack }: CycleLengthStepProps) {
  const { t } = useTranslation();
  return (
    <StepLayout
      title={t('setup.cycleLength.title')}
      description={t('setup.cycleLength.description')}
      onBack={onBack}
    >
      <DayCountPicker
        value={value}
        onChange={onChange}
        presets={[24, 26, 28, 30]}
        presetLabel={(days) => t('common.days', { count: days })}
        fallback="28"
        min="20"
        max="45"
      />
      <DayCountActions onChange={onChange} onNext={onNext} />
    </StepLayout>
  );
}
