import { Button, Notice } from '../ui';
import { BusyLabel } from './BusyLabel';
import { NoRecoveryNotice } from './NoRecoveryNotice';
import { PasswordInputs } from './PasswordInputs';
import { useUnlockForm } from './useUnlockForm';

/** Unlocks the vault, or creates one when there is none yet. */
export function PasswordForm() {
  const { hasVault, fields, onSubmit } = useUnlockForm();
  const { error, isLoading } = fields;

  return (
    <form onSubmit={onSubmit} className="stack">
      <PasswordInputs fields={fields} hasVault={hasVault} />
      {!hasVault && <NoRecoveryNotice />}

      {error && <Notice tone="error">{error}</Notice>}

      {isLoading ? (
        <Button type="submit" disabled fullWidth>
          <BusyLabel>{hasVault ? 'Unlocking...' : 'Creating vault...'}</BusyLabel>
        </Button>
      ) : (
        <Button type="submit" icon={hasVault ? 'lock' : 'add'} fullWidth>
          {hasVault ? 'Unlock Vault' : 'Create Vault'}
        </Button>
      )}
    </form>
  );
}
