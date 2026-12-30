import { useCallback } from 'react';
import { useToast } from '../contexts/ToastContext';
import { useVault } from '../contexts/VaultContext';

/** The Lock button. Says so if the key kept on this device could not be deleted. */
export function useLockApp() {
  const { lock } = useVault();
  const { showToast } = useToast();

  return useCallback(() => {
    lock().catch(() =>
      showToast('Juno is locked, but may open without a password next time. Unlock and lock it again.', 'error')
    );
  }, [lock, showToast]);
}
