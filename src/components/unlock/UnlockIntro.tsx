import { useTranslation } from 'react-i18next';
export type SetupMode = 'create' | 'restore' | 'pair';

/** App mark, name and the one-line instruction above the password form. */
export function UnlockIntro({ mode }: { mode: SetupMode | 'unlock' }) {
  const { t } = useTranslation();
  return (
    <header className="center-align stack tight">
      <h1 className="h4 unlock-logo"><span>{t('common.appName')}</span></h1>
      <p className="muted">{t(`unlock.instruction.${mode}`)}</p>
    </header>
  );
}
