import { useMemo } from 'react';
import { useSwipeable } from 'react-swipeable';
import { useTranslation } from 'react-i18next';
import { Card } from '../ui';
import { CalendarHeader } from './CalendarHeader';
import { CalendarGrid } from './CalendarGrid';
import { CalendarLegend } from './CalendarLegend';
import { useCalendarMonth } from './useCalendarMonth';
import type { CalendarMonthData, DayData, HealthRecord } from '../../lib/types';

interface MonthOverviewProps {
  getMonthData: (year: number, month: number, records: HealthRecord[]) => CalendarMonthData;
  records: HealthRecord[];
  weekStartsOn: 0 | 1;
  onDaySelect: (day: DayData) => void;
}

export function MonthOverview({ getMonthData, records, weekStartsOn, onDaySelect }: MonthOverviewProps) {
  const { t } = useTranslation();
  const view = useCalendarMonth();
  const { days } = useMemo(() => getMonthData(view.year, view.month, records),
    [getMonthData, view.year, view.month, records]);
  const swipe = useSwipeable({ onSwipedLeft: view.nextMonth, onSwipedRight: view.prevMonth, delta: 50 });

  return (
    <Card variant="elevated" className="no-elevate month-overview" aria-label={t('calendar.yourDays')}>
      <div className="month-overview-intro">
        <h2>{t('calendar.yourDays')}</h2>
        <p className="supporting">{t('calendar.yourDaysHint')}</p>
      </div>
      <CalendarHeader year={view.year} month={view.month} onPrevMonth={view.prevMonth}
        onNextMonth={view.nextMonth} onToday={view.today} onSelectMonth={view.goToMonth} />
      <div {...swipe}>
        <CalendarGrid key={`${view.year}-${view.month}-${weekStartsOn}`} days={days}
          weekStartsOn={weekStartsOn} onDayClick={onDaySelect} />
      </div>
      <CalendarLegend />
    </Card>
  );
}
