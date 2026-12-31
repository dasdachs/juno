import { useTranslation } from 'react-i18next';
import { EraseDialog } from '../settings/EraseDialog';
import { CONFIRM_WORD, useDeleteAllData } from '../settings/useDeleteAllData';
import { Button } from '../ui';

/** The way out for someone who no longer knows their password. */
export function CantUnlock() {
  const { t } = useTranslation();
  const erase = useDeleteAllData();

  return (
    <>
      <Button variant="text" fullWidth onClick={() => erase.setShowDeleteConfirm(true)}>
        {t('unlock.cantUnlock.title')}
      </Button>
      <EraseDialog erase={erase} title={t('unlock.cantUnlock.title')} confirmLabel={t('unlock.cantUnlock.confirm')}>
        <p>
          {t('unlock.cantUnlock.noReset')}
        </p>
        <p>
          {t('unlock.cantUnlock.startOver')}
        </p>
        <p className="error-text">
          {t('unlock.cantUnlock.warning', { word: CONFIRM_WORD })}
        </p>
      </EraseDialog>
    </>
  );
}
