import { useTranslation } from 'react-i18next';
import { Chip, Icon, Switch } from '../ui';
import type { LockSettings } from './useLockSettings';

const MINUTE = 60_000;
const GRACE_PERIODS = [MINUTE / 2, MINUTE, 5 * MINUTE, 15 * MINUTE, 30 * MINUTE];

export function AutoLockSetting({ settings }: { settings: LockSettings }) {
  const { t } = useTranslation();
  return (
    <>
      <div className="row settings-block">
        <Icon name="visibility" />
        <div className="max">
          <Switch
            label={t('settings.lockWhenHidden')}
            supporting={t('settings.lockWhenHiddenHint')}
            checked={settings.autoLockOnHidden}
            onChange={settings.handleAutoLockToggle}
          />
        </div>
      </div>
      {settings.autoLockOnHidden && (
        <div className="settings-options stack tight">
          <p className="supporting">{t('settings.gracePeriod')}</p>
          <div className="chip-set">
            {GRACE_PERIODS.map((value) => (
              <Chip
                key={value}
                selected={settings.autoLockGracePeriod === value}
                onClick={() => settings.handleGracePeriodChange(value)}
              >
                {value < MINUTE
                  ? t('common.secondsShort', { seconds: value / 1000 })
                  : t('common.minutesShort', { minutes: value / MINUTE })}
              </Chip>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
