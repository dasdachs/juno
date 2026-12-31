import { useTranslation } from 'react-i18next';
import { IconButton, TextField } from '../ui';
import { PasswordStrength } from './PasswordStrength';
import type { PasswordFields } from './usePasswordFields';

interface PasswordInputsProps {
  fields: PasswordFields;
  hasVault: boolean;
  label?: string;
  autoFocus?: boolean;
}

/** Password field with reveal toggle; adds strength meter and confirmation when creating. */
export function PasswordInputs({ fields, hasVault, label, autoFocus = true }: PasswordInputsProps) {
  const { t } = useTranslation();
  const { password, setPassword, confirmPassword, setConfirmPassword, showPassword, setShowPassword } = fields;

  return (
    <>
      <TextField
        id="password"
        label={label ?? t('password.label')}
        type={showPassword ? 'text' : 'password'}
        value={password}
        onChange={setPassword}
        placeholder={t(hasVault ? 'password.placeholder' : 'password.createPlaceholder')}
        autoFocus={autoFocus}
        required
        trailing={
          <IconButton
            icon={showPassword ? 'visibility_off' : 'visibility'}
            label={showPassword ? t('password.hide') : t('password.show')}
            onClick={() => setShowPassword(!showPassword)}
          />
        }
      />

      {!hasVault && (
        <>
          <PasswordStrength password={password} />
          <TextField
            id="confirm"
            label={t('password.confirm')}
            type={showPassword ? 'text' : 'password'}
            value={confirmPassword}
            onChange={setConfirmPassword}
            placeholder={t('password.confirmPlaceholder')}
            required
          />
        </>
      )}
    </>
  );
}
