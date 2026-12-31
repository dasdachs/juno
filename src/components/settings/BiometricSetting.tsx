import { useTranslation } from 'react-i18next';
import { Icon, Notice, Switch } from '../ui';
import { BiometricSetupDialog } from './BiometricSetupDialog';
import { useBiometricSetting } from './useBiometricSetting';

/** Hidden on devices without a fingerprint reader, face unlock or screen lock. */
export function BiometricSetting() {
  const { t } = useTranslation();
  const setting = useBiometricSetting();
  if (!setting.isAvailable && !setting.isEnabled) return null;

  return (
    <>
      <hr />
      <div className="row settings-block">
        <Icon name="fingerprint" />
        <div className="max">
          <Switch
            label={t('settings.biometrics.title')}
            supporting={t('settings.biometrics.hint')}
            checked={setting.isEnabled}
            disabled={setting.isBusy}
            onChange={setting.handleToggle}
          />
        </div>
      </div>
      {setting.step === 'closed' && setting.error && <Notice tone="error">{setting.error}</Notice>}
      <BiometricSetupDialog setting={setting} />
    </>
  );
}
