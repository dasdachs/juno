import { useTranslation } from 'react-i18next';
import { Chip, List, ListItem } from '../ui';
import type { LockSettings } from './useLockSettings';

export function SessionTimeoutSetting({ settings }: { settings: LockSettings }) {
  const { t } = useTranslation();
  return (
    <>
      <List>
        <ListItem icon="schedule" headline={t('settings.sessionTimeout')} supporting={t('settings.sessionTimeoutHint')} />
      </List>
      <div className="chip-set settings-options">
        {[5, 15, 30, 60].map((minutes) => (
          <Chip
            key={minutes}
            selected={settings.sessionTimeout === minutes * 60 * 1000}
            onClick={() => settings.handleTimeoutChange(minutes)}
          >
            {t('common.minutesShort', { minutes })}
          </Chip>
        ))}
      </div>
    </>
  );
}
