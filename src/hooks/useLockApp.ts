import { useCallback } from 'react';
import { t } from 'i18next';
import { useToast } from '../contexts/ToastContext';
import { useVault } from '../contexts/VaultContext';

/** The Lock button. Says so if the key kept on this device could not be deleted. */
export function useLockApp() {
  const { lock } = useVault();
  const { showToast } = useToast();

  return useCallback(() => {
    lock().catch(() =>
      showToast(t('unlock.lockIncomplete'), 'error')
    );
  }, [lock, showToast]);
}
