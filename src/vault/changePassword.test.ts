import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createServices } from '../services/createServices';
import { db, decryptRecord } from '.';

const OLD = 'first vault password 111';
const NEW = 'second vault password 222';
const { vault, records, cycles, profile } = createServices();

// Stands in for another tab of the app
const otherTab = new BroadcastChannel('juno-vault');
const heard: unknown[] = [];
otherTab.onmessage = (message) => heard.push(message.data);
const delivery = () => new Promise((resolve) => setTimeout(resolve, 50));

const broken = { id: 'broken', nonce: 'AAAA', ciphertext: 'AAAA', version: 3 };
const stored = async () => ({
  keys: await db.keyStore.toArray(),
  records: await db.records.toArray(),
  cycles: await db.cycles.toArray(),
  profile: await db.userProfile.toArray(),
});

describe('password change and erasure', () => {
  beforeAll(async () => {
    await vault.init();
    await vault.erase();
    await vault.create(OLD);
    await profile.save({ id: 'primary', weekStartsOn: 1, createdAt: 1, updatedAt: 2 }, new Date(2026, 0, 1).getTime());
    await records.add([{ type: 'note', data: { date: 1, content: 'rotate me' }, tags: [] }]);
    await db.records.put(broken);
    await delivery();
    heard.length = 0;
  });
  afterAll(() => otherTab.close());

  it('changes nothing for a wrong password or a failed re-encryption', async () => {
    const before = await stored();
    expect(await vault.changePassword('not the password', NEW)).toBe(false);

    const fail = () => { throw new Error('disk full'); };
    db.userProfile.hook('updating', fail);
    try {
      await expect(vault.changePassword(OLD, NEW)).rejects.toThrow(/disk full/);
    } finally {
      db.userProfile.hook('updating').unsubscribe(fail);
    }

    expect(await stored()).toEqual(before);
    await delivery();
    expect(heard).toEqual([]);
    vault.lock();
    expect(await vault.unlock(OLD)).toBe(true);
  });

  it('rotates the key, re-encrypts every row, announces it and retires the old password', async () => {
    const before = await stored();
    expect(await vault.changePassword(OLD, NEW)).toBe(true);
    const after = await stored();

    expect(after.keys[0].encryptedVaultKey).not.toBe(before.keys[0].encryptedVaultKey);
    expect(after.cycles[0].ciphertext).not.toBe(before.cycles[0].ciphertext);
    expect(after.profile[0].ciphertext).not.toBe(before.profile[0].ciphertext);
    const readable = after.records.filter((row) => row.id !== broken.id);
    expect(before.records.map((row) => row.ciphertext)).not.toContain(readable[0].ciphertext);
    expect(await db.records.get(broken.id)).toEqual(broken);
    await delivery();
    expect(heard).toEqual(['rotated']);

    expect(decryptRecord(readable[0]).data).toMatchObject({ content: 'rotate me' });
    vault.lock();
    expect(await vault.unlock(OLD)).toBe(false);
    expect(await vault.unlock(NEW)).toBe(true);
    expect((await profile.get())?.weekStartsOn).toBe(1);
    // Rows from before the rotation no longer open: the vault key is a new one
    expect(() => decryptRecord(before.records.find((row) => row.id === readable[0].id)!)).toThrow();
    expect(await new Promise((resolve, reject) => cycles.observe(resolve, reject))).toHaveLength(1);
  });

  it('stays locked if the vault was locked meanwhile', async () => {
    vault.lock();
    expect(await vault.changePassword(NEW, OLD)).toBe(true);
    expect(vault.isUnlocked()).toBe(false);
  });

  it("passes on other tabs' events, and announces 'wiped' and removes the key on erase", async () => {
    const listener = vi.fn();
    const off = vault.onEvent(listener);
    otherTab.postMessage('rotated');
    await vi.waitFor(() => expect(listener).toHaveBeenCalledWith('rotated'));
    off();

    heard.length = 0;
    await vault.erase();
    await delivery();
    expect(heard).toEqual(['wiped']);
    expect(await db.keyStore.count()).toBe(0);
    expect(await db.records.count()).toBe(0);
    expect(await vault.exists()).toBe(false);
  });
});
