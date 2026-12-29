import { EraseDialog } from '../settings/EraseDialog';
import { useDeleteAllData } from '../settings/useDeleteAllData';
import { Button } from '../ui';

/** The way out for someone who no longer knows their password. */
export function CantUnlock() {
  const erase = useDeleteAllData();

  return (
    <>
      <Button variant="text" fullWidth onClick={() => erase.setShowDeleteConfirm(true)}>
        Can't unlock?
      </Button>
      <EraseDialog erase={erase} title="Can't unlock?" confirmLabel="Erase and start over">
        <p>
          Your password can't be reset, and nobody can open your data without it. If you might
          still remember it, cancel and keep trying.
        </p>
        <p>
          Otherwise you can erase Juno on this device and start over. If you saved a backup and
          know its password, you can restore it afterwards.
        </p>
        <p className="error-text">
          Erasing permanently deletes everything in this vault. Type DELETE to confirm.
        </p>
      </EraseDialog>
    </>
  );
}
