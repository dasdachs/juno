import { useState } from 'react';
import { t } from 'i18next';
import { useVault } from '../../contexts/VaultContext';
import { useServices } from '../../services/ServicesContext';

/** What to type before erasing. The same in every language, so no translation can break it. */
export const CONFIRM_WORD = 'DELETE';

/** State and logic for the type-DELETE-to-confirm wipe of the whole vault. */
export function useDeleteAllData() {
  const { lock } = useVault();
  const { vault } = useServices();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteError, setDeleteError] = useState('');

  const handleDeleteAllData = async () => {
    if (deleteConfirmText !== CONFIRM_WORD) return;

    // Erasing takes the kept key too, so a failure here changes nothing
    await lock().catch(() => {});
    try {
      await vault.erase();
    } catch {
      setDeleteError(t('data.delete.failed'));
      return;
    }
    try {
      localStorage.clear();
    } catch {
      // Storage unavailable: nothing to clear
    }
    window.location.reload();
  };

  const handleCancel = () => {
    setShowDeleteConfirm(false);
    setDeleteConfirmText('');
  };

  return {
    showDeleteConfirm,
    setShowDeleteConfirm,
    deleteConfirmText,
    setDeleteConfirmText,
    deleteError,
    handleDeleteAllData,
    handleCancel,
  };
}
