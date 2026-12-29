import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CalendarGrid } from './CalendarGrid';
import type { DayData } from '../../lib/types';

vi.mock('../../contexts/DateFormatContext', () => ({
  useDateFormat: () => ({ formatLong: (date: Date) => date.toDateString() }),
}));

// November 2026 begins on Sunday; the sixth week is entirely December.
const days: DayData[] = Array.from({ length: 42 }, (_, i) => {
  const date = new Date(2026, 10, i + 1);
  return { date, timestamp: date.getTime(), isCurrentMonth: i < 30, isToday: i === 20,
    isPeriod: false, isPredictedPeriod: false, hasMood: i === 20,
    hasSymptoms: false, hasIntimacy: false, hasNote: false, cycleDay: i + 1 };
});

describe('compact month overview', () => {
  it('keeps neighbouring days but omits a wholly outside-month trailing week', () => {
    render(<CalendarGrid days={days} weekStartsOn={0} onDayClick={vi.fn()} />);
    expect(screen.getAllByRole('button')).toHaveLength(35);
    expect(screen.getByRole('button', { name: /Dec 05/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Dec 06/ })).not.toBeInTheDocument();
    expect(screen.queryByText('D21')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Nov 21/ })).toHaveAccessibleName(/cycle day 21.*mood logged/);
  });

  it('offers one tab stop and arrow/Home/End movement without activating a day', () => {
    const onDayClick = vi.fn();
    render(<CalendarGrid days={days} weekStartsOn={0} onDayClick={onDayClick} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons.filter(button => button.tabIndex === 0)).toHaveLength(1);
    const today = screen.getByRole('button', { name: /Nov 21/ });
    expect(today).toHaveAttribute('tabindex', '0');
    today.focus();
    fireEvent.keyDown(today, { key: 'ArrowLeft' });
    expect(screen.getByRole('button', { name: /Nov 20/ })).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
    expect(screen.getByRole('button', { name: /Nov 13/ })).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    expect(screen.getByRole('button', { name: /Nov 08/ })).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(screen.getByRole('button', { name: /Nov 14/ })).toHaveFocus();
    expect(onDayClick).not.toHaveBeenCalled();
  });
});
