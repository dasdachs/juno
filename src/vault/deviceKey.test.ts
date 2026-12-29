import { beforeEach, expect, it } from 'vitest';
import { createServices } from '../services/createServices';
import {
  addDeviceKey, db, getDeviceKeyRequest, removeDeviceKey, unlockWithDeviceKey,
} from '.';

const PASSWORD = 'correct horse battery staple';
const { vault, records } = createServices();
const bytes = (fill: number) => new Uint8Array(32).fill(fill);
const passkey = () => ({ credentialId: bytes(1), salt: bytes(2), secret: bytes(3) });
const contents = () => new Promise<unknown[]>((resolve, reject) => records.observe(resolve, reject));

beforeEach(async () => {
  await vault.init();
  await vault.erase();
  await vault.create(PASSWORD);
  await records.add([{ type: 'note', data: { date: 1, content: 'hello' }, tags: [] }]);
});

it('opens the vault with the device secret only, and keeps the password working', async () => {
  await addDeviceKey(passkey());
  vault.lock();
  expect(await getDeviceKeyRequest()).toEqual({ credentialId: bytes(1), salt: bytes(2) });

  expect(await unlockWithDeviceKey(bytes(4))).toBe(false);
  expect(vault.isUnlocked()).toBe(false);
  expect(await unlockWithDeviceKey(bytes(3))).toBe(true);
  expect(await contents()).toHaveLength(1);

  vault.lock();
  expect(await vault.unlock(PASSWORD)).toBe(true);
  expect(JSON.stringify(await db.keyStore.toArray())).not.toContain(Buffer.from(bytes(3)).toString('base64'));
});

it('retires the device key when turned off or when the password changes', async () => {
  await addDeviceKey(passkey());
  await removeDeviceKey();
  expect(await unlockWithDeviceKey(bytes(3))).toBe(false);

  await addDeviceKey(passkey());
  const old = await db.keyStore.get('device');
  expect(await vault.changePassword(PASSWORD, 'another long password 42')).toBe(true);
  expect(await db.keyStore.get('device')).toBeUndefined();

  // Even if a copy of the old row is put back
  await db.keyStore.put(old!);
  vault.lock();
  expect(await getDeviceKeyRequest()).toBeNull();
  expect(await unlockWithDeviceKey(bytes(3))).toBe(false);
});

it('cannot be added while locked', async () => {
  vault.lock();
  await expect(addDeviceKey(passkey())).rejects.toThrow('Vault is locked');
  expect(await getDeviceKeyRequest()).toBeNull();
});
