import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CalendarHeader } from './CalendarHeader';
import { useCalendarMonth } from './useCalendarMonth';

function Harness() {
  const view = useCalendarMonth();
  return <CalendarHeader year={view.year} month={view.month} onPrevMonth={view.prevMonth}
    onNextMonth={view.nextMonth} onToday={view.today} onSelectMonth={view.goToMonth} />;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-21T12:00:00'));
});
afterEach(() => vi.useRealTimers());

describe('month navigation without a permanent form', () => {
  it('applies a selected month and year together, only on confirmation', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: /choose month/i }));
    fireEvent.change(screen.getByLabelText('Month'), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Year'), { target: { value: '2020' } });
    expect(screen.getByRole('button', { name: 'Choose month, November 2026' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show month' }));
    expect(screen.getByRole('button', { name: 'Choose month, February 2020' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Today' }));
    expect(screen.getByRole('button', { name: 'Choose month, November 2026' })).toBeInTheDocument();
  });

  it('cancels a picker without changing the visible month', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: /choose month/i }));
    fireEvent.change(screen.getByLabelText('Month'), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Close Go to a month' }));
    expect(screen.getByRole('button', { name: 'Choose month, November 2026' })).toBeInTheDocument();
  });

  it('includes the browsed year even when arrows go beyond the usual picker range', () => {
    render(<Harness />);
    for (let i = 0; i < 26; i++) fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    fireEvent.click(screen.getByRole('button', { name: 'Choose month, January 2029' }));
    expect(screen.getByLabelText('Year')).toHaveValue('2029');
    fireEvent.click(screen.getByRole('button', { name: 'Show month' }));
    expect(screen.getByRole('button', { name: 'Choose month, January 2029' })).toBeInTheDocument();
  });
});
