import type { ReactNode } from 'react';
import { Button, Dialog } from '../ui';
import type { useDeleteAllData } from './useDeleteAllData';

interface EraseDialogProps {
  erase: ReturnType<typeof useDeleteAllData>;
  title: string;
  confirmLabel: string;
  /** What is about to happen, above the confirmation field. */
  children: ReactNode;
}

/** Type-DELETE-to-confirm dialog for wiping the vault. */
export function EraseDialog({ erase, title, confirmLabel, children }: EraseDialogProps) {
  return (
    <Dialog
      isOpen={erase.showDeleteConfirm}
      onClose={erase.handleCancel}
      title={title}
      actions={
        <>
          <Button variant="text" onClick={erase.handleCancel}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={erase.handleDeleteAllData}
            disabled={erase.deleteConfirmText !== 'DELETE'}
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
            placeholder="Type DELETE"
            aria-label="Type DELETE to confirm"
          />
        </div>
        {erase.deleteError && <p className="small-text error-text">{erase.deleteError}</p>}
      </div>
    </Dialog>
  );
}
