import { Icon, Notice, Switch } from '../ui';
import { BiometricSetupDialog } from './BiometricSetupDialog';
import { useBiometricSetting } from './useBiometricSetting';

/** Hidden on devices without a fingerprint reader, face unlock or screen lock. */
export function BiometricSetting() {
  const setting = useBiometricSetting();
  if (!setting.isAvailable && !setting.isEnabled) return null;

  return (
    <>
      <hr />
      <div className="row settings-block">
        <Icon name="fingerprint" />
        <div className="max">
          <Switch
            label="Unlock with fingerprint or face"
            supporting="Your password still works. Changing it turns this off."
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
