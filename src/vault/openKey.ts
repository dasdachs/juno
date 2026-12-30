// Wraps the vault key under a WebCrypto key that the browser stores but will
// not reveal to scripts. Holds no state; session.ts decides when to use it.

import type { OpenKeyStore } from '../lib/types';

export const OPEN_KEY_ID = 'open';

export async function wrapOpenKey(vaultKey: Uint8Array, issuedFor: string): Promise<OpenKeyStore> {
  // Locking wipes the original while this waits
  const copy = new Uint8Array(vaultKey);
  try {
    const wrappingKey = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
      'encrypt',
      'decrypt',
    ]);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const wrapped = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, wrappingKey, copy);
    return { id: OPEN_KEY_ID, wrappingKey, iv, wrappedKey: new Uint8Array(wrapped), issuedFor };
  } finally {
    copy.fill(0);
  }
}

/** Throws if the row was altered. */
export async function unwrapOpenKey({ wrappingKey, iv, wrappedKey }: OpenKeyStore): Promise<Uint8Array> {
  return new Uint8Array(
    await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, wrappingKey, wrappedKey)
  );
}
