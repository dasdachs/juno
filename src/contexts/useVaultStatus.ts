import { useCallback, useEffect, useState } from 'react';
import { requestPersistentStorage } from '../lib/persistentStorage';
import type { VaultService } from '../services/types';

/** Whether there is a vault and whether it is open, kept true to the service. */
export function useVaultStatus(vault: VaultService) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasVault, setHasVault] = useState(false);
  const [isVaultUnlocked, setIsVaultUnlocked] = useState(false);

  useEffect(() => {
    async function initialize() {
      try {
        await vault.init();
        const exists = await vault.exists();
        setHasVault(exists);
        setIsVaultUnlocked(vault.isUnlocked());
      } catch {
        // Crypto initialization failed
      } finally {
        setIsLoading(false);
      }
    }
    initialize();
  }, [vault]);

  useEffect(() => {
    if (isVaultUnlocked) void requestPersistentStorage();
  }, [isVaultUnlocked]);

  const lockNow = useCallback(() => {
    vault.lock();
    setIsVaultUnlocked(false);
  }, [vault]);

  // Another tab changed the password (new vault key) or erased everything:
  // what this tab holds is no longer valid, so lock at once.
  useEffect(() => {
    return vault.onEvent((event) => {
      if (event === 'settings') return;
      lockNow();
      if (event === 'wiped') {
        window.location.reload();
      }
    });
  }, [vault, lockNow]);

  return { isLoading, hasVault, setHasVault, isVaultUnlocked, setIsVaultUnlocked, lockNow };
}
