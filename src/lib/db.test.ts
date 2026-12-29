import { describe, it, expect, beforeEach, vi } from 'vitest';
import { db, clearAllData, hasExistingVault, getSettings, updateSettings } from './db';
import type { AppSettings } from './types';

vi.mock('./dateFormat', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./dateFormat')>();
  return { ...actual, inferDateFormatStyle: () => 'iso' };
});

describe('db', () => {
  beforeEach(async () => {
    await clearAllData();
  });

  it('should not index plaintext metadata columns', async () => {
    expect(db.records.schema.indexes.map((i) => i.name)).toEqual([]);
    expect(db.cycles.schema.indexes.map((i) => i.name)).toEqual([]);
    await expect(db.records.where('category').equals('note').toArray()).rejects.toThrow();
  });

  it('clearAllData empties all five tables, removes the vault and leaves the db usable', async () => {
    await db.records.put({ id: 'r1', nonce: 'n', ciphertext: 'c', version: 3 });
    await db.cycles.put({ id: 'c1', nonce: 'n', ciphertext: 'c', version: 3 });
    await db.userProfile.put({ id: 'primary', nonce: 'n', ciphertext: 'c', version: 3 });
    await db.keyStore.put({ id: 'primary', salt: 's', encryptedVaultKey: 'k', vaultKeyNonce: 'n' });
    await db.settings.put({
      id: 'primary',
      sessionTimeout: 1,
      periodReminderEnabled: false,
      periodReminderDays: 2,
      autoLockOnHidden: true,
      autoLockGracePeriod: 1,
    });
    expect(await hasExistingVault()).toBe(true);

    await clearAllData();

    expect(await db.records.count()).toBe(0);
    expect(await db.cycles.count()).toBe(0);
    expect(await db.userProfile.count()).toBe(0);
    expect(await db.keyStore.count()).toBe(0);
    expect(await db.settings.count()).toBe(0);
    expect(await hasExistingVault()).toBe(false);

    await db.records.put({ id: 'after', nonce: 'n', ciphertext: 'c', version: 3 });
    expect((await db.records.get('after'))?.id).toBe('after');
  });

  describe('getSettings', () => {
    it('should return default settings when none exist', async () => {
      const settings = await getSettings();

      expect(settings.dateFormat).toBe('iso');
      expect(settings.id).toBe('primary');
      expect(settings.sessionTimeout).toBe(15 * 60 * 1000);
    });

    it('preserves older settings without adding a date format', async () => {
      const customSettings: AppSettings = {
        id: 'primary',
        sessionTimeout: 30 * 60 * 1000,
        periodReminderEnabled: false,
        periodReminderDays: 2,
        autoLockOnHidden: true,
        autoLockGracePeriod: 30000,
      };

      await db.settings.put(customSettings);

      const settings = await getSettings();
      expect(settings).toStrictEqual(customSettings);
    });

    it('should not overwrite dateFormat on existing settings', async () => {
      await db.settings.put({
        id: 'primary',
        sessionTimeout: 15 * 60 * 1000,
        periodReminderEnabled: false,
        periodReminderDays: 3,
        autoLockOnHidden: true,
        autoLockGracePeriod: 30000,
        dateFormat: 'us',
      });

      const settings = await getSettings();
      expect(settings.dateFormat).toBe('us');
    });
  });

  describe('updateSettings', () => {
    it('should preserve other settings when updating', async () => {
      await db.settings.put({
        id: 'primary',
        sessionTimeout: 10 * 60 * 1000,
        deviceId: 'dev-1',
        periodReminderEnabled: true,
        periodReminderDays: 3,
        autoLockOnHidden: true,
        autoLockGracePeriod: 30000,
      });

      await updateSettings({ sessionTimeout: 20 * 60 * 1000 });

      const settings = await db.settings.get('primary');
      expect(settings?.sessionTimeout).toBe(20 * 60 * 1000);
      expect(settings?.deviceId).toBe('dev-1');
    });
  });
});
