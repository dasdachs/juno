import { useTranslation } from 'react-i18next';
import { isIos, isIosBrowserTab } from '../../lib/platform';
import { Notice } from '../ui';

/** On iOS the browser and the Home Screen app each have their own vault. Say so before it hurts. */
export function VaultLocationNotice({ hasVault }: { hasVault: boolean }) {
  const { t } = useTranslation();
  if (!isIos()) return null;

  if (!isIosBrowserTab()) {
    return hasVault ? null : (
      <Notice title={t('unlock.location.usedBrowserTitle')}>
        {t('unlock.location.usedBrowser')}
      </Notice>
    );
  }
  return hasVault ? (
    <Notice tone="warning" title={t('unlock.location.staysInBrowserTitle')}>
      {t('unlock.location.staysInBrowser')}
    </Notice>
  ) : (
    <Notice tone="warning" title={t('unlock.location.homeScreenFirstTitle')}>
      {t('unlock.location.homeScreenFirst')}
    </Notice>
  );
}
