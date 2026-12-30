import { isInstalledApp } from '../../lib/platform';
import {
  announceLocked, forgetOpenKey, getSettings, keepOpenKey, openWithKeptKey, updateSettings, verifyPassword,
} from '../../vault';
import type { StayUnlockedService } from '../types';

const isActive = async () => isInstalledApp() && (await getSettings()).stayUnlocked === true;

export const stayUnlockedService: StayUnlockedService = {
  isAvailable: () => isInstalledApp(),
  isActive,

  async enable(password) {
    if (!(await verifyPassword(password))) return false;
    await keepOpenKey();
    await updateSettings({ stayUnlocked: true });
    return true;
  },

  async disable() {
    // The setting first: without it, a key that could not be deleted is unused
    await updateSettings({ stayUnlocked: false });
    await forgetOpenKey();
  },

  async keep() {
    if (await isActive()) await keepOpenKey();
  },

  async resume() {
    try {
      return (await isActive()) && (await openWithKeptKey());
    } catch {
      return false;
    }
  },

  async forget() {
    announceLocked();
    await forgetOpenKey();
  },
};
