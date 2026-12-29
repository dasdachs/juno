import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';

type Listener = (e: 'rotated' | 'wiped' | 'settings') => void;
const listeners = new Set<Listener>();

vi.mock('../lib/vaultEvents', () => ({
  onVaultEvent: vi.fn((l: Listener) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }),
  emitLocal: vi.fn(),
  announce: vi.fn(),
}));

vi.mock('../lib/crypto', () => ({
  initCrypto: vi.fn(() => Promise.resolve()),
  isUnlocked: vi.fn(() => true),
  lock: vi.fn(),
  unlock: vi.fn(() => Promise.resolve(true)),
  createVault: vi.fn(() => Promise.resolve()),
  changePassword: vi.fn(() => Promise.resolve(true)),
}));

vi.mock('../lib/db', () => ({
  hasExistingVault: vi.fn(() => Promise.resolve(true)),
  discardVaultKey: vi.fn(() => Promise.resolve()),
  getSettings: vi.fn(() =>
    Promise.resolve({
      id: 'primary',
      sessionTimeout: 24 * 60 * 60 * 1000,
      autoLockOnHidden: true,
      autoLockGracePeriod: 30000,
    })
  ),
}));

import { VaultProvider, useVault } from './VaultContext';
import * as crypto from '../lib/crypto';
import { discardVaultKey, getSettings, hasExistingVault } from '../lib/db';

const wrapper = ({ children }: { children: ReactNode }) => <VaultProvider>{children}</VaultProvider>;
const emit = (e: 'rotated' | 'wiped' | 'settings') =>
  act(() => {
    [...listeners].forEach((l) => l(e));
  });

describe('VaultProvider vault events', () => {
  const originalLocation = window.location;
  const reload = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    listeners.clear();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, reload },
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
  });

  async function unlockedHook() {
    const hook = renderHook(() => useVault(), { wrapper });
    await waitFor(() => {
      expect(hook.result.current.isLoading).toBe(false);
      expect(hook.result.current.isVaultUnlocked).toBe(true);
    });
    vi.mocked(crypto.lock).mockClear();
    return hook;
  }

  it("locks on 'rotated' without reloading", async () => {
    const { result, unmount } = await unlockedHook();
    emit('rotated');
    expect(crypto.lock).toHaveBeenCalled();
    expect(result.current.isVaultUnlocked).toBe(false);
    expect(reload).not.toHaveBeenCalled();
    unmount();
  });

  it("locks and reloads on 'wiped'", async () => {
    const { result, unmount } = await unlockedHook();
    emit('wiped');
    expect(crypto.lock).toHaveBeenCalled();
    expect(result.current.isVaultUnlocked).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('locks immediately on pagehide when background locking is enabled', async () => {
    const { result } = await unlockedHook();
    act(() => { window.dispatchEvent(new Event('pagehide')); });
    expect(crypto.lock).toHaveBeenCalledOnce();
    expect(result.current.isVaultUnlocked).toBe(false);
  });

  it('applies a change to background locking without ending the session', async () => {
    const { result, unmount } = await unlockedHook();
    const settings = await getSettings();
    vi.mocked(getSettings).mockResolvedValueOnce({ ...settings, autoLockOnHidden: false });
    await act(async () => {
      listeners.forEach(listener => listener('settings'));
    });
    act(() => { window.dispatchEvent(new Event('pagehide')); });
    expect(crypto.lock).not.toHaveBeenCalled();
    expect(result.current.isVaultUnlocked).toBe(true);
    expect(reload).not.toHaveBeenCalled();
    unmount();
  });
});

describe('creating a vault', () => {
  async function lockedHook() {
    vi.clearAllMocks();
    vi.mocked(crypto.isUnlocked).mockReturnValueOnce(false);
    vi.mocked(hasExistingVault).mockResolvedValueOnce(false);
    const hook = renderHook(() => useVault(), { wrapper });
    await waitFor(() => expect(hook.result.current.isLoading).toBe(false));
    return hook;
  }

  it('fills the vault before opening it', async () => {
    const { result } = await lockedHook();
    vi.mocked(hasExistingVault).mockResolvedValueOnce(false);
    const fill = vi.fn(async () => { expect(result.current.isVaultUnlocked).toBe(false); });
    await act(() => result.current.createNewVault('pw', fill));
    expect(fill).toHaveBeenCalledOnce();
    expect(result.current.isVaultUnlocked).toBe(true);
  });

  it('leaves no vault behind when filling it fails', async () => {
    const { result } = await lockedHook();
    vi.mocked(hasExistingVault).mockResolvedValueOnce(false);
    await act(() => expect(
      result.current.createNewVault('pw', () => Promise.reject(new Error('disk full')))
    ).rejects.toThrow('disk full'));
    expect(crypto.lock).toHaveBeenCalled();
    expect(discardVaultKey).toHaveBeenCalledOnce();
    expect(result.current).toMatchObject({ hasVault: false, isVaultUnlocked: false });
  });

  it('never replaces a vault another tab has created meanwhile', async () => {
    const { result } = await lockedHook();
    await act(() => expect(result.current.createNewVault('pw')).rejects.toThrow(/already has a vault/));
    expect(crypto.createVault).not.toHaveBeenCalled();
  });
});
