import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BottomSheet } from '../ui';
import { LogFormActions } from './LogFormActions';
import { NotesField } from './NotesField';
import { useDraftGuard } from './useDraftGuard';
import { useLogSubmit } from './useLogSubmit';
import { useDateFormat } from '../../contexts/DateFormatContext';
import type { IntimacyType, IntimacyData } from '../../lib/types';
import { startOfDay } from '../../lib/predictions';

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
  const [type, setType] = useState<IntimacyType | null>(existingRecord?.data.type ?? null);
  const [notes, setNotes] = useState(existingRecord?.data.notes ?? '');

  const { isSubmitting, handleSave, handleDelete } = useLogSubmit({
    type: 'intimacy',
    existingId: existingRecord?.id,
    canSave: Boolean(type),
    getData: (): IntimacyData => ({ date: startOfDay(date), type: type!, notes: notes.trim() || undefined }),
    savedToast: t(existingRecord ? 'logging.intimacy.updated' : 'logging.intimacy.saved'),
    logName: 'intimacy log',
    onClose: onComplete ?? onClose,
  });
  const guard = useDraftGuard([type, notes], onClose);

  return (
    <BottomSheet isOpen={isOpen} onClose={guard.requestClose} title={t(existingRecord ? 'logging.intimacy.editTitle' : 'logging.intimacy.title')}>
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
                aria-pressed={type === option}
                onClick={() => setType(option)}
              >
                {t(`intimacyType.${option}`)}
              </button>
            ))}
          </div>
        </div>
        <NotesField value={notes} onChange={setNotes} />
        <LogFormActions
          onSave={handleSave}
          guard={guard}
          onDelete={handleDelete}
          canSave={Boolean(type)}
          isSubmitting={isSubmitting}
        />
      </div>
    </BottomSheet>
  );
}
