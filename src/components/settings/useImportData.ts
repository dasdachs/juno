import { useState } from 'react';
import { t } from 'i18next';
import { useServices } from '../../services/ServicesContext';
import { useBackupFile } from './useBackupFile';

/** State and submit logic for restoring a passphrase-sealed backup. */
export function useImportData(onSuccess: () => void) {
  const { backup: backups } = useServices();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [strategy, setStrategy] = useState<'replace' | 'merge'>('merge');
  const [error, setError] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const backup = useBackupFile(setError);
  const { fileContent, setFile, setFileContent, setManifest } = backup;

  const handleImport = async () => {
    if (!fileContent || !password) return;

    setError('');
    setIsImporting(true);

    try {
      const payload = await backups.open(fileContent, password);
      const result = await backups.restore(payload, strategy);

      // Success
      alert(t('data.import.success', {
        records: result.recordsImported,
        cycles: result.cyclesImported,
        profile: t(result.profileImported ? 'data.import.yes' : 'data.import.no'),
      }));

      setFile(null);
      setFileContent(null);
      setManifest(null);
      setPassword('');
      setShowConfirm(false);
      // Reloads the page. Closing the dialog as well would go back in the
      // browser history, which can cancel the reload.
      onSuccess();
    } catch (err) {
      // Back to the form: the error and the password to correct are both there
      setShowConfirm(false);
      setError(err instanceof Error ? err.message : t('data.import.failed'));
    } finally {
      setIsImporting(false);
    }
  };

  const handleProceed = () => {
    if (strategy === 'replace') {
      setShowConfirm(true);
    } else {
      handleImport();
    }
  };

  return {
    fileName: backup.file?.name ?? '',
    manifest: backup.manifest,
    handleFileSelect: backup.handleFileSelect,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    strategy,
    setStrategy,
    error,
    isImporting,
    showConfirm,
    setShowConfirm,
    handleImport,
    handleProceed,
  };
}

export type ImportDataState = ReturnType<typeof useImportData>;
