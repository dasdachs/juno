import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card, Icon } from '../ui';

export function ProfileLinkCard() {
  const { t } = useTranslation();
  return (
    <Card variant="outlined" className="settings-card">
      <ul className="list">
        <li>
          <Link to="/profile">
            <span className="icon-badge primary-container">
              <Icon name="person" />
            </span>
            <div className="max">
              <div className="headline">{t('settings.profile')}</div>
              <div className="supporting">{t('settings.profileHint')}</div>
            </div>
            <Icon name="chevron_right" />
          </Link>
        </li>
      </ul>
    </Card>
  );
}
