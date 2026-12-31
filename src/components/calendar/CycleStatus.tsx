import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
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

function periodText(days: number, t: TFunction): string {
  if (days < 0) return t('cycleStatus.late', { count: -days });
  if (days === 0) return t('cycleStatus.mayStartToday');
  if (days === 1) return t('cycleStatus.mayStartTomorrow');
  return t('cycleStatus.nextPeriod', { count: days });
}

/** Today's context stays anchored to today, even while browsing other months. */
export function CycleStatus({
  currentCycleDay, daysUntilPeriod, confidence, isPeriodToday, isLoading,
  recordCount, onCheckIn, onLogPeriod, onViewToday,
}: CycleStatusProps) {
  const { t } = useTranslation();
  const title = isLoading ? t('cycleStatus.loading') : isPeriodToday ? t('cycleStatus.periodToday')
    : currentCycleDay ? t('cycleStatus.cycleDay', { day: currentCycleDay }) : t('cycleStatus.noCycle');
  const detail = isPeriodToday ? t('cycleStatus.periodTodayDetail')
    : daysUntilPeriod !== null ? periodText(daysUntilPeriod, t)
    : t('cycleStatus.noCycleDetail');

  const isLate = !isLoading && !isPeriodToday && daysUntilPeriod !== null && daysUntilPeriod < 0;

  return (
    <Card variant="elevated" className="no-elevate cycle-companion" aria-label={t('cycleStatus.label')} aria-busy={!!isLoading}>
      <div className="companion-eyebrow">
        <span className="companion-symbol"><Icon name={isPeriodToday ? 'water_drop' : 'spa'} /></span>
        <span>{t('cycleStatus.eyebrow')}</span>
      </div>
      <div className="companion-context" aria-live="polite">
        <h2>{title}</h2>
        {!isLoading && <p className="companion-detail">{detail}</p>}
        {!isLoading && !isPeriodToday && daysUntilPeriod !== null && (
          <p className="supporting">
            {t(confidence === 'low' ? 'cycleStatus.earlyEstimate' : 'cycleStatus.estimate')}
            <span className="companion-caveat"> {t('cycleStatus.caveat')}</span>
          </p>
        )}
      </div>
      <div className="companion-check-in">
        {isLate && <Button variant="outlined" icon="water_drop" onClick={onLogPeriod} fullWidth>{t('cycleStatus.logPeriod')}</Button>}
        <Button icon="add" onClick={onCheckIn} disabled={isLoading} fullWidth>{t('cycleStatus.checkIn')}</Button>
        <p className="supporting">{t('cycleStatus.checkInHint')}</p>
      </div>
      {!isLoading && (
        <div className={cx('companion-today', recordCount > 0 && 'has-entries')}>
          <span className="supporting">
            {recordCount ? t('cycleStatus.entriesToday', { count: recordCount }) : t('cycleStatus.noEntriesToday')}
          </span>
          <Button variant="text" onClick={onViewToday}>{t('cycleStatus.viewToday')}</Button>
        </div>
      )}
    </Card>
  );
}
