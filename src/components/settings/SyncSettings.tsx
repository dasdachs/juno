import { useTranslation } from 'react-i18next';
import { Button, Icon, TextField } from '../ui';
import { useSyncPull } from './useSyncPull';
import { useSyncPush } from './useSyncPush';
import { useSyncStatus } from './useSyncStatus';

export function SyncSettings() {
  const { t } = useTranslation();
  const status = useSyncStatus();
  const { deviceId, lastSyncAt, isSyncing, syncMessage } = status;
  const push = useSyncPush(status);
  const { handlePull } = useSyncPull(status);

  return (
    <div className="settings-block stack">
      <div className="row">
        <Icon name="cloud" />
        <div className="max">
          <div className="headline">{t('sync.title')}</div>
          <div className="supporting">{t('sync.hint')}</div>
        </div>
      </div>

      {/* Device ID */}
      <div className="supporting">
        <span className="bold">{t('sync.deviceId')}</span>{' '}
        <code>{deviceId.slice(0, 8)}...</code>
      </div>

      {/* Last Sync */}
      {lastSyncAt && (
        <div className="supporting">
          <span className="bold">{t('sync.lastSynced')}</span>{' '}
          {new Date(lastSyncAt).toLocaleString()}
        </div>
      )}

      {/* Sync passphrase */}
      <TextField
        id="sync-passphrase"
        type="password"
        autoComplete="off"
        label={t('sync.passphrase')}
        value={push.passphrase}
        onChange={push.setPassphrase}
        placeholder={t('sync.passphrasePlaceholder')}
      />
      <TextField
        id="sync-passphrase-confirm"
        type="password"
        autoComplete="off"
        label={t('sync.confirmPassphrase')}
        aria-label={t('sync.confirmPassphraseLabel')}
        value={push.confirmPassphrase}
        onChange={push.setConfirmPassphrase}
      />

      {/* Sync Buttons */}
      <div className="button-row stretch">
        <Button variant="tonal" icon="upload" onClick={push.handlePush} disabled={isSyncing}>
          {t('sync.push')}
        </Button>
        <Button variant="tonal" icon="download" onClick={handlePull} disabled={isSyncing}>
          {t('sync.pull')}
        </Button>
      </div>

      {syncMessage && <p className="supporting center-align">{syncMessage}</p>}

      <p className="supporting">
        {t('sync.description')}
      </p>
    </div>
  );
}
