import { useTranslation } from 'react-i18next';
import { Button } from '../ui';
import { EraseDialog } from './EraseDialog';
import { CONFIRM_WORD, useDeleteAllData } from './useDeleteAllData';

export function DeleteAllData() {
  const { t } = useTranslation();
  const erase = useDeleteAllData();

  return (
    <div className="settings-block">
      <Button variant="danger-text" icon="delete" fullWidth onClick={() => erase.setShowDeleteConfirm(true)}>
        {t('data.delete.title')}
      </Button>
      <EraseDialog erase={erase} title={t('data.delete.title')} confirmLabel={t('data.delete.confirm')}>
        <p className="error-text">
          {t('data.delete.warning', { word: CONFIRM_WORD })}
        </p>
      </EraseDialog>
    </div>
  );
}
