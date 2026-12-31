import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog } from '../ui';
import { CONFIRM_WORD, type useDeleteAllData } from './useDeleteAllData';

interface EraseDialogProps {
  erase: ReturnType<typeof useDeleteAllData>;
  title: string;
  confirmLabel: string;
  /** What is about to happen, above the confirmation field. */
  children: ReactNode;
}

/** Type-DELETE-to-confirm dialog for wiping the vault. */
export function EraseDialog({ erase, title, confirmLabel, children }: EraseDialogProps) {
  const { t } = useTranslation();
  return (
    <Dialog
      isOpen={erase.showDeleteConfirm}
      onClose={erase.handleCancel}
      title={title}
      actions={
        <>
          <Button variant="text" onClick={erase.handleCancel}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="danger"
            onClick={erase.handleDeleteAllData}
            disabled={erase.deleteConfirmText !== CONFIRM_WORD}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="stack">
        {children}
        <div className="field border">
          <input
            type="text"
            value={erase.deleteConfirmText}
            onChange={(e) => erase.setDeleteConfirmText(e.target.value)}
            placeholder={t('data.delete.typeWord', { word: CONFIRM_WORD })}
            aria-label={t('data.delete.typeWordLabel', { word: CONFIRM_WORD })}
          />
        </div>
        {erase.deleteError && <p className="small-text error-text">{erase.deleteError}</p>}
      </div>
    </Dialog>
  );
}
