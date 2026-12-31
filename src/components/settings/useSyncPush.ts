import { useState } from 'react';
import { t } from 'i18next';
import { useServices } from '../../services/ServicesContext';
import { checkPasswordStrength } from '../../lib/passwordPolicy';
import type { SyncStatus } from './useSyncStatus';

/** Passphrase state and the push (export an encrypted sync file) action. */
export function useSyncPush({ setIsSyncing, setSyncMessage, setLastSyncAt }: SyncStatus) {
  const { sync, settings } = useServices();
  const [passphrase, setPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');

  const handlePush = async () => {
    setSyncMessage('');

    // The sync file leaves this device, so it is encrypted under a passphrase
    // held to the same bar as a backup password.
    const strengthError = checkPasswordStrength(passphrase);
    if (strengthError) {
      setSyncMessage(t('sync.error', { message: strengthError }));
      return;
    }
    // A mistyped passphrase would make the file unreadable for good
    if (passphrase !== confirmPassphrase) {
      setSyncMessage(t('sync.error', { message: t('sync.passphraseMismatch') }));
      return;
    }

    setIsSyncing(true);
    const passphraseValue = passphrase;
    setPassphrase('');
    setConfirmPassphrase('');

    try {
      const { unreadable } = await sync.push(passphraseValue);
      setSyncMessage(
        unreadable > 0
          ? t('sync.pushedUnreadable', { count: unreadable })
          : t('sync.pushed')
      );

      // Reload settings to get updated lastSyncAt
      const { lastSyncAt } = await settings.get();
      setLastSyncAt(lastSyncAt);
    } catch (err) {
      setSyncMessage(t('sync.error', { message: err instanceof Error ? err.message : t('sync.pushFailed') }));
    } finally {
      setIsSyncing(false);
    }
  };

  return { passphrase, setPassphrase, confirmPassphrase, setConfirmPassphrase, handlePush };
}
