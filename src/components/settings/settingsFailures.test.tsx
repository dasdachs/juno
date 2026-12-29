import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChangePasswordForm } from './ChangePasswordForm';
import { DeleteAllData } from './DeleteAllData';
import { ExportDataModal } from './ExportDataModal';
import { fakeServices, flush, renderWithServices, stubReload } from '../../test/fakeServices';

const STRONG = 'violet harbor tractor mellow quartz';
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = async (name: string | RegExp) => {
  fireEvent.click(screen.getByRole('button', { name }));
  await flush();
};

afterEach(() => vi.unstubAllGlobals());

async function changePassword(next: string, confirm: string, changes = vi.fn()) {
  const { services } = fakeServices({ vault: { changePassword: changes } });
  await renderWithServices(<ChangePasswordForm />, services);
  await click(/Change Password/);
  type('Current password', 'old password');
  type('New password (min 12 characters)', next);
  type('Confirm new password', confirm);
  await click('Save');
  return changes;
}

describe('changing the password', () => {
  it.each([
    ['weak', 'passwordpassword', 'passwordpassword', /too easy to guess/],
    ['mismatched', STRONG, `${STRONG} x`, /do not match/],
  ])('never sends a %s password to the vault', async (_, next, confirm, message) => {
    const changes = await changePassword(next, confirm);
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(changes).not.toHaveBeenCalled();
  });

  it('reports a wrong current password', async () => {
    await changePassword(STRONG, STRONG, vi.fn().mockResolvedValue(false));
    expect(screen.getByText('Current password is incorrect')).toBeInTheDocument();
  });
});

it('tells the user when an export left damaged entries out', async () => {
  const alert = vi.fn();
  vi.stubGlobal('alert', alert);
  // jsdom has no object URLs, and would try to follow the download link
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => '', revokeObjectURL: () => {} }));
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  const create = vi.fn().mockResolvedValue({ file: new Blob(), unreadable: 2 });
  const { services } = fakeServices({ backup: { create } });
  await renderWithServices(<ExportDataModal isOpen onClose={() => {}} />, services);

  type('Backup Password', STRONG);
  type('Confirm Password', STRONG);
  await click(/Export$/);
  expect(alert).toHaveBeenCalledWith(expect.stringContaining('2 damaged entries'));
});

it('reports a failed delete-all and does not reload', async () => {
  const location = stubReload();
  const erase = vi.fn().mockRejectedValue(new Error('blocked'));
  await renderWithServices(<DeleteAllData />, fakeServices({ vault: { erase } }).services);

  await click(/Delete All Data/);
  type('Type DELETE to confirm', 'DELETE');
  await click('Delete');
  expect(screen.getByText(/could not be deleted/)).toBeInTheDocument();
  expect(location.reload).not.toHaveBeenCalled();
  location.restore();
});
