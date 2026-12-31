import { useTranslation } from 'react-i18next';
import { BackupFilePicker } from '../settings/BackupFilePicker';
import { BackupInfo } from '../settings/BackupInfo';
import { PasswordRevealField } from '../settings/PasswordRevealField';
import { Button, Notice } from '../ui';
import { BusyLabel } from './BusyLabel';
import { NoRecoveryNotice } from './NoRecoveryNotice';
import { PasswordInputs } from './PasswordInputs';
import { useRestoreBackup } from './useRestoreBackup';

/** First-run form: pick a backup, then choose the password for this device. */
export function RestoreBackup({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation();
  const form = useRestoreBackup();
  const { backup, fields } = form;

  return (
    <>
      <form onSubmit={form.onSubmit} className="stack">
        <BackupFilePicker fileName={backup.file?.name ?? ''} onChange={backup.handleFileSelect} />
        {backup.manifest && <BackupInfo manifest={backup.manifest} />}
        <PasswordRevealField
          label={t('data.backup.password')}
          placeholder={t('data.backup.passwordPlaceholder')}
          value={form.backupPassword}
          onChange={form.setBackupPassword}
          show={form.showBackupPassword}
          onToggle={() => form.setShowBackupPassword(!form.showBackupPassword)}
        />

        <p className="supporting">{t('restore.newPasswordHint')}</p>
        <PasswordInputs fields={fields} hasVault={false} label={t('restore.newPassword')} autoFocus={false} />
        <NoRecoveryNotice />

        {fields.error && <Notice tone="error">{fields.error}</Notice>}
        <Button type="submit" disabled={!form.canSubmit || fields.isLoading} fullWidth>
          {fields.isLoading ? <BusyLabel>{t('restore.submitting')}</BusyLabel> : t('restore.submit')}
        </Button>
      </form>
      <Button variant="text" fullWidth disabled={fields.isLoading} onClick={onBack}>
        {t('restore.skip')}
      </Button>
    </>
  );
}
