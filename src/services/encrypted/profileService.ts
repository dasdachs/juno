import { t } from 'i18next';
import { db, decryptUserProfile, encryptUserProfile, isUnlocked } from '../../vault';
import { insertIndependentCycle } from '../../lib/periodHistory';
import type { ProfileService } from '../types';

export const profileService: ProfileService = {
  async get() {
    if (!isUnlocked()) return null;
    const encrypted = await db.userProfile.get('primary');
    // A profile that cannot be decrypted throws: null would restart setup.
    return encrypted ? decryptUserProfile(encrypted) : null;
  },

  async save(profile, lastPeriodStart) {
    if (!isUnlocked()) throw new Error(t('errors.vaultLocked'));
    const encrypted = encryptUserProfile(profile);
    if (lastPeriodStart === undefined) {
      await db.userProfile.put(encrypted);
    } else {
      // A stored profile marks setup complete, so commit it with the chosen cycle.
      await db.transaction('rw', db.userProfile, db.records, db.cycles, db.keyStore, async () => {
        await db.userProfile.put(encrypted);
        await insertIndependentCycle(lastPeriodStart);
      });
    }
  },
};
