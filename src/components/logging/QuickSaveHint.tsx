import { useTranslation } from 'react-i18next';
import { Button } from '../ui';

/** Stands in for the notes and buttons while choosing an option saves right away. */
export function QuickSaveHint({ onAddNote }: { onAddNote: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="log-actions-row">
      <p className="supporting">{t('logging.quickSaveHint')}</p>
      <span className="log-actions-spacer" />
      <Button variant="text" icon="edit_note" onClick={onAddNote}>
        {t('logging.addNote')}
      </Button>
    </div>
  );
}
