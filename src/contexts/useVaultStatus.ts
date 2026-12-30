import { useCallback, useEffect, useState } from 'react';
import { requestPersistentStorage } from '../lib/persistentStorage';
import type { StayUnlockedService, VaultService } from '../services/types';

/** Whether there is a vault and whether it is open, kept true to the service. */
export function useVaultStatus(vault: VaultService, stayUnlocked: StayUnlockedService) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasVault, setHasVault] = useState(false);
  const [isVaultUnlocked, setIsVaultUnlocked] = useState(false);

  useEffect(() => {
    async function initialize() {
      try {
        await vault.init();
        const exists = await vault.exists();
        setHasVault(exists);
        setIsVaultUnlocked(vault.isUnlocked() || (exists && (await stayUnlocked.resume())));
      } catch {
        // Crypto initialization failed
      } finally {
        setIsLoading(false);
      }
    }
    initialize();
  }, [vault, stayUnlocked]);

  useEffect(() => {
    if (!isVaultUnlocked) return;
    void requestPersistentStorage();
    // If this fails, the password is asked for next time
    stayUnlocked.keep().catch(() => {});
  }, [isVaultUnlocked, stayUnlocked]);

  const lockNow = useCallback(() => {
    vault.lock();
    setIsVaultUnlocked(false);
  }, [vault]);

  /** The user's own lock: the memory first, then the key kept on the device. */
  const lock = useCallback(async () => {
    lockNow();
    await stayUnlocked.forget();
  }, [lockNow, stayUnlocked]);

  // Another tab was locked by the user, changed the password (new vault key)
  // or erased everything: lock at once.
  useEffect(() => {
    return vault.onEvent((event) => {
      if (event === 'settings') return;
      lockNow();
      if (event === 'wiped') {
        window.location.reload();
      }
    });
  }, [vault, lockNow]);

  return { isLoading, hasVault, setHasVault, isVaultUnlocked, setIsVaultUnlocked, lockNow, lock };
}
