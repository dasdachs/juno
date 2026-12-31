import { useTranslation } from 'react-i18next';
import { InsightsSection } from './InsightsSection';
import { StatCard } from './StatCard';

interface CurrentStatusProps {
  currentCycleDay: number | null;
  daysUntilPeriod: number | null;
}

export function CurrentStatus({ currentCycleDay, daysUntilPeriod }: CurrentStatusProps) {
  const { t } = useTranslation();
  const estimateHasPassed = daysUntilPeriod !== null && daysUntilPeriod < 0;
  const estimateIsToday = daysUntilPeriod === 0;
  let estimate: string | number = daysUntilPeriod ?? '-';
  if (estimateHasPassed) estimate = t('insights.estimatePassed');
  if (estimateIsToday) estimate = t('insights.estimateToday');

  return (
    <InsightsSection title={t('insights.currentStatus')}>
      <div className="stat-grid">
        <StatCard emphasis label={t('insights.cycleDay')} value={currentCycleDay ?? '-'} />
        <StatCard
          emphasis
          label={t(estimateHasPassed || estimateIsToday ? 'insights.estimatedStart' : 'insights.daysUntilPeriod')}
          value={estimate}
        />
      </div>
    </InsightsSection>
  );
}
