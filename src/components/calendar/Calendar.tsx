import { useTranslation } from 'react-i18next';
import { useProfile } from '../../hooks/useProfile';
import type { usePredictions } from '../../hooks/usePredictions';
import { useDateFormat } from '../../contexts/DateFormatContext';
import { CycleStatus } from './CycleStatus';
import { MonthOverview } from './MonthOverview';
import type { DayData, HealthRecord } from '../../lib/types';

interface CalendarProps {
  predictions: ReturnType<typeof usePredictions>;
  records: HealthRecord[];
  recordsLoading: boolean;
  getRecordsByDate: (date: number) => HealthRecord[];
  onDaySelect: (day: DayData) => void;
  onCheckIn: () => void;
  onLogPeriod: () => void;
}

export function Calendar(props: CalendarProps) {
  const { t } = useTranslation();
  const { predictions, records, recordsLoading, getRecordsByDate, onDaySelect, onCheckIn, onLogPeriod } = props;
  const { profile } = useProfile();
  const { today: todayTimestamp, getMonthData, currentCycleDay, daysUntilPeriod, prediction, isLoading } = predictions;
  const { formatLong } = useDateFormat();
  const now = new Date(todayTimestamp);
  const today = getMonthData(now.getFullYear(), now.getMonth(), records).days.find(day => day.isToday)!;

  return (
    <div className="cycle-home">
      <header className="cycle-home-heading">
        <p className="supporting">{formatLong(now, true)}</p>
        <h1>{t('calendar.title')}</h1>
        <p>{t('calendar.subtitle')}</p>
      </header>
      <div className="cycle-home-content">
        <CycleStatus
          currentCycleDay={currentCycleDay}
          daysUntilPeriod={daysUntilPeriod}
          confidence={prediction?.confidence}
          isPeriodToday={today.isPeriod}
          isLoading={isLoading || recordsLoading}
          recordCount={getRecordsByDate(todayTimestamp).length}
          onCheckIn={onCheckIn}
          onLogPeriod={onLogPeriod}
          onViewToday={() => onDaySelect(today)}
        />
        <MonthOverview
          getMonthData={getMonthData}
          records={records}
          weekStartsOn={profile?.weekStartsOn ?? 0}
          onDaySelect={onDaySelect}
        />
      </div>
    </div>
  );
}
