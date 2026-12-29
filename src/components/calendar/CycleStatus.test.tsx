import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CycleStatus } from './CycleStatus';

const actions = { onCheckIn: vi.fn(), onViewToday: vi.fn(), onLogPeriod: vi.fn(), recordCount: 0 };

describe('cycle companion context', () => {
  it('gives a useful first step instead of disappearing without a cycle', () => {
    render(<CycleStatus {...actions} currentCycleDay={null} daysUntilPeriod={null} />);
    expect(screen.getByRole('heading', { name: /get to know your cycle/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check in today' })).toBeEnabled();
    expect(screen.getByText(/log a period when you're ready/i)).toBeInTheDocument();
  });

  it.each([
    [0, /may start today/i],
    [1, /may start tomorrow/i],
    [17, /in about 17 days/i],
    [-1, /1 day later than estimated/i],
    [-3, /3 days later than estimated/i],
  ])('describes a %s-day estimate without presenting a deadline', (days, text) => {
    render(<CycleStatus {...actions} currentCycleDay={12} daysUntilPeriod={days} confidence="low" />);
    expect(screen.getByRole('heading', { name: /day 12 of your cycle/i })).toBeInTheDocument();
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.queryByText(/overdue|-3 days/i)).not.toBeInTheDocument();
    expect(screen.getByText(/estimate.*cycles can vary/i)).toBeInTheDocument();
  });

  it('offers to log a period only once the estimate has passed', () => {
    const { rerender } = render(<CycleStatus {...actions} currentCycleDay={28} daysUntilPeriod={0} />);
    expect(screen.queryByRole('button', { name: 'Log period' })).not.toBeInTheDocument();
    rerender(<CycleStatus {...actions} currentCycleDay={32} daysUntilPeriod={-3} />);
    fireEvent.click(screen.getByRole('button', { name: 'Log period' }));
    expect(actions.onLogPeriod).toHaveBeenCalledOnce();
    rerender(<CycleStatus {...actions} currentCycleDay={32} daysUntilPeriod={-3} isPeriodToday />);
    expect(screen.queryByRole('button', { name: 'Log period' })).not.toBeInTheDocument();
  });

  it('prioritises a recorded period over a contradictory prediction', () => {
    render(<CycleStatus {...actions} currentCycleDay={1} daysUntilPeriod={27} isPeriodToday recordCount={2} />);
    expect(screen.getByRole('heading', { name: 'Period logged today' })).toBeInTheDocument();
    expect(screen.queryByText(/in about 27 days/i)).not.toBeInTheDocument();
    expect(screen.getByText('2 entries today')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'View today' })).toBeInTheDocument();
  });

  it('does not show a first-use prompt while the vault data is loading', () => {
    render(<CycleStatus {...actions} currentCycleDay={null} daysUntilPeriod={null} isLoading />);
    expect(screen.getByText(/getting your cycle ready/i)).toBeInTheDocument();
    expect(screen.queryByText(/log a period when you're ready/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check in today' })).toBeDisabled();
  });
});
