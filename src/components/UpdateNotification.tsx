import { useTranslation } from 'react-i18next';
import { usePWAUpdate } from '../hooks/usePWAUpdate';
import { Button, Icon } from './ui';

/** Offers a downloaded update. "Later" hides it until the app is next opened. */
export function UpdateNotification() {
  const { t } = useTranslation();
  const { isUpdateAvailable, isUpdating, applyUpdate, dismiss } = usePWAUpdate();

  if (!isUpdateAvailable) {
    return null;
  }

  return (
    <div className="snackbar active update-notification" role="status">
      <Icon name="system_update" />
      <div className="max">
        <div className="headline">{t('update.title')}</div>
        <div className="small-text">
          {t('update.description')}
        </div>
      </div>
      <Button variant="text" className="inverse-primary-text" onClick={dismiss} disabled={isUpdating}>
        {t('update.later')}
      </Button>
      <Button variant="text" className="inverse-primary-text" onClick={applyUpdate} disabled={isUpdating}>
        {isUpdating ? t('update.applying') : t('update.apply')}
      </Button>
    </div>
  );
}
