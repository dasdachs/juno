import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { TextField } from '../ui';
import { openDatePicker } from '../../lib/dateFormat';

interface PeriodDateRangeProps {
  startDate: string;
  endDate: string;
  onStartChange: (value: string) => void;
  onEndChange: (value: string) => void;
}

const DAY_MS = 1000 * 60 * 60 * 24;

/** Start/end date fields for logging several period days at once. */
export function PeriodDateRange({ startDate, endDate, onStartChange, onEndChange }: PeriodDateRangeProps) {
  const { t } = useTranslation();
  const isValidRange = startDate && endDate && new Date(startDate) <= new Date(endDate);
  const dayCount = Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / DAY_MS) + 1;

  const today = format(new Date(), 'yyyy-MM-dd');

  return (
    <div className="stack">
      <TextField
        type="date"
        max={today}
        label={t('logging.period.startDate')}
        value={startDate}
        onChange={onStartChange}
        onClick={openDatePicker}
        onFocus={openDatePicker}
      />
      <TextField
        type="date"
        max={today}
        label={t('logging.period.endDate')}
        value={endDate}
        onChange={onEndChange}
        onClick={openDatePicker}
        onFocus={openDatePicker}
      />
      {isValidRange && <p className="small-text primary-text">{t('logging.period.rangeLength', { count: dayCount })}</p>}
    </div>
  );
}
