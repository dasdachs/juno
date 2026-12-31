import { useTranslation } from 'react-i18next';
import { Button, Dialog, Notice } from '../ui';
import { ConfirmPasswordForm } from './ConfirmPasswordForm';
import type { BiometricSettingState } from './useBiometricSetting';

export function BiometricSetupDialog({ setting }: { setting: BiometricSettingState }) {
  const { t } = useTranslation();
  const { step, close, isBusy, error } = setting;

  return (
    <Dialog isOpen={step !== 'closed'} onClose={close} title={t('settings.biometrics.title')}>
      {step === 'password' ? (
        <ConfirmPasswordForm
          warning={t('settings.biometrics.warning')}
          password={setting.password}
          onPassword={setting.setPassword}
          error={error}
          isBusy={isBusy}
          onSubmit={setting.handlePassword}
          onCancel={close}
        />
      ) : (
        <div className="stack">
          <p>{t('settings.biometrics.passkey')}</p>
          {error && <Notice tone="error">{error}</Notice>}
          <div className="button-row">
            <Button variant="text" onClick={close}>{t('common.cancel')}</Button>
            <Button icon="fingerprint" disabled={isBusy} onClick={setting.handleConfirm}>
              {t('settings.biometrics.turnOn')}
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
