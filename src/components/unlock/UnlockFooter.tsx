import { useTranslation } from 'react-i18next';
/** Privacy reassurance under the form, plus the slow-creation hint for new vaults. */
export function UnlockFooter({ hasVault }: { hasVault: boolean }) {
  const { t } = useTranslation();
  return (
    <footer className="center-align supporting stack tight">
      <p>{t('unlock.footer.encrypted')}</p>
      <p>{t('unlock.footer.private')}</p>
      {!hasVault && (
        <p className="small-text secondary-container small-padding small-round">
          {t('unlock.footer.slow')}
        </p>
      )}
    </footer>
  );
}
