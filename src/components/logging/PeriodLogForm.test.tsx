import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { addDays, format } from 'date-fns';
import { PeriodLogForm } from './PeriodLogForm';
import { addRecords as mockAddRecords, updateRecord as mockUpdateRecord } from '../../lib/recordWrites';

const mockDeleteRecord = vi.fn(() => Promise.resolve());

vi.mock('../../lib/recordWrites', () => ({ addRecords: vi.fn(), updateRecord: vi.fn() }));

vi.mock('../../hooks/useRecords', () => ({
  useRecords: () => ({ deleteRecord: mockDeleteRecord }),
}));

// Mock logger
vi.mock('../../lib/logger', () => ({
  logger: {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

const mockShowToast = vi.fn();
vi.mock('../../contexts/ToastContext', () => ({
  useToast: () => ({ showToast: mockShowToast }),
}));

vi.mock('../../contexts/DateFormatContext', async () => {
  const { formatLongDate, formatShortDate } = await import('../../lib/dateFormat');
  return {
    useDateFormat: () => ({
      dateFormat: 'us',
      setDateFormat: vi.fn(),
      formatLong: (date: Date | number, withWeekday?: boolean) =>
        formatLongDate(date, 'us', withWeekday),
      formatShort: (date: Date | number) => formatShortDate(date, 'us'),
    }),
  };
});

describe('PeriodLogForm', () => {
  const defaultProps = {
    isOpen: true,
    onClose: vi.fn(),
    date: Date.now(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('rendering', () => {
    it('should not render content when isOpen is false', () => {
      render(<PeriodLogForm {...defaultProps} isOpen={false} />);

      expect(screen.queryByText('Log Period')).not.toBeInTheDocument();
    });

    it('identifies a new entry by type and local date and offers no deletion', () => {
      const testDate = new Date(2024, 2, 15).getTime();
      render(<PeriodLogForm {...defaultProps} date={testDate} />);

      expect(screen.getByRole('dialog', { name: 'Log Period' })).toBeInTheDocument();
      expect(screen.getByText('March 15, 2024')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    });

    it('should display mode toggle buttons', () => {
      render(<PeriodLogForm {...defaultProps} />);

      expect(screen.getByText('Single Day')).toBeInTheDocument();
      expect(screen.getByText('Multiple Days')).toBeInTheDocument();
    });

    it('should display flow intensity options', () => {
      render(<PeriodLogForm {...defaultProps} />);

      expect(screen.getByText('Light')).toBeInTheDocument();
      expect(screen.getByText('Medium')).toBeInTheDocument();
      expect(screen.getByText('Heavy')).toBeInTheDocument();
    });
  });

  describe('save button state', () => {
    it('should disable Save button when no flow intensity is selected', () => {
      render(<PeriodLogForm {...defaultProps} />);

      const saveButton = screen.getByRole('button', { name: 'Save' });
      expect(saveButton).toBeDisabled();
    });
  });

  describe('form submission - single day mode', () => {
    it('saves the first period entry at local midnight', async () => {
      const day = new Date(2024, 2, 15).getTime();
      render(<PeriodLogForm {...defaultProps} date={new Date(2024, 2, 15, 16).getTime()} />);

      // Select flow intensity
      const mediumFlow = screen.getByText('Medium');
      fireEvent.click(mediumFlow);

      const saveButton = screen.getByRole('button', { name: 'Save' });
      expect(saveButton).toBeEnabled();
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(mockAddRecords).toHaveBeenCalledWith([{
          type: 'period',
          data: expect.objectContaining({
            date: day,
            flowIntensity: 'medium',
          }),
          tags: [],
        }]);
      });

      expect(defaultProps.onClose).toHaveBeenCalled();
    });

    it('should call updateRecord when editing an existing record', async () => {
      const existingRecord = {
        id: 'test-id',
        data: {
          date: Date.now(),
          flowIntensity: 'light' as const,
        },
      };

      render(<PeriodLogForm {...defaultProps} existingRecord={existingRecord} />);

      expect(screen.getByRole('button', { name: 'Light' })).toHaveAttribute('aria-pressed', 'true');

      // Change flow intensity
      const heavyFlow = screen.getByText('Heavy');
      fireEvent.click(heavyFlow);

      // Click save
      const saveButton = screen.getByRole('button', { name: 'Save' });
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(mockUpdateRecord).toHaveBeenCalledWith(
          'test-id',
          expect.objectContaining({
            data: expect.objectContaining({
              flowIntensity: 'heavy',
            }),
          })
        );
      });
    });
  });

  describe('multi-day mode', () => {
    it('saves each local day in the range, including both endpoints', async () => {
      render(<PeriodLogForm {...defaultProps} date={new Date(2024, 2, 9).getTime()} />);
      fireEvent.click(screen.getByRole('button', { name: 'Multiple Days' }));
      fireEvent.change(screen.getByLabelText('End Date'), { target: { value: '2024-03-11' } });
      fireEvent.click(screen.getByRole('button', { name: 'Medium' }));
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));

      await waitFor(() => expect(defaultProps.onClose).toHaveBeenCalledOnce());
      expect(mockAddRecords).toHaveBeenCalledOnce();
      expect(mockAddRecords).toHaveBeenCalledWith([9, 10, 11].map(day => ({
        type: 'period',
        data: expect.objectContaining({ date: new Date(2024, 2, day).getTime(), flowIntensity: 'medium' }),
        tags: [],
      })));
    });

    it('rejects a reversed range without creating a cycle or losing the draft', async () => {
      render(<PeriodLogForm {...defaultProps} date={new Date(2024, 2, 9).getTime()} />);
      fireEvent.click(screen.getByRole('button', { name: 'Multiple Days' }));
      fireEvent.change(screen.getByLabelText('Start Date'), { target: { value: '2024-03-10' } });
      fireEvent.click(screen.getByRole('button', { name: 'Medium' }));
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));

      await waitFor(() => expect(mockShowToast).toHaveBeenCalledWith(expect.stringMatching(/start date/i), 'error'));
      expect(mockAddRecords).not.toHaveBeenCalled();
      expect(defaultProps.onClose).not.toHaveBeenCalled();
      expect(screen.getByLabelText('Start Date')).toHaveValue('2024-03-10');
    });

    it('refuses a range that runs past today and keeps the draft', async () => {
      const today = new Date();
      const tomorrow = format(addDays(today, 1), 'yyyy-MM-dd');
      render(<PeriodLogForm {...defaultProps} date={today.getTime()} />);
      fireEvent.click(screen.getByRole('button', { name: 'Multiple Days' }));
      fireEvent.change(screen.getByLabelText('End Date'), { target: { value: tomorrow } });
      fireEvent.click(screen.getByRole('button', { name: 'Medium' }));
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));

      await waitFor(() => expect(mockShowToast).toHaveBeenCalledWith(expect.stringMatching(/future/i), 'error'));
      expect(mockAddRecords).not.toHaveBeenCalled();
      expect(screen.getByLabelText('End Date')).toHaveValue(tomorrow);
    });

    it('asks for a second Save before logging an unusually long range', async () => {
      render(<PeriodLogForm {...defaultProps} date={new Date(2024, 2, 1).getTime()} />);
      fireEvent.click(screen.getByRole('button', { name: 'Multiple Days' }));
      fireEvent.change(screen.getByLabelText('End Date'), { target: { value: '2024-03-15' } });
      fireEvent.click(screen.getByRole('button', { name: 'Medium' }));
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
      expect(await screen.findByRole('alert')).toHaveTextContent('15 days');
      expect(mockAddRecords).not.toHaveBeenCalled();

      // Changing the dates withdraws the confirmation.
      fireEvent.change(screen.getByLabelText('End Date'), { target: { value: '2024-03-16' } });
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
      expect(await screen.findByRole('alert')).toHaveTextContent('16 days');
      await waitFor(() => expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled());
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
      await waitFor(() => expect(mockAddRecords).toHaveBeenCalledOnce());
    });

    it('logs a 14-day range without asking', async () => {
      render(<PeriodLogForm {...defaultProps} date={new Date(2024, 2, 1).getTime()} />);
      fireEvent.click(screen.getByRole('button', { name: 'Multiple Days' }));
      fireEvent.change(screen.getByLabelText('End Date'), { target: { value: '2024-03-14' } });
      fireEvent.click(screen.getByRole('button', { name: 'Medium' }));
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
      await waitFor(() => expect(mockAddRecords).toHaveBeenCalledOnce());
    });

    it('should not show mode toggle for existing records', () => {
      const existingRecord = {
        id: 'test-id',
        data: {
          date: Date.now(),
          flowIntensity: 'medium' as const,
        },
      };

      render(<PeriodLogForm {...defaultProps} existingRecord={existingRecord} />);

      expect(screen.queryByText('Single Day')).not.toBeInTheDocument();
      expect(screen.queryByText('Multiple Days')).not.toBeInTheDocument();
    });
  });

  describe('delete functionality', () => {
    it('should call deleteRecord when Delete is clicked', async () => {
      const existingRecord = {
        id: 'test-id',
        data: {
          date: Date.now(),
          flowIntensity: 'medium' as const,
        },
      };

      render(<PeriodLogForm {...defaultProps} existingRecord={existingRecord} />);

      // Deleting is a two-step confirmation
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
      fireEvent.click(screen.getByRole('button', { name: 'Confirm Delete' }));

      await waitFor(() => {
        expect(mockDeleteRecord).toHaveBeenCalledWith('test-id');
      });

      expect(defaultProps.onClose).toHaveBeenCalled();
    });
  });

  describe('cancel functionality', () => {
    it('should reset mode when cancelled', () => {
      render(<PeriodLogForm {...defaultProps} />);

      // Switch to multi mode
      const multiDayButton = screen.getByText('Multiple Days');
      fireEvent.click(multiDayButton);

      expect(screen.getByText('Start Date')).toBeInTheDocument();

      // Cancel
      const cancelButton = screen.getByRole('button', { name: 'Cancel' });
      fireEvent.click(cancelButton);

      expect(defaultProps.onClose).toHaveBeenCalled();
      expect(screen.queryByLabelText('Start Date')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Single Day' })).toHaveAttribute('aria-pressed', 'true');
    });
  });

  describe('notes field', () => {
    it('should include notes in saved data', async () => {
      render(<PeriodLogForm {...defaultProps} />);

      // Select flow intensity
      const mediumFlow = screen.getByText('Medium');
      fireEvent.click(mediumFlow);

      // Enter notes
      const notesInput = screen.getByPlaceholderText('Any additional notes...');
      fireEvent.change(notesInput, { target: { value: 'Test note' } });

      // Save
      const saveButton = screen.getByRole('button', { name: 'Save' });
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(mockAddRecords).toHaveBeenCalledWith([{
          type: 'period',
          data: expect.objectContaining({
            notes: 'Test note',
          }),
          tags: [],
        }]);
      });
    });
  });

  describe('existing record initialization', () => {
    it('should pre-populate form with existing notes', () => {
      const existingRecord = {
        id: 'test-id',
        data: {
          date: Date.now(),
          flowIntensity: 'medium' as const,
          notes: 'Existing note',
        },
      };

      render(<PeriodLogForm {...defaultProps} existingRecord={existingRecord} />);

      const notesInput = screen.getByPlaceholderText('Any additional notes...');
      expect(notesInput).toHaveValue('Existing note');
    });
  });
});
