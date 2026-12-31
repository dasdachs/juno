import { useTranslation } from 'react-i18next';
import type { DayData } from '../../lib/types';
import { useDateFormat } from '../../contexts/DateFormatContext';
import { cx } from '../ui';
import { buildDayLabel } from './dayLabel';

interface CalendarDayProps {
  day: DayData;
  onClick: (day: DayData) => void;
  tabIndex?: number;
  onFocus?: () => void;
}

/** A quiet day marker; detailed cycle and record context stays in its accessible name and sheet. */
export function CalendarDay({ day, onClick, tabIndex, onFocus }: CalendarDayProps) {
  const { t } = useTranslation();
  const { formatLong } = useDateFormat();
  const predicted = day.isPredictedPeriod && !day.isPeriod;
  const flowClass = day.isPeriod && `flow-${day.flowIntensity ?? 'medium'}`;
  const hasCheckIn = day.hasIntimacy || day.hasSymptoms || day.hasMood || day.hasNote || day.suppliedStart;

  return (
    <button
      type="button"
      className={cx('calendar-day', !day.isCurrentMonth && 'outside', day.isToday && 'today', predicted && 'predicted')}
      onClick={() => onClick(day)}
      tabIndex={tabIndex}
      onFocus={onFocus}
      aria-label={buildDayLabel(day, formatLong, t)}
      aria-current={day.isToday ? 'date' : undefined}
    >
      <span aria-hidden="true" className={cx('day-number', flowClass)}>{day.date.getDate()}</span>
      <span className="day-dots" aria-hidden="true">
        {hasCheckIn && <span className="dot check-in-dot" />}
      </span>
    </button>
  );
}
