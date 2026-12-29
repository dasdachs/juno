import type { SettingsService, VaultService } from '../services/types';

/** Locks synchronously on pagehide, if the settings ask for locking. */
export function watchPageHide(vault: VaultService, settings: SettingsService, lock: () => void) {
  // Cached so pagehide can lock synchronously: a page being frozen may never
  // get to run an async callback. Until loaded, default to locking.
  let autoLockOnHidden = true;
  const refresh = () => {
    settings
      .get()
      .then((current) => {
        autoLockOnHidden = current.autoLockOnHidden;
      })
      .catch(() => {
        autoLockOnHidden = true;
      });
  };
  refresh();
  const stopWatchingSettings = vault.onEvent((event) => {
    if (event === 'settings') refresh();
  });

  const handlePageHide = () => {
    if (autoLockOnHidden) lock();
  };
  window.addEventListener('pagehide', handlePageHide);

  return () => {
    window.removeEventListener('pagehide', handlePageHide);
    stopWatchingSettings();
  };
}
