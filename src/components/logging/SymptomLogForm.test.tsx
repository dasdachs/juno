import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SymptomLogForm } from './SymptomLogForm';

// Mock useRecords hook
const mockAddRecord = vi.fn(() => Promise.resolve());
const mockUpdateRecord = vi.fn(() => Promise.resolve());
const mockDeleteRecord = vi.fn(() => Promise.resolve());

vi.mock('../../hooks/useRecords', () => ({
  useRecords: () => ({
    addRecord: mockAddRecord,
    updateRecord: mockUpdateRecord,
    deleteRecord: mockDeleteRecord,
  }),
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

describe('SymptomLogForm', () => {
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
      render(<SymptomLogForm {...defaultProps} isOpen={false} />);

      expect(screen.queryByText('Log Symptoms')).not.toBeInTheDocument();
    });

    it('identifies a new entry by type and local date and offers no deletion', () => {
      const testDate = new Date(2024, 2, 15).getTime();
      render(<SymptomLogForm {...defaultProps} date={testDate} />);

      expect(screen.getByRole('dialog', { name: 'Log Symptoms' })).toBeInTheDocument();
      expect(screen.getByText('March 15, 2024')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    });
  });

  describe('save button state', () => {
    it('should disable Save button when no symptoms are selected', () => {
      render(<SymptomLogForm {...defaultProps} />);

      const saveButton = screen.getByRole('button', { name: 'Save' });
      expect(saveButton).toBeDisabled();
    });
  });

  describe('form submission', () => {
    it('should call addRecord when saving a new symptom log', async () => {
      render(<SymptomLogForm {...defaultProps} />);

      // Select a symptom
      const crampsSymptom = screen.getByText('Cramps');
      fireEvent.click(crampsSymptom);

      fireEvent.change(screen.getByPlaceholderText('Any additional notes...'), {
        target: { value: 'Test note' },
      });
      const saveButton = screen.getByRole('button', { name: 'Save' });
      expect(saveButton).toBeEnabled();
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(mockAddRecord).toHaveBeenCalledWith({
          type: 'symptom',
          data: expect.objectContaining({
            notes: 'Test note',
            symptoms: expect.arrayContaining([
              expect.objectContaining({ type: 'cramps' }),
            ]),
          }),
          tags: [],
        });
      });

      expect(defaultProps.onClose).toHaveBeenCalled();
    });

    it('should call updateRecord when editing an existing record', async () => {
      const existingRecord = {
        id: 'test-id',
        data: {
          date: Date.now(),
          symptoms: [{ type: 'headache' as const, severity: 2 as const }],
        },
      };

      render(<SymptomLogForm {...defaultProps} existingRecord={existingRecord} />);

      // Add another symptom
      const crampsSymptom = screen.getByText('Cramps');
      fireEvent.click(crampsSymptom);

      // Click save
      const saveButton = screen.getByRole('button', { name: 'Save' });
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(mockUpdateRecord).toHaveBeenCalledWith(
          'test-id',
          expect.objectContaining({
            data: expect.objectContaining({
              symptoms: expect.arrayContaining([
                expect.objectContaining({ type: 'headache' }),
                expect.objectContaining({ type: 'cramps' }),
              ]),
            }),
          })
        );
      });
    });
  });

  describe('delete functionality', () => {
    it('should call deleteRecord when Delete is clicked', async () => {
      const existingRecord = {
        id: 'test-id',
        data: {
          date: Date.now(),
          symptoms: [{ type: 'cramps' as const, severity: 2 as const }],
        },
      };

      render(<SymptomLogForm {...defaultProps} existingRecord={existingRecord} />);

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
    it('should call onClose when Cancel is clicked', () => {
      render(<SymptomLogForm {...defaultProps} />);

      const cancelButton = screen.getByRole('button', { name: 'Cancel' });
      fireEvent.click(cancelButton);

      expect(defaultProps.onClose).toHaveBeenCalled();
    });
  });
});
