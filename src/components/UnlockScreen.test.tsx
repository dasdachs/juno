import { fireEvent, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { UnlockScreen } from './UnlockScreen';
import { fakeServices, flush, renderWithServices } from '../test/fakeServices';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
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

it('asks for the Home Screen app before a vault is started in an iPhone browser tab', async () => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)');
  const open = (exists: boolean) =>
    renderWithServices(<UnlockScreen />, fakeServices({
      vault: { exists: vi.fn().mockResolvedValue(exists), isUnlocked: () => false },
    }).services);
  const title = 'Add Juno to your Home Screen first';

  const firstRun = await open(false);
  expect(screen.getByText(title)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Restore a backup/ }));
  expect(screen.getByText(title)).toBeInTheDocument();
  firstRun.unmount();

  // Installing starts empty, so "first" is wrong advice once there is data here.
  await open(true);
  expect(screen.queryByText(title)).not.toBeInTheDocument();
});
