import { useState } from 'react';
import { t } from 'i18next';
import { useServices } from '../../services/ServicesContext';
import { checkPasswordStrength } from '../../lib/passwordPolicy';

/** State and submit logic for creating a passphrase-sealed backup. */
export function useExportData(onClose: () => void) {
  const { backup } = useServices();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    setError('');

    const strengthError = checkPasswordStrength(password);
    if (strengthError) {
      setError(strengthError);
      return;
    }

    if (password !== confirmPassword) {
      setError(t('password.mismatch'));
      return;
    }

    setIsExporting(true);
    try {
      const { file, unreadable } = await backup.create(password);
      const url = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = url;
      const dateStr = new Date().toISOString().split('T')[0];
      a.download = `juno-backup-${dateStr}.juno`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      if (unreadable > 0) {
        alert(t('data.export.unreadable', { count: unreadable }));
      }

      // Reset and close
      setPassword('');
      setConfirmPassword('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('data.export.failed'));
    } finally {
      setIsExporting(false);
    }
  };

  return {
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    showPassword,
    setShowPassword,
    error,
    isExporting,
    handleExport,
  };
}
