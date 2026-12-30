import { beforeEach, describe, expect, it } from 'vitest';
import { changePassword, clearAllData, createVault, db, forgetOpenKey, isUnlocked, keepOpenKey, lock, openWithKeptKey } from './index';

const PASSWORD = 'correct horse battery';
const kept = async () => (await db.keyStore.get('open')) as unknown as Record<string, unknown> | undefined;

/** What closing and reopening the app does to the key in memory. */
const reopen = () => {
  lock();
  return openWithKeptKey();
};

describe('the key kept on the device', () => {
  beforeEach(async () => {
    lock();
    await clearAllData();
    await createVault(PASSWORD);
    await keepOpenKey();
  });

  it('opens the vault without a password, and cannot itself be read out', async () => {
    expect(await reopen()).toBe(true);
    expect(isUnlocked()).toBe(true);
    expect((await kept())?.wrappingKey).toMatchObject({ extractable: false });
  });

  it('is gone once forgotten or erased', async () => {
    await forgetOpenKey();
    expect(await reopen()).toBe(false);
    await clearAllData();
    expect(await reopen()).toBe(false);
  });

  it('is refused when damaged or when it belongs to another vault key', async () => {
    const row = await kept();
    const put = (changes: object) => db.keyStore.put({ ...row, ...changes } as never);
    await put({ wrappedKey: new Uint8Array(48) });
    expect(await reopen()).toBe(false);
    await put({ issuedFor: 'an older key' });
    expect(await reopen()).toBe(false);
    expect(isUnlocked()).toBe(false);
  });

  it('is replaced by a password change only if asked', async () => {
    const before = await kept();
    expect(await changePassword(PASSWORD, 'second password', { keepOpen: true })).toBe(true);
    expect((await kept())?.issuedFor).not.toBe(before?.issuedFor);
    expect(await reopen()).toBe(true);

    expect(await changePassword('second password', PASSWORD)).toBe(true);
    expect(await kept()).toBeUndefined();
  });

  it('is not written if the vault is locked meanwhile', async () => {
    await forgetOpenKey();
    const keeping = keepOpenKey();
    lock();
    await expect(keeping).rejects.toThrow('locked');
    expect(await kept()).toBeUndefined();
  });
});
