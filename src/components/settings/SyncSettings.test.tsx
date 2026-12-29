import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SyncSettings } from './SyncSettings';

const mockPush = vi.fn();

vi.mock('../../lib/sync/SyncEngine', () => ({
  SyncEngine: class {
    push = mockPush;
  },
}));

vi.mock('../../lib/sync/adapters/FileSyncAdapter', () => ({
  FileSyncAdapter: class {},
}));

vi.mock('../../lib/db', () => ({
  getSettings: vi.fn().mockResolvedValue({ deviceId: 'dev', lastSyncAt: undefined }),
}));

const STRONG = 'violet harbor tractor mellow quartz';

function fill(pass: string, confirm: string) {
  fireEvent.change(screen.getByLabelText('Sync passphrase'), { target: { value: pass } });
  fireEvent.change(screen.getByLabelText('Confirm sync passphrase'), { target: { value: confirm } });
  fireEvent.click(screen.getByRole('button', { name: /Push/ }));
}

describe('SyncSettings push validation', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockPush.mockResolvedValue({ unreadable: 0 });
  });

  it('refuses a weak passphrase', async () => {
    render(<SyncSettings />);
    fill('passwordpassword', 'passwordpassword');
    expect(await screen.findByText(/too easy to guess/, {}, { timeout: 10000 })).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  }, 15000);

  it('refuses when the confirmation does not match', async () => {
    render(<SyncSettings />);
    fill(STRONG, STRONG + ' x');
    expect(await screen.findByText(/do not match/)).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('pushes with a strong, confirmed passphrase', async () => {
    render(<SyncSettings />);
    fill(STRONG, STRONG);
    expect(await screen.findByText(/encrypted sync file downloaded successfully/i)).toBeInTheDocument();
    expect(mockPush).toHaveBeenCalledWith(STRONG);
    expect(screen.getByLabelText('Sync passphrase')).toHaveValue('');
    expect(screen.getByLabelText('Confirm sync passphrase')).toHaveValue('');
  });

  it('reports a failed export and lets the user retry', async () => {
    mockPush.mockRejectedValueOnce(new Error('Export failed'));
    render(<SyncSettings />);
    fill(STRONG, STRONG);
    expect(await screen.findByText(/export failed/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Push/ })).toBeEnabled();
  });
});
