import { useTranslation } from 'react-i18next';
import { PasswordRevealField } from '../settings/PasswordRevealField';
import { Button, Notice } from '../ui';
import type { AddDeviceForm } from './useAddDevice';

/** Step 2: prove who is asking before any data is shown, even encrypted. */
export function ConfirmPasswordStep({ form, onCancel }: { form: AddDeviceForm; onCancel: () => void }) {
  const { t } = useTranslation();
  return (
    <form onSubmit={form.onSubmit} className="stack">
      <p className="supporting">
        {t('devices.confirmPassword')}
      </p>
      <PasswordRevealField
        label={t('password.label')}
        placeholder={t('password.placeholder')}
        value={form.password}
        onChange={form.setPassword}
        show={form.showPassword}
        onToggle={() => form.setShowPassword(!form.showPassword)}
        autoFocus
      />
      {form.error && <Notice tone="error">{form.error}</Notice>}
      <div className="button-row">
        <Button variant="text" onClick={onCancel}>{t('common.cancel')}</Button>
        <Button type="submit" disabled={!form.password || form.isPreparing}>
          {form.isPreparing ? t('devices.preparing') : t('devices.showCodes')}
        </Button>
      </div>
    </form>
  );
}
