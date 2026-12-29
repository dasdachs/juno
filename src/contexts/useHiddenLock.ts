import { useCallback, useEffect, useRef } from 'react';
import type { SettingsService, VaultService } from '../services/types';
import { watchPageHide } from './watchPageHide';

/**
 * Locks when the app stays hidden past the grace period, and at once when the
 * page is being put away. Returns a function that cancels a pending lock.
 */
export function useHiddenLock(
  active: boolean,
  vault: VaultService,
  settings: SettingsService,
  lock: () => void
) {
  const graceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancel = useCallback(() => {
    if (graceRef.current) {
      clearTimeout(graceRef.current);
      graceRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!active) return;

    const handleVisibilityChange = async () => {
      const { autoLockOnHidden, autoLockGracePeriod } = await settings.get();
      if (!autoLockOnHidden) return;

      if (document.hidden) {
        graceRef.current = setTimeout(lock, autoLockGracePeriod);
      } else {
        cancel();
      }
    };

    const stopWatchingPageHide = watchPageHide(vault, settings, lock);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      stopWatchingPageHide();
      cancel();
    };
  }, [active, vault, settings, lock, cancel]);

  return cancel;
}
