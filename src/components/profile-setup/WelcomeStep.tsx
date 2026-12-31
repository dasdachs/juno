import { useTranslation } from 'react-i18next';
import { Button, Icon } from '../ui';

export function WelcomeStep({ onNext }: { onNext: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="center-align stack">
      <div>
        <span className="icon-badge large primary">
          <Icon name="favorite" size="large" filled />
        </span>
      </div>
      <h1 className="h4">{t('setup.welcome.title')}</h1>
      <p>{t('setup.welcome.description')}</p>
      <p className="supporting">{t('setup.welcome.hint')}</p>
      <Button onClick={onNext} fullWidth>
        {t('setup.welcome.start')}
      </Button>
    </div>
  );
}
