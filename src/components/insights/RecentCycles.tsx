import { useTranslation } from 'react-i18next';
import { useDateFormat } from '../../contexts/DateFormatContext';
import type { CycleData } from '../../lib/types';
import { Card, List, ListItem } from '../ui';
import { InsightsSection } from './InsightsSection';

function CycleLengths({ cycle }: { cycle: CycleData }) {
  const { t } = useTranslation();
  return (
    <div className="right-align">
      {cycle.cycleLength ? (
        <div>{t('common.days', { count: cycle.cycleLength })}</div>
      ) : (
        <div className="primary-text">{t('insights.currentCycle')}</div>
      )}
      {cycle.periodLength && <div className="supporting">{t('insights.periodDays', { count: cycle.periodLength })}</div>}
    </div>
  );
}

/** The six most recent cycles, newest first. */
export function RecentCycles({ cycles }: { cycles: CycleData[] }) {
  const { t } = useTranslation();
  const { formatShort } = useDateFormat();

  return (
    <InsightsSection title={t('insights.recentCycles')} icon="monitoring">
      <Card variant="outlined" className="list-card">
        <List>
          {cycles
            .slice(-6)
            .reverse()
            .map((cycle) => (
              <ListItem
                key={cycle.id}
                headline={t('insights.cycleNumber', { number: cycle.cycleNumber })}
                supporting={t('insights.cycleStarted', { date: formatShort(cycle.startDate) })}
                trailing={<CycleLengths cycle={cycle} />}
              />
            ))}
        </List>
      </Card>
    </InsightsSection>
  );
}
