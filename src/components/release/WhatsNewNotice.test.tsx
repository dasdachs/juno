import { fireEvent, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { fakeServices, renderWithServices, SETTINGS } from '../../test/fakeServices';
import { WhatsNewNotice } from './WhatsNewNotice';

const release = { label: 'Version 1.1.0', notes: ['Add feedback links'] };

async function open(seenRelease?: string) {
  const update = vi.fn().mockResolvedValue(undefined);
  const get = vi.fn().mockResolvedValue({ ...SETTINGS, dateFormat: 'us', seenRelease });
  await renderWithServices(<WhatsNewNotice release={release} />, fakeServices({ settings: { get, update } }).services);
  return update;
}

it('shows the notes after an update until they are closed', async () => {
  const update = await open('Version 1.0.0');
  expect(screen.getByText("What's new in 1.1.0")).toBeInTheDocument();
  expect(screen.getByText('Add feedback links')).toBeInTheDocument();
  expect(update).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: "Close what's new" }));
  expect(screen.queryByText('Add feedback links')).not.toBeInTheDocument();
  expect(update).toHaveBeenCalledWith({ seenRelease: 'Version 1.1.0' });
});

it('stays quiet on a first visit and once read', async () => {
  expect(await open()).toHaveBeenCalledWith({ seenRelease: 'Version 1.1.0' });
  await open('Version 1.1.0');
  expect(screen.queryByText('Add feedback links')).not.toBeInTheDocument();
});
