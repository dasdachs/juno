import { Button, Card, Icon } from '../ui';
import { cx } from '../ui/cx';

interface CycleStatusProps {
  currentCycleDay: number | null | undefined;
  daysUntilPeriod: number | null;
  confidence?: string;
  isPeriodToday?: boolean;
  isLoading?: boolean;
  recordCount: number;
  onCheckIn: () => void;
  onLogPeriod: () => void;
  onViewToday: () => void;
}

function periodText(days: number): string {
  if (days < 0) {
    return `Your period is ${-days} ${days === -1 ? 'day' : 'days'} later than estimated. If it has started, log it here.`;
  }
  if (days === 0) return 'Your period may start today.';
  if (days === 1) return 'Your period may start tomorrow.';
  return `Next period in about ${days} days.`;
}

/** Today's context stays anchored to today, even while browsing other months. */
export function CycleStatus({
  currentCycleDay, daysUntilPeriod, confidence, isPeriodToday, isLoading,
  recordCount, onCheckIn, onLogPeriod, onViewToday,
}: CycleStatusProps) {
  const title = isLoading ? 'Getting your cycle ready…' : isPeriodToday ? 'Period logged today'
    : currentCycleDay ? `Day ${currentCycleDay} of your cycle` : "Let's get to know your cycle";
  const detail = isPeriodToday ? 'Keep track of your flow, or simply note how you feel.'
    : daysUntilPeriod !== null ? periodText(daysUntilPeriod)
    : "Log a period when you're ready to start seeing cycle estimates.";

  const isLate = !isLoading && !isPeriodToday && daysUntilPeriod !== null && daysUntilPeriod < 0;

  return (
    <Card variant="elevated" className="no-elevate cycle-companion" aria-label="Your cycle today" aria-busy={!!isLoading}>
      <div className="companion-eyebrow">
        <span className="companion-symbol"><Icon name={isPeriodToday ? 'water_drop' : 'spa'} /></span>
        <span>A moment for you</span>
      </div>
      <div className="companion-context" aria-live="polite">
        <h2>{title}</h2>
        {!isLoading && <p className="companion-detail">{detail}</p>}
        {!isLoading && !isPeriodToday && daysUntilPeriod !== null && (
          <p className="supporting">
            {confidence === 'low' ? 'An early estimate' : 'An estimate, not a deadline'}
            <span className="companion-caveat"> · Cycles can vary.</span>
          </p>
        )}
      </div>
      <div className="companion-check-in">
        {isLate && <Button variant="outlined" icon="water_drop" onClick={onLogPeriod} fullWidth>Log period</Button>}
        <Button icon="add" onClick={onCheckIn} disabled={isLoading} fullWidth>Check in today</Button>
        <p className="supporting">Your flow, your mood, or anything on your mind.</p>
      </div>
      {!isLoading && (
        <div className={cx('companion-today', recordCount > 0 && 'has-entries')}>
          <span className="supporting">
            {recordCount ? `${recordCount} ${recordCount === 1 ? 'entry' : 'entries'} today` : 'Take it one day at a time.'}
          </span>
          <Button variant="text" onClick={onViewToday}>View today</Button>
        </div>
      )}
    </Card>
  );
}
