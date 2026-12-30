/* eslint-disable react-refresh/only-export-components -- test helper, never hot reloaded */
import type { ReactElement, ReactNode } from 'react';
import { act, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { DateFormatProvider } from '../contexts/DateFormatContext';
import { ToastProvider } from '../contexts/ToastContext';
import { VaultProvider } from '../contexts/VaultContext';
import { ServicesProvider } from '../services/ServicesContext';
import type { Services, VaultService } from '../services/types';
import type { AppSettings } from '../lib/types';
import type { VaultEvent } from '../vault';

export const SETTINGS = {
  id: 'primary',
  sessionTimeout: 5 * 60_000,
  autoLockOnHidden: true,
  autoLockGracePeriod: 30_000,
} as AppSettings;

type Overrides = { [K in keyof Services]?: Partial<Services[K]> };

/** An unlocked vault with nothing in it. Override only what a test is about. */
export function fakeServices(overrides: Overrides = {}) {
  const listeners = new Set<(event: VaultEvent) => void>();
  const onEvent: VaultService['onEvent'] = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  const done = () => vi.fn().mockResolvedValue(undefined);
  const observe = () => vi.fn(() => () => {});
  const defaults = {
    vault: {
      init: done(), exists: vi.fn().mockResolvedValue(true), isUnlocked: vi.fn(() => true),
      create: done(), discard: done(), unlock: vi.fn().mockResolvedValue(true), lock: vi.fn(),
      changePassword: vi.fn().mockResolvedValue(true), erase: done(), onEvent,
    },
    biometrics: {
      isAvailable: vi.fn().mockResolvedValue(false), isEnabled: vi.fn().mockResolvedValue(false),
      checkPassword: vi.fn().mockResolvedValue(true), enable: vi.fn().mockResolvedValue(true),
      disable: done(), unlock: vi.fn().mockResolvedValue(true),
    },
    stayUnlocked: {
      isAvailable: vi.fn(() => false), isActive: vi.fn().mockResolvedValue(false),
      enable: vi.fn().mockResolvedValue(true), disable: done(), keep: done(),
      resume: vi.fn().mockResolvedValue(false), forget: done(),
    },
    install: { observe: observe(), install: done(), dismiss: vi.fn() },
    settings: { get: vi.fn().mockResolvedValue(SETTINGS), update: done() },
    records: { observe: observe(), add: done(), update: done(), remove: done() },
    cycles: { observe: observe(), moveStart: done(), removeStart: done() },
    profile: { get: vi.fn().mockResolvedValue(null), save: done() },
    backup: { create: done(), readManifest: vi.fn(), open: done(), restore: done() },
    transfer: { prepare: done(), open: done() },
    sync: { push: done(), checkFile: done() },
  };
  const services = Object.fromEntries(
    Object.entries(defaults).map(([name, service]) => [
      name,
      { ...service, ...overrides[name as keyof Services] },
    ])
  ) as unknown as Services;
  const emit = (event: VaultEvent) => listeners.forEach((listener) => listener(event));
  return { services, emit };
}

export function providers(services: Services) {
  return ({ children }: { children: ReactNode }) => (
    <ServicesProvider value={services}>
      <MemoryRouter>
        <VaultProvider
          vault={services.vault}
          settings={services.settings}
          stayUnlocked={services.stayUnlocked}
        >
          <ToastProvider>
            <DateFormatProvider settings={services.settings}>{children}</DateFormatProvider>
          </ToastProvider>
        </VaultProvider>
      </MemoryRouter>
    </ServicesProvider>
  );
}

/** Lets resolved promises (and any timers due now) run. Works with fake timers. */
export const flush = (ms = 0) =>
  act(async () => {
    if (vi.isFakeTimers()) await vi.advanceTimersByTimeAsync(ms);
    else await new Promise((resolve) => setTimeout(resolve, ms));
  });

export async function renderWithServices(ui: ReactElement, services = fakeServices().services) {
  const view = render(ui, { wrapper: providers(services) });
  await flush();
  return view;
}

/** Replaces `window.location.reload`; call the returned `restore` afterwards. */
export function stubReload() {
  const original = window.location;
  const reload = vi.fn();
  Object.defineProperty(window, 'location', { configurable: true, value: { ...original, reload } });
  const restore = () =>
    Object.defineProperty(window, 'location', { configurable: true, value: original });
  return { reload, restore };
}
