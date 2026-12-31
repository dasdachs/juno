import { useState, useEffect } from 'react';
import { t } from 'i18next';
import { useServices } from '../../services/ServicesContext';

/** Device/sync status shared by the push and pull actions. */
export function useSyncStatus() {
  const { settings } = useServices();
  const [deviceId, setDeviceId] = useState<string>('');
  const [lastSyncAt, setLastSyncAt] = useState<number | undefined>();
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');

  useEffect(() => {
    settings.get().then((s) => {
      setDeviceId(s.deviceId || t('sync.noDeviceId'));
      setLastSyncAt(s.lastSyncAt);
    });
  }, [settings]);

  return {
    deviceId,
    lastSyncAt,
    setLastSyncAt,
    isSyncing,
    setIsSyncing,
    syncMessage,
    setSyncMessage,
  };
}

export type SyncStatus = ReturnType<typeof useSyncStatus>;
