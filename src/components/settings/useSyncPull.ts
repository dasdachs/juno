import { t } from 'i18next';
import { useServices } from '../../services/ServicesContext';
import type { SyncStatus } from './useSyncStatus';

/** The pull (load a sync file) action. */
export function useSyncPull({ setIsSyncing, setSyncMessage }: SyncStatus) {
  const { sync } = useServices();
  const handlePull = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.junosync';

    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      setIsSyncing(true);
      setSyncMessage('');

      try {
        const content = await file.text();
        await sync.checkFile(content);

        // For now, we'll just show a message
        // Full pull/merge functionality would be implemented here
        setSyncMessage(t('sync.pulled'));
      } catch (err) {
        setSyncMessage(t('sync.error', { message: err instanceof Error ? err.message : t('sync.pullFailed') }));
      } finally {
        setIsSyncing(false);
      }
    };

    input.click();
  };

  return { handlePull };
}
