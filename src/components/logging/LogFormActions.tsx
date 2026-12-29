import { useState } from 'react';
import { Button } from '../ui';
import { DiscardPrompt } from './DiscardPrompt';
import type { DraftGuard } from './useDraftGuard';

interface LogFormActionsProps {
  onSave: () => void;
  /** Cancel goes through the guard, which asks first when there are changes. */
  guard: DraftGuard;
  /** Omit when creating a new entry — the Delete button only shows when editing. */
  onDelete?: () => void;
  canSave: boolean;
  isSubmitting: boolean;
}

/**
 * Shared footer for every log form: Delete (two-step, when editing), Cancel, Save.
 */
export function LogFormActions({ onSave, guard, onDelete, canSave, isSubmitting }: LogFormActionsProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleDeleteClick = () => {
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      return;
    }
    setConfirmingDelete(false);
    onDelete?.();
  };

  if (guard.isAsking) return <DiscardPrompt guard={guard} />;

  return (
    <div className="stack tight log-actions">
      {confirmingDelete && (
        <p role="alert" className="small-text error-text center-align">
          This can't be undone. Tap Delete again to confirm.
        </p>
      )}

      <div className="log-actions-row">
        {onDelete && (
          <Button
            variant={confirmingDelete ? 'danger' : 'danger-text'}
            onClick={handleDeleteClick}
            disabled={isSubmitting}
          >
            {confirmingDelete ? 'Confirm Delete' : 'Delete'}
          </Button>
        )}
        <span className="log-actions-spacer" />
        <Button variant="text" onClick={guard.requestClose}>
          Cancel
        </Button>
        <Button onClick={onSave} disabled={!canSave || isSubmitting}>
          {isSubmitting ? 'Saving...' : 'Save'}
        </Button>
      </div>
    </div>
  );
}
