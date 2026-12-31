import { useTranslation } from 'react-i18next';
import { Card, Icon } from '../ui';

export function AboutCard() {
  const { t } = useTranslation();
  return (
    <Card variant="outlined" className="settings-about">
      <div className="row top-align">
        <Icon name="info" />
        <div className="max">
          <p className="headline">{t('common.appName')}</p>
          <p className="supporting">{__JUNO_BUILD_LABEL__}</p>
          <p className="small-text muted">
            {t('settings.about')}
          </p>
        </div>
      </div>
    </Card>
  );
}
