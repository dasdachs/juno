// Encryption building blocks. Every key is passed in; nothing here holds the
// vault key or touches the database (enforced in eslint.config.js).

import sodium from 'libsodium-wrappers-sumo';

let isInitialized = false;

export async function initCrypto(): Promise<void> {
  if (isInitialized) return;
  await sodium.ready;
  isInitialized = true;
}

export function generateId(): string {
  const bytes = sodium.randombytes_buf(16);
  return arrayToBase64(bytes).replace(/[+/=]/g, '');
}

export function arrayToBase64(arr: Uint8Array): string {
  return sodium.to_base64(arr, sodium.base64_variants.ORIGINAL);
}

// Copy into a Uint8Array of this realm: libsodium rejects arrays created in
// another realm (as happens under jsdom).
export function utf8(str: string): Uint8Array {
  const encoded = sodium.from_string(str);
  const copy = new Uint8Array(encoded);
  encoded.fill(0);
  return copy;
}

export function fromUtf8(bytes: Uint8Array): string {
  return sodium.to_string(bytes);
}

export function base64ToArray(str: string): Uint8Array {
  return sodium.from_base64(str, sodium.base64_variants.ORIGINAL);
}

// ============================================
// PASSWORD KEY DERIVATION (Argon2id)
// ============================================

export async function deriveKeyFromPassword(
  password: string,
  salt: Uint8Array
): Promise<Uint8Array> {
  await initCrypto();

  // Argon2id key derivation with OWASP-recommended parameters
  const key = sodium.crypto_pwhash(
    sodium.crypto_secretbox_KEYBYTES,
    password,
    salt,
    4, // ops limit (OWASP minimum for interactive)
    134217728, // mem limit (128 MB - OWASP recommended)
    sodium.crypto_pwhash_ALG_ARGON2ID13
  );

  return key;
}

// ============================================
// PER-RECORD HKDF KEY DERIVATION (BLAKE2B)
// ============================================

// 8-byte contexts for domain separation
export const RECORD_CONTEXT = 'junoREC\0';
export const CYCLE_CONTEXT = 'junoCYC\0';
export const PROFILE_CONTEXT = 'junoPRF\0';
export const DEVICE_KEY_CONTEXT = 'junoDEV\0';

/**
 * Derive a deterministic numeric subkey ID from a string ID.
 * Uses crypto_generichash (BLAKE2B) to hash the string, then reads
 * the first 4 bytes as a uint32 (fits in JS number safely, and
 * crypto_kdf_derive_from_key accepts up to uint64).
 */
function idToSubkeyId(id: string): number {
  const idBytes = new Uint8Array(sodium.from_string(id));
  const hash = sodium.crypto_generichash(16, idBytes);
  // Read first 3 bytes as little-endian uint24 (always positive, fits in JS integer)
  return hash[0] + (hash[1] << 8) + (hash[2] << 16);
}

/** Current on-disk ciphertext format. */
export const CURRENT_FORMAT_VERSION = 3;

/**
 * Derive the per-item key.
 *
 * - Format v3+: keyed BLAKE2b over `context || id` with the vault key as the
 *   key. The whole ID is bound into the key, so every item gets its own key.
 * - Format v2 and older (legacy, decrypt-only): crypto_kdf with a 24-bit
 *   subkey ID, which lets unrelated items share a key.
 */
function deriveItemKey(
  context: string,
  id: string,
  version: number,
  rootKey: Uint8Array | null
): Uint8Array {
  if (!rootKey) throw new Error('Vault is locked');
  if (version >= 3) {
    return sodium.crypto_generichash(
      sodium.crypto_secretbox_KEYBYTES,
      utf8(context + id),
      rootKey
    );
  }
  return sodium.crypto_kdf_derive_from_key(
    sodium.crypto_secretbox_KEYBYTES,
    idToSubkeyId(id),
    context,
    rootKey
  );
}

// ============================================
// SHARED ENCRYPT / DECRYPT HELPERS
// ============================================

// Plaintext is padded to a multiple of this before encryption so that the
// ciphertext length does not reveal the kind of entry or the size of a note.
const PAD_BLOCK_SIZE = 256;

function encryptWithKey(plaintext: string, key: Uint8Array): { nonce: string; ciphertext: string } {
  const nonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
  const unpadded = utf8(plaintext);
  const message = sodium.pad(unpadded, PAD_BLOCK_SIZE);
  sodium.memzero(unpadded);
  try {
    const ciphertext = sodium.crypto_secretbox_easy(message, nonce, key);
    return {
      nonce: arrayToBase64(nonce),
      ciphertext: arrayToBase64(ciphertext),
    };
  } finally {
    sodium.memzero(message);
  }
}

function decryptWithKey(
  ciphertextB64: string,
  nonceB64: string,
  key: Uint8Array,
  version: number
): string {
  const nonce = base64ToArray(nonceB64);
  const ciphertext = base64ToArray(ciphertextB64);
  const opened = sodium.crypto_secretbox_open_easy(ciphertext, nonce, key);
  // Only v3+ plaintexts are padded. unpad returns a view of a fresh copy, so
  // both buffers need wiping.
  const plaintextBytes = version >= 3 ? sodium.unpad(opened, PAD_BLOCK_SIZE) : opened;
  try {
    return sodium.to_string(plaintextBytes);
  } finally {
    sodium.memzero(plaintextBytes);
    sodium.memzero(opened);
  }
}

export interface EncryptedEnvelope {
  id: string;
  nonce: string;
  ciphertext: string;
  version: number;
}

export function encryptItem<T extends { id: string }>(
  context: string,
  item: T,
  rootKey: Uint8Array | null
): EncryptedEnvelope {
  const key = deriveItemKey(context, item.id, CURRENT_FORMAT_VERSION, rootKey);
  try {
    const { nonce, ciphertext } = encryptWithKey(JSON.stringify(item), key);
    return { id: item.id, nonce, ciphertext, version: CURRENT_FORMAT_VERSION };
  } finally {
    sodium.memzero(key);
  }
}

export function decryptItem<T extends { id: string }>(
  context: string,
  encrypted: EncryptedEnvelope,
  rootKey: Uint8Array | null
): T {
  const key = deriveItemKey(context, encrypted.id, encrypted.version, rootKey);
  try {
    const plaintext = decryptWithKey(encrypted.ciphertext, encrypted.nonce, key, encrypted.version);
    const item = JSON.parse(plaintext) as T;
    // Bind the ciphertext to its row: a ciphertext moved onto another row's ID
    // must not be accepted as that row's content.
    if (item.id !== encrypted.id) {
      throw new Error('Decrypted item does not match its ID');
    }
    return item;
  } finally {
    sodium.memzero(key);
  }
}

// ============================================
// PASSWORD-BASED SEALING (backups, sync files)
// ============================================

export interface PasswordSealed {
  salt: string;
  nonce: string;
  ciphertext: string;
}

export interface PasswordSealedBytes {
  salt: Uint8Array;
  nonce: Uint8Array;
  ciphertext: Uint8Array;
}

/** Encrypt bytes under a key derived from `password` (Argon2id + secretbox). */
export async function sealBytesWithPassword(
  message: Uint8Array,
  password: string
): Promise<PasswordSealedBytes> {
  await initCrypto();
  const salt = sodium.randombytes_buf(sodium.crypto_pwhash_SALTBYTES);
  const key = await deriveKeyFromPassword(password, salt);
  const nonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
  try {
    return { salt, nonce, ciphertext: sodium.crypto_secretbox_easy(message, nonce, key) };
  } finally {
    sodium.memzero(key);
  }
}

/** Inverse of sealBytesWithPassword. Throws if the password is wrong or the data was altered. */
export async function openBytesWithPassword(
  sealed: PasswordSealedBytes,
  password: string
): Promise<Uint8Array> {
  await initCrypto();
  const key = await deriveKeyFromPassword(password, sealed.salt);
  try {
    return sodium.crypto_secretbox_open_easy(sealed.ciphertext, sealed.nonce, key);
  } finally {
    sodium.memzero(key);
  }
}

/** Encrypt a string under a key derived from `password`. */
export async function sealWithPassword(plaintext: string, password: string): Promise<PasswordSealed> {
  await initCrypto();
  const message = utf8(plaintext);
  try {
    const sealed = await sealBytesWithPassword(message, password);
    return {
      salt: arrayToBase64(sealed.salt),
      nonce: arrayToBase64(sealed.nonce),
      ciphertext: arrayToBase64(sealed.ciphertext),
    };
  } finally {
    sodium.memzero(message);
  }
}

/** Inverse of sealWithPassword. Throws if the password is wrong or the data was altered. */
export async function openWithPassword(sealed: PasswordSealed, password: string): Promise<string> {
  await initCrypto();
  const opened = await openBytesWithPassword(
    {
      salt: base64ToArray(sealed.salt),
      nonce: base64ToArray(sealed.nonce),
      ciphertext: base64ToArray(sealed.ciphertext),
    },
    password
  );
  try {
    return sodium.to_string(opened);
  } finally {
    sodium.memzero(opened);
  }
}
