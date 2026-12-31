import { useState, type FormEvent } from 'react';
import { t } from 'i18next';
import { useVault } from '../../contexts/VaultContext';
import { useToast } from '../../contexts/ToastContext';
import { useServices } from '../../services/ServicesContext';
import { checkPasswordStrength } from '../../lib/passwordPolicy';
import { useBackupFile } from '../settings/useBackupFile';
import { usePasswordFields } from './usePasswordFields';

/** State and submit handler for creating a vault from a backup file. */
export function useRestoreBackup() {
  const { createNewVault } = useVault();
  const { backup: backups } = useServices();
  const { showToast } = useToast();
  const fields = usePasswordFields();
  const [backupPassword, setBackupPassword] = useState('');
  const [showBackupPassword, setShowBackupPassword] = useState(false);
  const { password, confirmPassword, setError, setIsLoading } = fields;
  const backup = useBackupFile(setError);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!backup.fileContent) return;
    const problem = checkPasswordStrength(password)
      ?? (password !== confirmPassword ? t('password.mismatch') : null);
    setError(problem ?? '');
    if (problem) return;

    setIsLoading(true);
    try {
      // Open the backup first: a wrong password must not leave an empty vault.
      const payload = await backups.open(backup.fileContent, backupPassword);
      await createNewVault(password, () => backups.restore(payload, 'replace'));
      showToast(t('restore.success'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('restore.failed'));
    } finally {
      setIsLoading(false);
    }
  };

  return {
    fields, backup, onSubmit,
    backupPassword, setBackupPassword, showBackupPassword, setShowBackupPassword,
    canSubmit: Boolean(backup.manifest && backupPassword),
  };
}
