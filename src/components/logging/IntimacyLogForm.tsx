import { useTranslation } from 'react-i18next';
import { CenteredSheet } from '../ui';
import { LogFormActions } from './LogFormActions';
import { NotesField } from './NotesField';
import { QuickSaveHint } from './QuickSaveHint';
import { useIntimacyLogForm } from './useIntimacyLogForm';
import { useDateFormat } from '../../contexts/DateFormatContext';
import type { IntimacyType, IntimacyData } from '../../lib/types';

interface IntimacyLogFormProps {
  isOpen: boolean;
  onClose: () => void;
  /** Runs after a save or delete. Defaults to `onClose`. */
  onComplete?: () => void;
  date: number;
  existingRecord?: {
    id: string;
    data: IntimacyData;
  };
}

const INTIMACY_OPTIONS: IntimacyType[] = ['protected', 'unprotected', 'other'];

export function IntimacyLogForm({ isOpen, onClose, onComplete, date, existingRecord }: IntimacyLogFormProps) {
  const { t } = useTranslation();
  const { formatLong } = useDateFormat();
  const form = useIntimacyLogForm({ date, existingRecord, onClose, onComplete });

  return (
    <CenteredSheet isOpen={isOpen} onClose={form.guard.requestClose} title={t(existingRecord ? 'logging.intimacy.editTitle' : 'logging.intimacy.title')}>
      <div className="stack">
        <p className="supporting">{formatLong(date)}</p>
        <div className="stack tight">
          <p className="picker-label">{t('logging.type')}</p>
          <div className="tile-grid">
            {INTIMACY_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                className="tile"
                aria-pressed={form.type === option}
                onClick={() => void form.chooseType(option)}
              >
                {t(`intimacyType.${option}`)}
              </button>
            ))}
          </div>
        </div>
        {form.isQuick ? (
          <QuickSaveHint onAddNote={form.showDetails} />
        ) : (
          <>
            <NotesField value={form.notes} onChange={form.setNotes} />
            <LogFormActions
              onSave={form.handleSave}
              guard={form.guard}
              onDelete={form.handleDelete}
              canSave={Boolean(form.type)}
              isSubmitting={form.isSubmitting}
            />
          </>
        )}
      </div>
    </CenteredSheet>
  );
}
