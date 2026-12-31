import { useTranslation } from 'react-i18next';
import { Dialog, Icon, Notice, Switch } from '../ui';
import { ConfirmPasswordForm } from './ConfirmPasswordForm';
import type { StayUnlockedSettingState } from './useStayUnlockedSetting';

export function StayUnlockedSetting({ setting }: { setting: StayUnlockedSettingState }) {
  const { t } = useTranslation();
  const { isActive, isAsking, isBusy, error, close } = setting;

  return (
    <>
      <div className="row settings-block">
        <Icon name="lock_open" />
        <div className="max">
          <Switch
            label={t('settings.stayUnlocked.title')}
            supporting={t(isActive ? 'settings.stayUnlocked.warning' : 'settings.stayUnlocked.hint')}
            checked={isActive === true}
            disabled={isActive === null || isBusy}
            onChange={setting.handleToggle}
          />
        </div>
      </div>
      {!isAsking && error && <Notice tone="error">{error}</Notice>}
      <Dialog isOpen={isAsking} onClose={close} title={t('settings.stayUnlocked.title')}>
        <ConfirmPasswordForm
          warning={t('settings.stayUnlocked.warning')}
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
