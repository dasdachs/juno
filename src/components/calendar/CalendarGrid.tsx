import { useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { CalendarDay } from './CalendarDay';
import type { DayData } from '../../lib/types';

interface CalendarGridProps {
  days: DayData[];
  weekStartsOn: 0 | 1;
  onDayClick: (day: DayData) => void;
}

/** `index` 0 is Sunday. 7 January 2024 was one. */
const weekdayName = (index: number) => format(new Date(2024, 0, 7 + index), 'EEE');

export function CalendarGrid({ days, weekStartsOn, onDayClick }: CalendarGridProps) {
  const { t } = useTranslation();
  const lastCurrentDay = days.reduce((last, day, i) => day.isCurrentMonth ? i : last, 0);
  const visibleDays = days.slice(0, Math.ceil((lastCurrentDay + 1) / 7) * 7);
  const initialDay = visibleDays.find(day => day.isToday) ?? days.find(day => day.isCurrentMonth);
  const [focusDate, setFocusDate] = useState(initialDay?.timestamp);
  const grid = useRef<HTMLDivElement>(null);
  const weekdays = Array.from({ length: 7 }, (_, i) => weekdayName(weekStartsOn + i));

  const moveFocus = (event: KeyboardEvent<HTMLDivElement>) => {
    const buttons = Array.from(grid.current?.querySelectorAll('button') ?? []);
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    if (index < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    const targets: Record<string, number> = {
      ArrowLeft: index - 1, ArrowRight: index + 1, ArrowUp: index - 7, ArrowDown: index + 7,
      Home: index - index % 7, End: index + 6 - index % 7,
    };
    if (!(event.key in targets)) return;
    event.preventDefault();
    buttons[Math.max(0, Math.min(buttons.length - 1, targets[event.key]))]?.focus();
  };

  return (
    <div className="calendar-grid" ref={grid} role="group" aria-label={t('calendar.daysOfMonth')} onKeyDown={moveFocus}>
      {weekdays.map(day => <div key={day} className="calendar-weekday">{day}</div>)}
      {visibleDays.map(day => (
        <CalendarDay key={day.timestamp} day={day} onClick={onDayClick}
          tabIndex={day.timestamp === focusDate ? 0 : -1} onFocus={() => setFocusDate(day.timestamp)} />
      ))}
    </div>
  );
}
