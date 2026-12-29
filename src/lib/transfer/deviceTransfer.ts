import { openBytesWithPassword, sealBytesWithPassword, verifyPassword } from '../../vault';
import { readVault } from '../exportImport';
import { checkPasswordStrength } from '../passwordPolicy';
import { assertValidPayload, MAX_IMPORT_FILE_SIZE, type VaultPayload } from '../payloadValidation';
import { compress, decompress } from './compression';
import { TransferSender } from './frames';

// Copying a vault to a new device. What the codes on screen contain is
// salt | nonce | ciphertext, sealed under the vault password exactly like a
// backup file: a recording of the screen is worth no more than such a file.

const SALT_SIZE = 16;
const NONCE_SIZE = 24;
/** Sealed with the data, so nothing else sealed by this password passes for a transfer. */
const PURPOSE = 'juno-device-transfer';

/** Checks the password, then prepares everything in the vault for sending. */
export async function prepareTransfer(
  password: string
): Promise<{ sender: TransferSender; unreadable: number }> {
  if (!(await verifyPassword(password))) {
    throw new Error('Incorrect password');
  }
  // Someone could film the codes and guess at leisure. Vaults made before the
  // current password rule may still have a weak one.
  if (checkPasswordStrength(password)) {
    throw new Error('Your password is too easy to guess for this. Change it under Security, then try again.');
  }

  const { unreadable, ...payload } = await readVault();
  const json = new TextEncoder().encode(JSON.stringify({ purpose: PURPOSE, ...payload }));
  const message = await compress(new Uint8Array(json));
  try {
    const { salt, nonce, ciphertext } = await sealBytesWithPassword(message, password);
    const data = new Uint8Array(salt.length + nonce.length + ciphertext.length);
    data.set(salt);
    data.set(nonce, salt.length);
    data.set(ciphertext, salt.length + nonce.length);
    return { sender: new TransferSender(data), unreadable };
  } finally {
    json.fill(0);
    message.fill(0);
  }
}

/** Opens received data. Needs no vault and changes nothing. */
export async function openTransfer(data: Uint8Array, password: string): Promise<VaultPayload> {
  let message: Uint8Array;
  try {
    message = await openBytesWithPassword(
      {
        salt: data.slice(0, SALT_SIZE),
        nonce: data.slice(SALT_SIZE, SALT_SIZE + NONCE_SIZE),
        ciphertext: data.slice(SALT_SIZE + NONCE_SIZE),
      },
      password
    );
  } catch {
    throw new Error('Incorrect password. Use the one from your other device.');
  }

  try {
    const json = await decompress(new Uint8Array(message), MAX_IMPORT_FILE_SIZE);
    const payload: unknown = JSON.parse(new TextDecoder().decode(json));
    json.fill(0);
    assertValidPayload(payload);
    if ((payload as { purpose?: unknown }).purpose !== PURPOSE) throw new Error('Wrong purpose');
    return { records: payload.records, cycles: payload.cycles, profile: payload.profile };
  } catch {
    throw new Error('The data from your other device could not be read. Update Juno on both devices and try again.');
  } finally {
    message.fill(0);
  }
}
