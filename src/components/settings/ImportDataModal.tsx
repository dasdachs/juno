import { useTranslation } from 'react-i18next';
import { Button, Dialog, Notice } from '../ui';
import { ImportForm } from './ImportForm';
import { useImportData } from './useImportData';

interface ImportDataModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function ImportDataModal({ isOpen, onClose, onSuccess }: ImportDataModalProps) {
  const { t } = useTranslation();
  const form = useImportData(onSuccess);
  const { isImporting, showConfirm } = form;

  if (!isOpen) return null;

  const formActions = (
    <>
      <Button variant="text" onClick={onClose} disabled={isImporting}>
        {t('common.cancel')}
      </Button>
      <Button
        icon={isImporting ? undefined : 'upload'}
        onClick={form.handleProceed}
        disabled={isImporting || !form.manifest || !form.password}
      >
        {isImporting ? t('data.import.submitting') : t('data.import.submit')}
      </Button>
    </>
  );

  const confirmActions = (
    <>
      <Button variant="text" onClick={() => form.setShowConfirm(false)}>
        {t('data.import.goBack')}
      </Button>
      <Button variant="danger" onClick={form.handleImport} disabled={isImporting}>
        {isImporting ? t('data.import.replacing') : t('data.import.replaceAll')}
      </Button>
    </>
  );

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={t('data.import.title')}
      actions={showConfirm ? confirmActions : formActions}
    >
      {!showConfirm ? (
        <ImportForm form={form} />
      ) : (
        <Notice tone="error" title={t('data.import.replaceWarningTitle')}>
          {t('data.import.replaceWarning')}
        </Notice>
      )}
    </Dialog>
  );
}
