import { useTranslation } from 'react-i18next';
import { Icon } from '../ui';

export type SetupMode = 'create' | 'restore' | 'pair';

/** App mark, name and the one-line instruction above the password form. */
export function UnlockIntro({ mode }: { mode: SetupMode | 'unlock' }) {
  const { t } = useTranslation();
  return (
    <header className="center-align stack tight">
      <div>
        <span className="icon-badge large primary-container">
          <Icon name="shield" size="large" />
        </span>
      </div>
      <h1 className="h4">{t('common.appName')}</h1>
      <p className="muted">{t(`unlock.instruction.${mode}`)}</p>
    </header>
  );
}
