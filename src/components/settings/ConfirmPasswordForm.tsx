import type { FormEvent } from 'react';
import { Button, Notice, TextField } from '../ui';

interface ConfirmPasswordFormProps {
  warning: string;
  password: string;
  onPassword: (password: string) => void;
  error: string;
  isBusy: boolean;
  onSubmit: (e: FormEvent) => void;
  onCancel: () => void;
}

/** Asks for the vault password before a setting that makes Juno easier to open. */
export function ConfirmPasswordForm(props: ConfirmPasswordFormProps) {
  const { warning, password, onPassword, error, isBusy, onSubmit, onCancel } = props;

  return (
    <form onSubmit={onSubmit} className="stack">
      <Notice tone="warning">{warning}</Notice>
      <TextField type="password" label="Juno password" value={password} onChange={onPassword} />
      {error && <Notice tone="error">{error}</Notice>}
      <div className="button-row">
        <Button variant="text" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={!password || isBusy}>
          {isBusy ? 'Checking...' : 'Continue'}
        </Button>
      </div>
    </form>
  );
}
