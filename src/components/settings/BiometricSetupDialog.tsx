import { Button, Dialog, Notice } from '../ui';
import { ConfirmPasswordForm } from './ConfirmPasswordForm';
import type { BiometricSettingState } from './useBiometricSetting';

export function BiometricSetupDialog({ setting }: { setting: BiometricSettingState }) {
  const { step, close, isBusy, error } = setting;

  return (
    <Dialog isOpen={step !== 'closed'} onClose={close} title="Unlock with fingerprint or face">
      {step === 'password' ? (
        <ConfirmPasswordForm
          warning="Anyone who can unlock this device, including with its PIN, will be able to open Juno."
          password={setting.password}
          onPassword={setting.setPassword}
          error={error}
          isBusy={isBusy}
          onSubmit={setting.handlePassword}
          onCancel={close}
        />
      ) : (
        <div className="stack">
          <p>Your device will ask to save a passkey for Juno. It holds the key to your vault.</p>
          {error && <Notice tone="error">{error}</Notice>}
          <div className="button-row">
            <Button variant="text" onClick={close}>Cancel</Button>
            <Button icon="fingerprint" disabled={isBusy} onClick={setting.handleConfirm}>
              Turn on
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
