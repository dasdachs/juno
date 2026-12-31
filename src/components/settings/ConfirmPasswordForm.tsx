import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();
  const { warning, password, onPassword, error, isBusy, onSubmit, onCancel } = props;

  return (
    <form onSubmit={onSubmit} className="stack">
      <Notice tone="warning">{warning}</Notice>
      <TextField type="password" label={t('settings.junoPassword')} value={password} onChange={onPassword} />
      {error && <Notice tone="error">{error}</Notice>}
      <div className="button-row">
        <Button variant="text" onClick={onCancel}>{t('common.cancel')}</Button>
        <Button type="submit" disabled={!password || isBusy}>
          {isBusy ? t('settings.checking') : t('common.continue')}
        </Button>
      </div>
    </form>
  );
}
