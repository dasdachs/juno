import { InsightsSection } from './InsightsSection';
import { StatCard } from './StatCard';

interface CurrentStatusProps {
  currentCycleDay: number | null;
  daysUntilPeriod: number | null;
}

export function CurrentStatus({ currentCycleDay, daysUntilPeriod }: CurrentStatusProps) {
  const estimateHasPassed = daysUntilPeriod !== null && daysUntilPeriod < 0;
  const estimateIsToday = daysUntilPeriod === 0;
  let estimate: string | number = daysUntilPeriod ?? '-';
  if (estimateHasPassed) estimate = 'Passed';
  if (estimateIsToday) estimate = 'Today';

  return (
    <InsightsSection title="Current Status">
      <div className="stat-grid">
        <StatCard emphasis label="Cycle Day" value={currentCycleDay ?? '-'} />
        <StatCard
          emphasis
          label={estimateHasPassed || estimateIsToday ? 'Estimated Period Start' : 'Days Until Period'}
          value={estimate}
        />
      </div>
    </InsightsSection>
  );
}
