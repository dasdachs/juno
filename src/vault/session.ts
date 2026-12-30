// The unlocked vault: holds the vault key in memory, and creates, unlocks,
// rotates and upgrades what is stored under it.

import sodium from 'libsodium-wrappers-sumo';
import type {
  DeviceKeyStore,
  HealthRecord,
  EncryptedRecord,
  KeyStore,
  OpenKeyStore,
  CycleData,
  EncryptedCycleData,
  UserProfile,
  EncryptedUserProfile,
} from '../lib/types';
import { db } from './db';
import { announce } from './events';
import { OPEN_KEY_ID, unwrapOpenKey, wrapOpenKey } from './openKey';
import {
  arrayToBase64,
  base64ToArray,
  CURRENT_FORMAT_VERSION,
  CYCLE_CONTEXT,
  decryptItem,
  DEVICE_KEY_CONTEXT,
  deriveKeyFromPassword,
  encryptItem,
  initCrypto,
  PROFILE_CONTEXT,
  RECORD_CONTEXT,
  type EncryptedEnvelope,
  utf8,
} from './primitives';
import { scrubCycleIfDeleted, scrubIfDeleted } from './tombstones';

let vaultKey: Uint8Array | null = null;
// The wrapped vault key as stored when this tab obtained its key. If the
// stored value has since changed (password changed in another tab), the key
// held here is stale.
let unlockedKeyTag: string | null = null;

/**
 * False if the vault key in the database is no longer the one this tab
 * unlocked with. A stale tab is locked on the spot.
 */
export async function isVaultKeyCurrent(): Promise<boolean> {
  if (!vaultKey) return false;
  const keyStore = await db.keyStore.get('primary');
  if (keyStore?.encryptedVaultKey === unlockedKeyTag) return true;
  lock();
  return false;
}

export function isUnlocked(): boolean {
  return vaultKey !== null;
}

export function lock(): void {
  if (vaultKey) {
    sodium.memzero(vaultKey);
  }
  vaultKey = null;
}

// ============================================
// VAULT MANAGEMENT
// ============================================

export async function createVault(password: string): Promise<void> {
  await initCrypto();

  // Generate salt for password derivation
  const salt = sodium.randombytes_buf(sodium.crypto_pwhash_SALTBYTES);

  // Derive master key from password
  const masterKey = await deriveKeyFromPassword(password, salt);

  // Generate random vault key
  const newVaultKey = sodium.randombytes_buf(sodium.crypto_secretbox_KEYBYTES);

  // Encrypt vault key with master key
  const vaultKeyNonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
  const encryptedVaultKey = sodium.crypto_secretbox_easy(newVaultKey, vaultKeyNonce, masterKey);

  // Store encrypted vault key
  const keyStore: KeyStore = {
    id: 'primary',
    salt: arrayToBase64(salt),
    encryptedVaultKey: arrayToBase64(encryptedVaultKey),
    vaultKeyNonce: arrayToBase64(vaultKeyNonce),
  };

  await db.keyStore.put(keyStore);

  // Keep vault key in memory
  lock();
  vaultKey = newVaultKey;
  unlockedKeyTag = keyStore.encryptedVaultKey;

  // Clear master key from memory
  sodium.memzero(masterKey);
}

// Minimum time for unlock operation to prevent timing attacks (in ms)
const MIN_UNLOCK_TIME = 100;

export async function unlock(password: string): Promise<boolean> {
  await initCrypto();

  const startTime = Date.now();
  let result = false;

  const keyStore = await db.keyStore.get('primary');
  if (!keyStore) {
    throw new Error('No vault found. Please create one first.');
  }

  const salt = base64ToArray(keyStore.salt);
  const encryptedVaultKey = base64ToArray(keyStore.encryptedVaultKey);
  const vaultKeyNonce = base64ToArray(keyStore.vaultKeyNonce);

  // Derive master key from password
  const masterKey = await deriveKeyFromPassword(password, salt);

  try {
    // Decrypt vault key
    const decryptedVaultKey = sodium.crypto_secretbox_open_easy(
      encryptedVaultKey,
      vaultKeyNonce,
      masterKey
    );

    lock();
    vaultKey = decryptedVaultKey;
    unlockedKeyTag = keyStore.encryptedVaultKey;
    sodium.memzero(masterKey);
    result = true;
  } catch {
    sodium.memzero(masterKey);
    result = false;
  }

  if (result) {
    await upgradeLegacyCiphertexts();
  }

  // Constant-time delay to prevent timing attacks
  const elapsed = Date.now() - startTime;
  const delay = Math.max(0, MIN_UNLOCK_TIME - elapsed);
  if (delay > 0) {
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  return result;
}

/** Whether `password` opens this device's vault. Changes nothing. */
export async function verifyPassword(password: string): Promise<boolean> {
  await initCrypto();
  const keyStore = await db.keyStore.get('primary');
  if (!keyStore) return false;

  const masterKey = await deriveKeyFromPassword(password, base64ToArray(keyStore.salt));
  try {
    sodium.memzero(
      sodium.crypto_secretbox_open_easy(
        base64ToArray(keyStore.encryptedVaultKey),
        base64ToArray(keyStore.vaultKeyNonce),
        masterKey
      )
    );
    return true;
  } catch {
    return false;
  } finally {
    sodium.memzero(masterKey);
  }
}

// ============================================
// DEVICE KEY (biometric unlock)
// ============================================
//
// A passkey on this device can derive a secret after checking the user's
// fingerprint, face or screen lock. The vault key is wrapped under it, next
// to the password-wrapped copy, which stays the way in when this one fails.

const DEVICE_KEY_ID = 'device';

function deviceWrappingKey(secret: Uint8Array): Uint8Array {
  return sodium.crypto_generichash(
    sodium.crypto_secretbox_KEYBYTES,
    utf8(DEVICE_KEY_CONTEXT),
    new Uint8Array(secret)
  );
}

/** Let `secret` open the vault too. The vault must be unlocked. */
export async function addDeviceKey(
  { credentialId, salt, secret }: { credentialId: Uint8Array; salt: Uint8Array; secret: Uint8Array }
): Promise<void> {
  const wrappingKey = deviceWrappingKey(secret);
  try {
    await db.transaction('rw', db.keyStore, async () => {
      if (!(await isVaultKeyCurrent()) || !vaultKey || !unlockedKeyTag) throw new Error('Vault is locked');
      const nonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
      const row: DeviceKeyStore = {
        id: DEVICE_KEY_ID,
        credentialId: arrayToBase64(new Uint8Array(credentialId)),
        salt: arrayToBase64(new Uint8Array(salt)),
        encryptedVaultKey: arrayToBase64(sodium.crypto_secretbox_easy(vaultKey, nonce, wrappingKey)),
        vaultKeyNonce: arrayToBase64(nonce),
        issuedFor: unlockedKeyTag,
      };
      await db.keyStore.put(row);
    });
  } finally {
    sodium.memzero(wrappingKey);
  }
}

async function readDeviceKey(): Promise<DeviceKeyStore | null> {
  const row = (await db.keyStore.get(DEVICE_KEY_ID)) as DeviceKeyStore | undefined;
  const primary = await db.keyStore.get('primary');
  return row && primary && row.issuedFor === primary.encryptedVaultKey ? row : null;
}

/** What the passkey must be asked, or null if this device has no usable key. */
export async function getDeviceKeyRequest(): Promise<{ credentialId: Uint8Array; salt: Uint8Array } | null> {
  await initCrypto();
  const row = await readDeviceKey();
  return row && { credentialId: base64ToArray(row.credentialId), salt: base64ToArray(row.salt) };
}

export async function removeDeviceKey(): Promise<void> {
  await db.keyStore.delete(DEVICE_KEY_ID);
}

export async function unlockWithDeviceKey(secret: Uint8Array): Promise<boolean> {
  await initCrypto();
  const row = await readDeviceKey();
  if (!row) return false;

  const wrappingKey = deviceWrappingKey(secret);
  try {
    const key = sodium.crypto_secretbox_open_easy(
      base64ToArray(row.encryptedVaultKey),
      base64ToArray(row.vaultKeyNonce),
      wrappingKey
    );
    lock();
    vaultKey = key;
    unlockedKeyTag = row.issuedFor;
  } catch {
    return false;
  } finally {
    sodium.memzero(wrappingKey);
  }
  await upgradeLegacyCiphertexts();
  return true;
}

// ============================================
// OPEN KEY (staying unlocked)
// ============================================
//
// While the user chooses to stay unlocked, a usable copy of the vault key
// stays on the device. Whoever can read this browser's storage can use it.

/** Let the vault open without a password from now on. It must be unlocked. */
export async function keepOpenKey(): Promise<void> {
  if (!vaultKey || !unlockedKeyTag) throw new Error('Vault is locked');
  const issuedFor = unlockedKeyTag;
  const existing = (await db.keyStore.get(OPEN_KEY_ID)) as unknown as OpenKeyStore | undefined;
  if (existing?.issuedFor === issuedFor) return;
  if (!vaultKey) throw new Error('Vault is locked');

  const row = await wrapOpenKey(vaultKey, issuedFor);
  await db.transaction('rw', db.keyStore, async () => {
    // Locked, or rotated, while the key was being wrapped
    if (!(await isVaultKeyCurrent()) || unlockedKeyTag !== issuedFor) throw new Error('Vault is locked');
    await db.keyStore.put(row as unknown as KeyStore);
  });
}

/** The kept key only; an open vault stays open. */
export async function forgetOpenKey(): Promise<void> {
  await db.keyStore.delete(OPEN_KEY_ID);
}

/** False if there is no kept key, or it is stale or damaged. */
export async function openWithKeptKey(): Promise<boolean> {
  await initCrypto();
  const row = (await db.keyStore.get(OPEN_KEY_ID)) as unknown as OpenKeyStore | undefined;
  const primary = await db.keyStore.get('primary');
  if (!row || !primary || row.issuedFor !== primary.encryptedVaultKey) return false;
  try {
    const key = await unwrapOpenKey(row);
    lock();
    vaultKey = key;
    unlockedKeyTag = row.issuedFor;
  } catch {
    return false;
  }
  await upgradeLegacyCiphertexts();
  return true;
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
  { keepOpen = false }: { keepOpen?: boolean } = {}
): Promise<boolean> {
  await initCrypto();

  // First verify current password and get vault key
  const keyStore = await db.keyStore.get('primary');
  if (!keyStore) {
    throw new Error('No vault found.');
  }

  const oldSalt = base64ToArray(keyStore.salt);
  const encryptedVaultKey = base64ToArray(keyStore.encryptedVaultKey);
  const oldVaultKeyNonce = base64ToArray(keyStore.vaultKeyNonce);

  const oldMasterKey = await deriveKeyFromPassword(currentPassword, oldSalt);

  let currentVaultKey: Uint8Array;
  try {
    currentVaultKey = sodium.crypto_secretbox_open_easy(
      encryptedVaultKey,
      oldVaultKeyNonce,
      oldMasterKey
    );
  } catch {
    sodium.memzero(oldMasterKey);
    return false;
  }

  sodium.memzero(oldMasterKey);

  // Rotate the vault key: a new random key, wrapped under the new password,
  // with every row re-encrypted under it. Without this, an old copy of the
  // key store plus the old password would still open all current data.
  const newVaultKey = sodium.randombytes_buf(sodium.crypto_secretbox_KEYBYTES);
  let keepNewKey = false;

  try {
    const newSalt = sodium.randombytes_buf(sodium.crypto_pwhash_SALTBYTES);
    const newMasterKey = await deriveKeyFromPassword(newPassword, newSalt);
    let newKeyStore: KeyStore;
    try {
      const newVaultKeyNonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
      newKeyStore = {
        id: 'primary',
        salt: arrayToBase64(newSalt),
        encryptedVaultKey: arrayToBase64(
          sodium.crypto_secretbox_easy(newVaultKey, newVaultKeyNonce, newMasterKey)
        ),
        vaultKeyNonce: arrayToBase64(newVaultKeyNonce),
      };
    } finally {
      sodium.memzero(newMasterKey);
    }

    // Before the transaction, which would not survive waiting for WebCrypto
    const openKey = keepOpen
      ? await wrapOpenKey(newVaultKey, newKeyStore.encryptedVaultKey).catch(() => null)
      : null;

    const tables = [
      { table: db.records, context: RECORD_CONTEXT },
      { table: db.cycles, context: CYCLE_CONTEXT },
      { table: db.userProfile, context: PROFILE_CONTEXT },
    ] as const;

    // One transaction: the new key store and the re-encrypted rows land
    // together or not at all.
    await db.transaction('rw', db.records, db.cycles, db.userProfile, db.keyStore, async () => {
      for (const { table, context } of tables) {
        const rows = (await table.toArray()) as EncryptedEnvelope[];
        for (const row of rows) {
          let item: { id: string };
          try {
            item = decryptItem(context, row, currentVaultKey);
          } catch {
            // Already unreadable under the old key: leave as is
            continue;
          }
          await (table as unknown as { put(row: EncryptedEnvelope): Promise<unknown> }).put(
            encryptItem(context, item, newVaultKey)
          );
        }
      }
      await db.keyStore.put(newKeyStore);
      // Wraps the old key, and only the passkey could wrap the new one
      await db.keyStore.delete(DEVICE_KEY_ID);
      await db.keyStore.delete(OPEN_KEY_ID);
      // Locked meanwhile: then it stays locked
      if (openKey && vaultKey) await db.keyStore.put(openKey as unknown as KeyStore);
    });

    // Any other open tab still holds the old key: make it lock.
    announce('rotated');

    // Stay unlocked under the new key, unless the vault was locked (e.g. by
    // auto-lock) while the password was being changed: then it stays locked.
    if (vaultKey) {
      lock();
      vaultKey = newVaultKey;
      unlockedKeyTag = newKeyStore.encryptedVaultKey;
      keepNewKey = true;
    }

    return true;
  } finally {
    sodium.memzero(currentVaultKey);
    if (!keepNewKey) sodium.memzero(newVaultKey);
  }
}

// ============================================
// RECORD / CYCLE / PROFILE ENCRYPTION
// ============================================
//
// The stored wrapper carries nothing but the row ID, nonce, ciphertext and
// format version. Entry type, dates and timestamps live only inside the
// ciphertext; they must never be copied into plaintext columns.

export function encryptRecord(record: HealthRecord): EncryptedRecord {
  return encryptItem(RECORD_CONTEXT, record, vaultKey);
}

export function decryptRecord(encryptedRecord: EncryptedRecord): HealthRecord {
  return decryptItem<HealthRecord>(RECORD_CONTEXT, encryptedRecord, vaultKey);
}

export function encryptCycleData(cycle: CycleData): EncryptedCycleData {
  return encryptItem(CYCLE_CONTEXT, cycle, vaultKey);
}

export function decryptCycleData(encrypted: EncryptedCycleData): CycleData {
  return decryptItem<CycleData>(CYCLE_CONTEXT, encrypted, vaultKey);
}

export function encryptUserProfile(profile: UserProfile): EncryptedUserProfile {
  return encryptItem(PROFILE_CONTEXT, profile, vaultKey);
}

export function decryptUserProfile(encrypted: EncryptedUserProfile): UserProfile {
  return decryptItem<UserProfile>(PROFILE_CONTEXT, encrypted, vaultKey);
}

// ============================================
// LEGACY FORMAT UPGRADE
// ============================================

/**
 * Re-encrypt rows stored in an older format with the current one (full-ID
 * keys, padded plaintext, no plaintext metadata), and strip the content of
 * records that were deleted before deletions scrubbed their data.
 *
 * Runs after every successful unlock; a no-op once everything is current.
 * Rows that fail to decrypt are left untouched. Never throws: a failed
 * upgrade must not block unlocking, and is retried on the next unlock.
 */
export async function upgradeLegacyCiphertexts(): Promise<void> {
  if (!vaultKey) return;
  const isLegacy = (row: { version: number }) => !(row.version >= CURRENT_FORMAT_VERSION);

  try {
    await db.transaction('rw', db.records, db.cycles, db.userProfile, async () => {
      for (const row of (await db.records.toArray()).filter(isLegacy)) {
        try {
          const record = decryptRecord(row);
          await db.records.put(encryptRecord(scrubIfDeleted(record)));
        } catch {
          // Undecryptable row: leave as is
        }
      }
      for (const row of (await db.cycles.toArray()).filter(isLegacy)) {
        try {
          await db.cycles.put(encryptCycleData(scrubCycleIfDeleted(decryptCycleData(row))));
        } catch {
          // Undecryptable row: leave as is
        }
      }
      for (const row of (await db.userProfile.toArray()).filter(isLegacy)) {
        try {
          await db.userProfile.put(encryptUserProfile(decryptUserProfile(row)));
        } catch {
          // Undecryptable row: leave as is
        }
      }
    });
  } catch {
    // Retried on next unlock
  }
}
