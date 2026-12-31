import { useTranslation } from 'react-i18next';
import type { CycleStatistics } from '../../lib/predictions';
import { InsightsSection } from './InsightsSection';
import { StatCard } from './StatCard';

export function CycleStatisticsGrid({ statistics }: { statistics: CycleStatistics }) {
  const { t } = useTranslation();
  return (
    <InsightsSection title={t('insights.statistics')} icon="trending_up">
      <div className="stat-grid">
        <StatCard label={t('insights.averageCycle')} value={t('common.days', { count: statistics.averageCycleLength })} />
        <StatCard label={t('insights.averagePeriod')} value={t('common.days', { count: statistics.averagePeriodLength })} />
        <StatCard label={t('insights.shortestCycle')} value={t('common.days', { count: statistics.shortestCycle })} />
        <StatCard label={t('insights.longestCycle')} value={t('common.days', { count: statistics.longestCycle })} />
        <StatCard
          label={t('insights.variation')}
          value={t('insights.variationDays', { days: statistics.cycleLengthVariation.toFixed(1) })}
        />
        <StatCard label={t('insights.cyclesTracked')} value={statistics.totalCyclesTracked.toString()} />
      </div>
    </InsightsSection>
  );
}
