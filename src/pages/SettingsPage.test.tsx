import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../contexts/ThemeContext';
import { SettingsPage } from './SettingsPage';
import { db } from '../lib/db';

const resetDb = () => Promise.all(db.tables.map((t) => t.clear()));

const mockLock = vi.fn();

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({ lock: mockLock }),
}));

const mockSetDateFormat = vi.fn();

vi.mock('../contexts/DateFormatContext', () => ({
  useDateFormat: () => ({
    dateFormat: 'us',
    setDateFormat: mockSetDateFormat,
  }),
}));

describe('SettingsPage preferences', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  beforeEach(async () => {
    await resetDb();
    // The theme is read from localStorage, which this jsdom setup does not provide
    vi.stubGlobal('localStorage', { getItem: () => null });
    mockSetDateFormat.mockClear();
  });

  it('labels an unversioned build as development in About', async () => {
    render(<ThemeProvider><MemoryRouter><SettingsPage /></MemoryRouter></ThemeProvider>);
    expect(await screen.findByText('Development build')).toBeInTheDocument();
    await screen.findByText('Date Format');
  });

  it('shows the three date format options with a live preview', async () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <SettingsPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    await waitFor(() => expect(screen.getByText('Date Format')).toBeInTheDocument());

    expect(screen.getByRole('button', { name: /US.*January 15, 2024/s })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /International.*15 January 2024/s })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ISO.*2024-01-15/s })).toBeInTheDocument();
  });

  it('marks the currently selected style as active', async () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <SettingsPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    await waitFor(() => expect(screen.getByText('Date Format')).toBeInTheDocument());

    expect(screen.getByRole('button', { name: /^US/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('calls setDateFormat when a different style is chosen', async () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <SettingsPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    await waitFor(() => expect(screen.getByText('Date Format')).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: /^International/ }));

    expect(mockSetDateFormat).toHaveBeenCalledWith('international');
  });
});

describe('SettingsPage delete all data', () => {
  const originalLocation = window.location;
  const reload = vi.fn();

  beforeEach(async () => {
    await resetDb();
    mockLock.mockClear();
    reload.mockClear();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, reload },
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('only deletes once DELETE is typed; then locks, wipes storage and reloads', async () => {
    const mockStorageClear = vi.fn();
    vi.stubGlobal('localStorage', { clear: mockStorageClear, getItem: () => null });
    render(
      <ThemeProvider>
        <MemoryRouter>
          <SettingsPage />
        </MemoryRouter>
      </ThemeProvider>
    );
    await waitFor(() => expect(screen.getByText('Date Format')).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: /Delete All Data/ }));
    const confirmBtn = screen.getByRole('button', { name: 'Delete' });
    expect(confirmBtn).toBeDisabled();
    fireEvent.click(confirmBtn);
    expect(mockLock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByPlaceholderText('Type DELETE'), { target: { value: 'DELETE' } });
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(reload).toHaveBeenCalled());
    expect(mockLock).toHaveBeenCalledTimes(1);
    expect(mockStorageClear).toHaveBeenCalled();
  });
});
