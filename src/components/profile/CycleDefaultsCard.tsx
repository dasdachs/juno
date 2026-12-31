import { useTranslation } from 'react-i18next';
import { Card, TextField } from '../ui';
import type { ProfileFormValues, SetProfileField } from './useProfileForm';

interface CycleDefaultsCardProps {
  values: ProfileFormValues;
  setField: SetProfileField;
}

export function CycleDefaultsCard({ values, setField }: CycleDefaultsCardProps) {
  const { t } = useTranslation();
  return (
    <Card variant="outlined" className="stack">
      <h2 className="card-title">{t('profile.cycleDefaults')}</h2>
      <p className="supporting">
        {t('profile.cycleDefaultsHint')}
      </p>

      <div className="field-grid">
        <div className="unit-field">
          <TextField
            label={t('profile.averageCycleLength')}
            type="number"
            value={values.avgCycleLength}
            onChange={(v) => setField('avgCycleLength', v)}
            placeholder="28"
            min="20"
            max="45"
          />
          <span className="supporting">{t('common.daysUnit')}</span>
        </div>
        <div className="unit-field">
          <TextField
            label={t('profile.averagePeriodLength')}
            type="number"
            value={values.avgPeriodLength}
            onChange={(v) => setField('avgPeriodLength', v)}
            placeholder="5"
            min="2"
            max="10"
          />
          <span className="supporting">{t('common.daysUnit')}</span>
        </div>
      </div>
    </Card>
  );
}
