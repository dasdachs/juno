import sodium from 'libsodium-wrappers-sumo';
import { beforeAll, describe, expect, it } from 'vitest';
import { createServices } from '../services/createServices';
import type { HealthRecord } from '../lib/types';
import {
  clearAllData, db, decryptCycleData, decryptRecord, decryptUserProfile, encryptRecord,
} from '.';
import { deriveKeyFromPassword } from './primitives';

const PASSWORD = 'correct horse battery staple';
const SECRET = 'ZEBRA-42 private diary entry';
const { vault, records, profile } = createServices();

const b64 = (text: string) => new Uint8Array(Buffer.from(text, 'base64'));
const toB64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64');
const bytes = (text: string) => new Uint8Array(sodium.from_string(text));
const note = (id: string, content = SECRET): HealthRecord => ({
  id, type: 'note', createdAt: 1700000000000, updatedAt: 1700000001234,
  data: { date: 1700000000000, content }, tags: ['secret-tag'],
});

let vaultKey: Uint8Array;

/** A row as format v2 wrote it: crypto_kdf subkey, no padding. */
function legacy(context: string, item: { id: string }) {
  const hash = sodium.crypto_generichash(16, bytes(item.id));
  const key = sodium.crypto_kdf_derive_from_key(32, hash[0] + (hash[1] << 8) + (hash[2] << 16), context, vaultKey);
  const nonce = sodium.randombytes_buf(24);
  const ciphertext = sodium.crypto_secretbox_easy(bytes(JSON.stringify(item)), nonce, key);
  return { id: item.id, nonce: toB64(nonce), ciphertext: toB64(ciphertext), version: 2 };
}

describe('vault', () => {
  beforeAll(async () => {
    await vault.init();
    await clearAllData();
    await vault.create(PASSWORD);
    const store = (await db.keyStore.get('primary'))!;
    const master = await deriveKeyFromPassword(PASSWORD, b64(store.salt));
    vaultKey = sodium.crypto_secretbox_open_easy(b64(store.encryptedVaultKey), b64(store.vaultKeyNonce), master);
  });

  it('opens with the right password only, and locking cuts off all access', async () => {
    await records.add([{ type: 'note', data: { date: 1, content: SECRET }, tags: [] }]);
    const [row] = await db.records.toArray();

    vault.lock();
    expect(vault.isUnlocked()).toBe(false);
    expect(() => decryptRecord(row)).toThrow('Vault is locked');
    expect(() => encryptRecord(note('x'))).toThrow('Vault is locked');
    await expect(records.add([{ type: 'note', data: { date: 1, content: '' }, tags: [] }])).rejects.toThrow('locked');
    expect(await profile.get()).toBeNull();

    expect(await vault.unlock('wrong password')).toBe(false);
    expect(vault.isUnlocked()).toBe(false);
    expect(await vault.unlock(PASSWORD)).toBe(true);
    expect(decryptRecord(row).data).toMatchObject({ content: SECRET });
  });

  it('stores only id, nonce, ciphertext and version, padded to 256-byte blocks', async () => {
    await db.records.clear();
    await records.add([
      { type: 'period', data: { date: 1700000000000, flowIntensity: 'heavy' }, tags: [] },
      { type: 'intimacy', data: { date: 1700000000000, type: 'protected', notes: SECRET.repeat(20) }, tags: [] },
    ]);
    await profile.save({ id: 'primary', name: SECRET, weekStartsOn: 1, createdAt: 1, updatedAt: 2 });
    const rows = [
      ...(await db.records.toArray()),
      ...(await db.cycles.toArray()),
      ...(await db.userProfile.toArray()),
    ];
    expect(rows).toHaveLength(4);
    for (const row of rows) {
      expect(Object.keys(row).sort()).toEqual(['ciphertext', 'id', 'nonce', 'version']);
      expect(row.version).toBe(3);
      expect((b64(row.ciphertext).length - sodium.crypto_secretbox_MACBYTES) % 256).toBe(0);
    }
    expect(JSON.stringify(rows)).not.toMatch(/period|intimacy|startDate|1700000000000|ZEBRA/);
    expect(db.records.schema.indexes).toEqual([]);
    expect(db.cycles.schema.indexes).toEqual([]);
  });

  it('keys each item separately and rejects tampered or relocated ciphertext', () => {
    const a = encryptRecord(note('item-a'));
    const b = encryptRecord(note('item-b'));
    const open = (key: Uint8Array) => () => sodium.crypto_secretbox_open_easy(b64(a.ciphertext), b64(a.nonce), key);
    const keyFor = (id: string) => sodium.crypto_generichash(32, bytes('junoREC\0' + id), vaultKey);
    expect(open(keyFor('item-a'))).not.toThrow();
    expect(open(keyFor('item-b'))).toThrow();
    expect(open(vaultKey)).toThrow();

    const tampered = b64(a.ciphertext);
    tampered[0] ^= 1;
    expect(() => decryptRecord({ ...a, ciphertext: toB64(tampered) })).toThrow();
    expect(() => decryptRecord({ ...b, nonce: a.nonce, ciphertext: a.ciphertext })).toThrow();
    expect(() => decryptRecord({ ...a, id: 'item-b' })).toThrow();
    expect(() => decryptCycleData(a)).toThrow();
  });

  it('reads v2 rows and upgrades them on unlock, scrubbing deleted ones', async () => {
    await Promise.all([db.records.clear(), db.cycles.clear(), db.userProfile.clear()]);
    const live = note('live');
    const deleted = { ...note('deleted', 'DELETED-TEXT'), deletedAt: 1700000009999 };
    const cycle = { id: 'cycle', cycleNumber: 1, startDate: 1700000000000 };
    const user = { id: 'primary', weekStartsOn: 1 as const, createdAt: 1, updatedAt: 2 };
    const garbage = { id: 'garbage', nonce: 'AAAA', ciphertext: 'AAAA', version: 2 };
    await db.records.bulkPut([legacy('junoREC\0', live), legacy('junoREC\0', deleted), garbage]);
    await db.cycles.put(legacy('junoCYC\0', cycle));
    await db.userProfile.put(legacy('junoPRF\0', user));
    expect(decryptRecord((await db.records.get('live'))!)).toEqual(live);

    vault.lock();
    expect(await vault.unlock(PASSWORD)).toBe(true);

    const row = (await db.records.get('live'))!;
    expect(row.version).toBe(3);
    expect(decryptRecord(row)).toEqual(live);
    expect(decryptRecord((await db.records.get('deleted'))!)).toMatchObject({
      type: 'note', data: {}, tags: [], deletedAt: deleted.deletedAt,
    });
    const cycleRow = (await db.cycles.get('cycle'))!;
    const userRow = (await db.userProfile.get('primary'))!;
    expect([cycleRow.version, userRow.version]).toEqual([3, 3]);
    expect(decryptCycleData(cycleRow)).toEqual(cycle);
    expect(decryptUserProfile(userRow)).toEqual(user);
    expect(await db.records.get('garbage')).toEqual(garbage);
  });
});
