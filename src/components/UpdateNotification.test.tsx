import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { RegisterSWOptions } from 'vite-plugin-pwa/types';
import { UpdateNotification } from './UpdateNotification';

const activate = vi.fn();
let options: RegisterSWOptions;

vi.mock('virtual:pwa-register/react', async () => {
  const { useState } = await import('react');
  return {
    useRegisterSW: (given: RegisterSWOptions) => {
      const needRefresh = useState(false);
      options = { ...given, onNeedRefresh: () => needRefresh[1](true) };
      return { needRefresh, updateServiceWorker: activate };
    },
  };
});

const registration = { update: vi.fn(), waiting: {} };

function register() {
  act(() => options.onRegisteredSW?.('/sw.js', registration as unknown as ServiceWorkerRegistration));
}

describe('UpdateNotification', () => {
  beforeEach(() => {
    activate.mockReset();
    registration.update.mockReset().mockResolvedValue(undefined);
  });

  it('stays hidden after a first install', () => {
    render(<UpdateNotification />);
    register();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('activates a waiting version only when asked', () => {
    render(<UpdateNotification />);
    register();
    act(() => options.onNeedRefresh?.());
    expect(activate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Update' }));
    expect(activate).toHaveBeenCalledOnce();
  });

  it('can be put off', () => {
    render(<UpdateNotification />);
    register();
    act(() => options.onNeedRefresh?.());
    fireEvent.click(screen.getByRole('button', { name: 'Later' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(activate).not.toHaveBeenCalled();
  });

  it('looks for a new version when the app is brought back, and survives being offline', () => {
    registration.update.mockRejectedValue(new Error('offline'));
    const { unmount } = render(<UpdateNotification />);
    register();
    document.dispatchEvent(new Event('visibilitychange'));
    expect(registration.update).toHaveBeenCalledOnce();
    unmount();
    document.dispatchEvent(new Event('visibilitychange'));
    expect(registration.update).toHaveBeenCalledOnce();
  });
});
