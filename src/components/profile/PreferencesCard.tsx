import { useTranslation } from 'react-i18next';
import { Card, SegmentedButton } from '../ui';

interface PreferencesCardProps {
  weekStartsOn: 0 | 1;
  onWeekStartsOnChange: (weekStartsOn: 0 | 1) => void;
}

export function PreferencesCard({ weekStartsOn, onWeekStartsOnChange }: PreferencesCardProps) {
  const { t } = useTranslation();
  const segments = [
    { value: '0' as const, label: t('weekStart.sunday') },
    { value: '1' as const, label: t('weekStart.monday') },
  ];

  return (
    <Card variant="outlined" className="stack">
      <h2 className="card-title">{t('profile.preferences')}</h2>

      <div className="stack tight">
        <span className="supporting">{t('profile.weekStartsOn')}</span>
        <SegmentedButton
          label={t('profile.weekStartsOn')}
          segments={segments}
          value={weekStartsOn === 1 ? '1' : '0'}
          onChange={(value) => onWeekStartsOnChange(value === '1' ? 1 : 0)}
        />
      </div>
    </Card>
  );
}
