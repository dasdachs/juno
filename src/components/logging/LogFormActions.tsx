import { useState } from 'react';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();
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
          {t('logging.deleteWarning')}
        </p>
      )}

      <div className="log-actions-row">
        {onDelete && (
          <Button
            variant={confirmingDelete ? 'danger' : 'danger-text'}
            onClick={handleDeleteClick}
            disabled={isSubmitting}
          >
            {confirmingDelete ? t('logging.confirmDelete') : t('logging.delete')}
          </Button>
        )}
        <span className="log-actions-spacer" />
        <Button variant="text" onClick={guard.requestClose}>
          {t('common.cancel')}
        </Button>
        <Button onClick={onSave} disabled={!canSave || isSubmitting}>
          {isSubmitting ? t('common.saving') : t('common.save')}
        </Button>
      </div>
    </div>
  );
}
