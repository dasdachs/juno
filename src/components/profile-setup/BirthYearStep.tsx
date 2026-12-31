import { useTranslation } from 'react-i18next';
import { Button, Select } from '../ui';
import { StepLayout } from './StepLayout';

interface BirthYearStepProps {
  value?: number;
  onChange: (value?: number) => void;
  onNext: () => void;
  onBack: () => void;
}

export function BirthYearStep({ value, onChange, onNext, onBack }: BirthYearStepProps) {
  const { t } = useTranslation();
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 80 }, (_, i) => currentYear - 10 - i);

  return (
    <StepLayout
      title={t('setup.birthYear.title')}
      description={t('setup.birthYear.description')}
      onBack={onBack}
    >
      <Select
        label={t('setup.birthYear.title')}
        hideLabel
        value={value || ''}
        onChange={(year) => onChange(year ? parseInt(year) : undefined)}
      >
        <option value="">{t('setup.birthYear.skip')}</option>
        {years.map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </Select>

      <Button onClick={onNext} fullWidth>
        {t('common.continue')}
      </Button>
    </StepLayout>
  );
}
