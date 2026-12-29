import { fireEvent, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { UnlockScreen } from './UnlockScreen';
import { fakeServices, flush, renderWithServices } from '../test/fakeServices';

afterEach(() => vi.useRealTimers());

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
