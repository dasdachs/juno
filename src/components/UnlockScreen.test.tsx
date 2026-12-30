import { fireEvent, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { UnlockScreen } from './UnlockScreen';
import { fakeServices, flush, renderWithServices } from '../test/fakeServices';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

// On iOS the Home Screen app starts empty: a vault made in the browser stays there.
it.each([
  ['a new iPhone tab', false, false, /Add Juno to your Home Screen first/],
  ['an iPhone tab with a vault', true, false, /This vault stays in this browser/],
  ['an empty Home Screen app', false, true, /Used Juno in your browser before/],
])('explains where the vault lives in %s', async (_case, hasVault, isInstalled, message) => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)');
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: isInstalled } as MediaQueryList);
  const { services } = fakeServices({ vault: { exists: async () => hasVault, isUnlocked: () => false } });
  await renderWithServices(<UnlockScreen />, services);
  expect(screen.getByText(message)).toBeInTheDocument();
});

it('stops trying passwords for a while after three failures', async () => {
  vi.useFakeTimers();
  const unlock = vi.fn().mockResolvedValue(false);
  const { services } = fakeServices({ vault: { unlock, isUnlocked: () => false } });
  await renderWithServices(<UnlockScreen />, services);
  const attempt = async () => {
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'guess' } });
    fireEvent.click(screen.getByRole('button', { name: /Unlock Vault/ }));
    await flush();
  };

  for (let i = 0; i < 4; i++) await attempt();
  expect(unlock).toHaveBeenCalledTimes(3);
  expect(screen.getByText(/Too many attempts/)).toBeInTheDocument();

  await flush(5000);
  await attempt();
  expect(unlock).toHaveBeenCalledTimes(4);
});
