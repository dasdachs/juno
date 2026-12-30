import { Dialog, Icon, Notice, Switch } from '../ui';
import { ConfirmPasswordForm } from './ConfirmPasswordForm';
import type { StayUnlockedSettingState } from './useStayUnlockedSetting';

const WARNING =
  'Anyone who can open this device can open Juno. You still need your password after locking, so keep it safe.';

export function StayUnlockedSetting({ setting }: { setting: StayUnlockedSettingState }) {
  const { isActive, isAsking, isBusy, error, close } = setting;

  return (
    <>
      <div className="row settings-block">
        <Icon name="lock_open" />
        <div className="max">
          <Switch
            label="Stay unlocked"
            supporting={isActive ? WARNING : 'Open Juno without a password until you lock it'}
            checked={isActive === true}
            disabled={isActive === null || isBusy}
            onChange={setting.handleToggle}
          />
        </div>
      </div>
      {!isAsking && error && <Notice tone="error">{error}</Notice>}
      <Dialog isOpen={isAsking} onClose={close} title="Stay unlocked">
        <ConfirmPasswordForm
          warning={WARNING}
          password={setting.password}
          onPassword={setting.setPassword}
          error={error}
          isBusy={isBusy}
          onSubmit={setting.handlePassword}
          onCancel={close}
        />
      </Dialog>
    </>
  );
}
