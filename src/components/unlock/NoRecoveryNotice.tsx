import { useTranslation } from 'react-i18next';
import { Notice } from '../ui';

/** Said before a vault exists, while the password can still be written down. */
export function NoRecoveryNotice() {
  const { t } = useTranslation();
  return (
    <Notice tone="warning" title={t('unlock.noRecovery.title')}>
      {t('unlock.noRecovery.description')}
    </Notice>
  );
}
