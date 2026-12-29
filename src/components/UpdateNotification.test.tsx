import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { UpdateNotification } from './UpdateNotification';

const activate = vi.fn();
let announceUpdate: () => void;

// The virtual module only exists in a built app
vi.mock('virtual:pwa-register/react', async () => {
  const { useState } = await import('react');
  return {
    useRegisterSW: () => {
      const needRefresh = useState(false);
      announceUpdate = () => needRefresh[1](true);
      return { needRefresh, updateServiceWorker: activate };
    },
  };
});

beforeEach(() => {
  activate.mockReset();
  render(<UpdateNotification />);
  act(() => announceUpdate());
});

it('activates a waiting version only when the user accepts', () => {
  expect(activate).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Update' }));
  expect(activate).toHaveBeenCalledOnce();
});

it('can be put off with Later', () => {
  fireEvent.click(screen.getByRole('button', { name: 'Later' }));
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  expect(activate).not.toHaveBeenCalled();
});
