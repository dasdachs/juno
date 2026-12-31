import { useTranslation } from 'react-i18next';
import { IconButton, TextField } from '../ui';

interface PasswordRevealFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  show: boolean;
  onToggle: () => void;
  autoFocus?: boolean;
}

/** Password field with a trailing button that shows or hides what was typed. */
export function PasswordRevealField({ label, placeholder, value, onChange, show, onToggle, autoFocus }: PasswordRevealFieldProps) {
  const { t } = useTranslation();
  return (
    <TextField
      type={show ? 'text' : 'password'}
      label={label}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      autoFocus={autoFocus}
      trailing={
        <IconButton
          className="field-action"
          icon={show ? 'visibility_off' : 'visibility'}
          label={show ? t('password.hide') : t('password.show')}
          onClick={onToggle}
        />
      }
    />
  );
}
