// Asks this device's own passkey store for a secret, using the WebAuthn PRF
// extension. No server is involved: the secret is the result, the signature is
// ignored. The device checks the user's fingerprint, face or screen lock first.

import { BiometricsUnsupported } from './errors';

const random = (length: number) => crypto.getRandomValues(new Uint8Array(length));

function secretFrom(credential: PublicKeyCredential): Uint8Array | null {
  const first = credential.getClientExtensionResults().prf?.results?.first;
  if (!first) return null;
  return ArrayBuffer.isView(first)
    ? new Uint8Array(first.buffer, first.byteOffset, first.byteLength)
    : new Uint8Array(first);
}

/** Null if the user dismissed the prompt or it timed out. */
async function orNull(request: Promise<Credential | null>): Promise<PublicKeyCredential | null> {
  try {
    return (await request) as PublicKeyCredential | null;
  } catch (error) {
    if (error instanceof DOMException && ['NotAllowedError', 'AbortError'].includes(error.name)) return null;
    throw error;
  }
}

export async function canUsePasskey(): Promise<boolean> {
  try {
    if (!(await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())) return false;
    // Older browsers cannot say; createPasskey() then finds out
    const { getClientCapabilities } = PublicKeyCredential as {
      getClientCapabilities?: () => Promise<Record<string, boolean>>;
    };
    const capabilities = await getClientCapabilities?.call(PublicKeyCredential);
    return capabilities?.['extension:prf'] !== false;
  } catch {
    return false;
  }
}

export async function askPasskey(credentialId: Uint8Array, salt: Uint8Array): Promise<Uint8Array | null> {
  const credential = await orNull(
    navigator.credentials.get({
      publicKey: {
        challenge: random(32),
        allowCredentials: [{ type: 'public-key', id: new Uint8Array(credentialId), transports: ['internal'] }],
        userVerification: 'required',
        extensions: { prf: { eval: { first: new Uint8Array(salt) } } },
      },
    })
  );
  if (!credential) return null;
  const secret = secretFrom(credential);
  if (!secret) throw new BiometricsUnsupported();
  return secret;
}

export async function createPasskey() {
  const salt = random(32);
  const credential = await orNull(
    navigator.credentials.create({
      publicKey: {
        rp: { name: 'Juno' },
        user: { id: random(16), name: 'Juno', displayName: 'Juno' },
        challenge: random(32),
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          residentKey: 'required',
          userVerification: 'required',
        },
        extensions: { prf: { eval: { first: salt } } },
      },
    })
  );
  if (!credential) return null;
  const credentialId = new Uint8Array(credential.rawId);
  // Some devices only give the secret when the passkey is used, not when made
  const secret = secretFrom(credential) ?? (await askPasskey(credentialId, salt));
  return secret && { credentialId, salt, secret };
}
