import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createServices } from './createServices';

const PASSWORD = 'correct horse battery staple';
const { vault, settings, stayUnlocked } = createServices();

function runAs(kind: 'app' | 'tab') {
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: kind === 'app' } as MediaQueryList);
}
/** What closing and reopening does: the key in memory is lost. */
const reopen = () => {
  vault.lock();
  return stayUnlocked.resume();
};

beforeEach(async () => {
  runAs('app');
  await vault.init();
  await vault.erase();
  await vault.create(PASSWORD);
  await stayUnlocked.keep();
});
afterEach(() => vi.restoreAllMocks());

it('reopens a new vault in the installed app until the user locks', async () => {
  expect(await reopen()).toBe(true);
  await stayUnlocked.forget();
  expect(await reopen()).toBe(false);
});

it('never opens or keeps a key in a browser tab', async () => {
  runAs('tab');
  expect(await reopen()).toBe(false);

  runAs('app');
  await stayUnlocked.forget();
  await vault.unlock(PASSWORD);
  runAs('tab');
  await stayUnlocked.keep();
  runAs('app');
  expect(await reopen()).toBe(false);
});

it('stays off for settings saved before it existed, and asks for the password to turn on', async () => {
  await stayUnlocked.forget();
  await settings.update({ stayUnlocked: undefined });
  await stayUnlocked.keep();
  expect(await reopen()).toBe(false);

  await vault.unlock(PASSWORD);
  expect(await stayUnlocked.enable('wrong')).toBe(false);
  expect(await stayUnlocked.isActive()).toBe(false);
  expect(await stayUnlocked.enable(PASSWORD)).toBe(true);
  expect(await reopen()).toBe(true);

  await stayUnlocked.disable();
  expect(vault.isUnlocked()).toBe(true);
  expect(await reopen()).toBe(false);
});

it('survives a password change in the app', async () => {
  expect(await vault.changePassword(PASSWORD, 'another long password 42')).toBe(true);
  expect(await reopen()).toBe(true);
});
