import { useTranslation } from 'react-i18next';
import { MIN_PASSWORD_LENGTH } from '../../lib/passwordPolicy';
import { Button, TextField } from '../ui';
import { useChangePassword } from './useChangePassword';

export function ChangePasswordForm() {
  const { t } = useTranslation();
  const form = useChangePassword();

  if (!form.isChangingPassword) {
    return (
      <div className="settings-block">
        <Button variant="text" icon="key" fullWidth onClick={() => form.setIsChangingPassword(true)}>
          {t('password.change.title')}
        </Button>
      </div>
    );
  }

  return (
    <div className="settings-block stack">
      <TextField
        type="password"
        label={t('password.change.current')}
        value={form.currentPassword}
        onChange={form.setCurrentPassword}
      />
      <TextField
        type="password"
        label={t('password.change.new', { min: MIN_PASSWORD_LENGTH })}
        value={form.newPassword}
        onChange={form.setNewPassword}
      />
      <TextField
        type="password"
        label={t('password.change.confirm')}
        value={form.confirmPassword}
        onChange={form.setConfirmPassword}
      />
      {form.passwordError && <p className="small-text error-text">{form.passwordError}</p>}
      {form.passwordSuccess && <p className="small-text primary-text">{t('password.change.success')}</p>}
      <div className="button-row">
        <Button variant="text" onClick={form.handleCancel}>
          {t('common.cancel')}
        </Button>
        <Button onClick={form.handlePasswordChange}>{t('common.save')}</Button>
      </div>
    </div>
  );
}
