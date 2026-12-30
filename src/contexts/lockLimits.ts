import type { SettingsService, StayUnlockedService, VaultService } from '../services/types';

export interface LockServices {
  vault: VaultService;
  settings: SettingsService;
  stayUnlocked: StayUnlockedService;
}

/** Applies until the settings are read, and whenever they cannot be. */
export const STRICT = { sessionTimeout: 5 * 60_000, autoLockOnHidden: true, autoLockGracePeriod: 30_000 };

const NEVER = { sessionTimeout: Infinity, autoLockOnHidden: false, autoLockGracePeriod: Infinity };

export async function readLockLimits({ settings, stayUnlocked }: LockServices): Promise<typeof STRICT> {
  try {
    return (await stayUnlocked.isActive()) ? NEVER : await settings.get();
  } catch {
    return STRICT;
  }
}
