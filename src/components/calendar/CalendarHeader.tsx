import { useState } from 'react';
import { format } from 'date-fns';
import { Button, IconButton } from '../ui';
import { MonthPicker } from './MonthPicker';

interface CalendarHeaderProps {
  year: number;
  month: number;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
  onSelectMonth: (year: number, month: number) => void;
}

export function CalendarHeader({
  year, month, onPrevMonth, onNextMonth, onToday, onSelectMonth,
}: CalendarHeaderProps) {
  const [isPickerOpen, setPickerOpen] = useState(false);
  const monthLabel = format(new Date(year, month, 1), 'MMMM yyyy');

  return (
    <>
      <div className="calendar-header">
        <h3 aria-live="polite">
          <Button variant="text" className="calendar-month-trigger" icon="expand_more"
            aria-label={`Choose month, ${monthLabel}`} aria-haspopup="dialog"
            onClick={() => setPickerOpen(true)}>{monthLabel}</Button>
        </h3>
        <div className="calendar-navigation">
          <Button variant="text" onClick={onToday}>Today</Button>
          <IconButton icon="chevron_left" label="Previous month" onClick={onPrevMonth} />
          <IconButton icon="chevron_right" label="Next month" onClick={onNextMonth} />
        </div>
      </div>
      {isPickerOpen && <MonthPicker year={year} month={month} onClose={() => setPickerOpen(false)}
        onSelect={(nextYear, nextMonth) => { onSelectMonth(nextYear, nextMonth); setPickerOpen(false); }} />}
    </>
  );
}
