import { askPasskey, canUsePasskey, createPasskey } from '../../lib/passkey';
import {
  addDeviceKey, getDeviceKeyRequest, removeDeviceKey, unlockWithDeviceKey, verifyPassword,
} from '../../vault';
import type { BiometricsService } from '../types';

export const biometricsService: BiometricsService = {
  isAvailable: canUsePasskey,
  isEnabled: async () => (await getDeviceKeyRequest()) !== null,
  checkPassword: verifyPassword,

  async enable() {
    const passkey = await createPasskey();
    if (!passkey) return false;
    try {
      await addDeviceKey(passkey);
    } finally {
      passkey.secret.fill(0);
    }
    return true;
  },

  disable: removeDeviceKey,

  async unlock() {
    const request = await getDeviceKeyRequest();
    const secret = request && (await askPasskey(request.credentialId, request.salt));
    if (!secret) return false;
    try {
      return await unlockWithDeviceKey(secret);
    } finally {
      secret.fill(0);
    }
  },
};
