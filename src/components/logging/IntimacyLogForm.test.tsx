import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { IntimacyLogForm } from './IntimacyLogForm';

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

describe('IntimacyLogForm', () => {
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
      render(<IntimacyLogForm {...defaultProps} isOpen={false} />);

      expect(screen.queryByText('Log Intimacy')).not.toBeInTheDocument();
    });

    it('identifies a new entry by type and local date and offers no deletion', () => {
      const testDate = new Date(2024, 2, 15).getTime();
      render(<IntimacyLogForm {...defaultProps} date={testDate} />);

      expect(screen.getByRole('dialog', { name: 'Log Intimacy' })).toBeInTheDocument();
      expect(screen.getByText('March 15, 2024')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    });

    it('should display protection options', () => {
      render(<IntimacyLogForm {...defaultProps} />);

      expect(screen.getByText('Protected')).toBeInTheDocument();
      expect(screen.getByText('Unprotected')).toBeInTheDocument();
    });
  });

  describe('save button state', () => {
    it('should disable Save button when no type is selected', () => {
      render(<IntimacyLogForm {...defaultProps} />);

      const saveButton = screen.getByRole('button', { name: 'Save' });
      expect(saveButton).toBeDisabled();
    });
  });

  describe('form submission', () => {
    it('should call addRecord when saving a new intimacy log', async () => {
      render(<IntimacyLogForm {...defaultProps} />);

      // Select protected
      const protectedOption = screen.getByText('Protected');
      fireEvent.click(protectedOption);

      fireEvent.change(screen.getByPlaceholderText('Any additional notes...'), {
        target: { value: 'Test note' },
      });
      const saveButton = screen.getByRole('button', { name: 'Save' });
      expect(saveButton).toBeEnabled();
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(mockAddRecord).toHaveBeenCalledWith({
          type: 'intimacy',
          data: expect.objectContaining({
            notes: 'Test note',
            type: 'protected',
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
          type: 'protected' as const,
        },
      };

      render(<IntimacyLogForm {...defaultProps} existingRecord={existingRecord} />);

      // Change to unprotected
      const unprotectedOption = screen.getByText('Unprotected');
      fireEvent.click(unprotectedOption);

      // Click save
      const saveButton = screen.getByRole('button', { name: 'Save' });
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(mockUpdateRecord).toHaveBeenCalledWith(
          'test-id',
          expect.objectContaining({
            data: expect.objectContaining({
              type: 'unprotected',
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
          type: 'protected' as const,
        },
      };

      render(<IntimacyLogForm {...defaultProps} existingRecord={existingRecord} />);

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
      render(<IntimacyLogForm {...defaultProps} />);

      const cancelButton = screen.getByRole('button', { name: 'Cancel' });
      fireEvent.click(cancelButton);

      expect(defaultProps.onClose).toHaveBeenCalled();
    });
  });
});
