import { Button } from '../ui';
import { EraseDialog } from './EraseDialog';
import { useDeleteAllData } from './useDeleteAllData';

export function DeleteAllData() {
  const erase = useDeleteAllData();

  return (
    <div className="settings-block">
      <Button variant="danger-text" icon="delete" fullWidth onClick={() => erase.setShowDeleteConfirm(true)}>
        Delete All Data
      </Button>
      <EraseDialog erase={erase} title="Delete All Data" confirmLabel="Delete">
        <p className="error-text">
          This will permanently delete all your data. Type DELETE to confirm.
        </p>
      </EraseDialog>
    </div>
  );
}
