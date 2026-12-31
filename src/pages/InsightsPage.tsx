import { useTranslation } from 'react-i18next';
import { usePredictions } from '../hooks/usePredictions';
import { useCycles } from '../hooks/useCycles';
import {
  CurrentStatus,
  CycleStatisticsGrid,
  PredictionCard,
  RecentCycles,
} from '../components/insights';
import { Card, Icon } from '../components/ui';

export function InsightsPage() {
  const { t } = useTranslation();
  const { prediction, currentCycleDay, daysUntilPeriod, statistics } = usePredictions();
  const { cycles } = useCycles();

  const hasData = cycles.length > 0;

  return (
    <div className="page-container stack">
      <h1 className="page-title">{t('insights.title')}</h1>

      {!hasData ? (
        <Card className="empty-state">
          <Icon name="calendar_month" size="extra" />
          <p>{t('insights.empty')}</p>
        </Card>
      ) : (
        <>
          <CurrentStatus currentCycleDay={currentCycleDay} daysUntilPeriod={daysUntilPeriod} />
          {prediction && <PredictionCard prediction={prediction} />}
          {statistics && <CycleStatisticsGrid statistics={statistics} />}
          <RecentCycles cycles={cycles} />
        </>
      )}
    </div>
  );
}
