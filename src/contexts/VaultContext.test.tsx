import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useVault } from './VaultContext';
import { SETTINGS, fakeServices, flush, providers, stubReload } from '../test/fakeServices';

const MINUTE = 60_000;

async function open(overrides: Parameters<typeof fakeServices>[0] = {}) {
  const { services, emit } = fakeServices(overrides);
  const { result } = renderHook(() => useVault(), { wrapper: providers(services) });
  await flush();
  return { vault: services.vault, stayUnlocked: services.stayUnlocked, emit, result };
}

function setHidden(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('VaultProvider locking', () => {
  let location: ReturnType<typeof stubReload>;
  beforeEach(() => {
    vi.useFakeTimers();
    location = stubReload();
  });
  afterEach(() => {
    vi.useRealTimers();
    location.restore();
    setHidden(false);
  });

  it('locks after the idle timeout, which activity restarts', async () => {
    const { vault, result } = await open();
    await flush(4 * MINUTE);
    act(() => void window.dispatchEvent(new Event('keydown')));
    await flush(4 * MINUTE);
    expect(result.current.isVaultUnlocked).toBe(true);
    await flush(MINUTE);
    expect(vault.lock).toHaveBeenCalled();
    expect(result.current.isVaultUnlocked).toBe(false);
  });

  it('locks once hidden for the grace period, but not if it returns in time', async () => {
    const { result } = await open();
    act(() => setHidden(true));
    await flush(29_000);
    act(() => setHidden(false));
    await flush(MINUTE);
    expect(result.current.isVaultUnlocked).toBe(true);

    act(() => setHidden(true));
    await flush(30_000);
    expect(result.current.isVaultUnlocked).toBe(false);
  });

  it('locks on return if the time ran out while timers were suspended', async () => {
    const { vault, result } = await open();
    act(() => setHidden(true));
    vi.setSystemTime(Date.now() + 10 * MINUTE);
    act(() => {
      setHidden(false);
      expect(vault.lock).toHaveBeenCalled();
    });
    expect(result.current.isVaultUnlocked).toBe(false);
  });

  it('stays open while hidden or put away when the setting is off', async () => {
    const get = vi.fn().mockResolvedValue({ ...SETTINGS, autoLockOnHidden: false });
    const { vault, result } = await open({ settings: { get } });
    act(() => setHidden(true));
    await flush(MINUTE);
    act(() => void window.dispatchEvent(new Event('pagehide')));
    expect(vault.lock).not.toHaveBeenCalled();
    expect(result.current.isVaultUnlocked).toBe(true);
  });

  it('never locks by itself while the user stays unlocked, but still when asked', async () => {
    const isActive = vi.fn().mockResolvedValue(true);
    const { vault, stayUnlocked, result } = await open({ stayUnlocked: { isActive } });
    act(() => setHidden(true));
    await flush(24 * 60 * MINUTE);
    act(() => void window.dispatchEvent(new Event('pagehide')));
    expect(vault.lock).not.toHaveBeenCalled();
    expect(stayUnlocked.forget).not.toHaveBeenCalled();

    await act(() => result.current.lock());
    expect(vault.lock).toHaveBeenCalled();
    expect(stayUnlocked.forget).toHaveBeenCalled();
    expect(result.current.isVaultUnlocked).toBe(false);
  });

  it('locks synchronously on pagehide', async () => {
    const { vault } = await open();
    act(() => {
      window.dispatchEvent(new Event('pagehide'));
      expect(vault.lock).toHaveBeenCalled();
    });
  });

  it.each([
    ['locked', 0],
    ['rotated', 0],
    ['wiped', 1],
  ] as const)("locks when another tab reports '%s'", async (event, reloads) => {
    const { vault, emit, result } = await open();
    act(() => emit(event));
    expect(vault.lock).toHaveBeenCalled();
    expect(result.current.isVaultUnlocked).toBe(false);
    expect(location.reload).toHaveBeenCalledTimes(reloads);
  });
});

describe('VaultProvider creating a vault', () => {
  const locked = { isUnlocked: () => false };

  it('never replaces a vault that already exists', async () => {
    const { vault, result } = await open({ vault: locked });
    await act(() =>
      expect(result.current.createNewVault('pw')).rejects.toThrow(/already has a vault/)
    );
    expect(vault.create).not.toHaveBeenCalled();
  });

  it('discards the key and stays shut when filling the vault fails', async () => {
    const exists = vi.fn().mockResolvedValue(false);
    const { vault, result } = await open({ vault: { ...locked, exists } });
    const fill = () => Promise.reject(new Error('disk full'));
    await act(() => expect(result.current.createNewVault('pw', fill)).rejects.toThrow('disk full'));
    expect(vault.create).toHaveBeenCalled();
    expect(vault.lock).toHaveBeenCalled();
    expect(vault.discard).toHaveBeenCalled();
    expect(result.current).toMatchObject({ hasVault: false, isVaultUnlocked: false });
  });
});
