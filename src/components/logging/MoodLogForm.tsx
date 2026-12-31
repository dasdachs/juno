import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MoodPicker } from '../common/MoodPicker';
import { CenteredSheet } from '../ui';
import { LogFormActions } from './LogFormActions';
import { NotesField } from './NotesField';
import { useDraftGuard } from './useDraftGuard';
import { useLogSubmit } from './useLogSubmit';
import { useDateFormat } from '../../contexts/DateFormatContext';
import type { MoodType, MoodData } from '../../lib/types';
import { startOfDay } from '../../lib/predictions';

interface MoodLogFormProps {
  isOpen: boolean;
  onClose: () => void;
  /** Runs after a save or delete. Defaults to `onClose`. */
  onComplete?: () => void;
  date: number;
  existingRecord?: {
    id: string;
    data: MoodData;
  };
}

export function MoodLogForm({ isOpen, onClose, onComplete, date, existingRecord }: MoodLogFormProps) {
  const { t } = useTranslation();
  const { formatLong } = useDateFormat();
  const [moods, setMoods] = useState<MoodType[]>(existingRecord?.data.moods ?? []);
  const [notes, setNotes] = useState(existingRecord?.data.notes ?? '');
  const canSave = moods.length > 0;

  const { isSubmitting, handleSave, handleDelete } = useLogSubmit({
    type: 'mood',
    existingId: existingRecord?.id,
    canSave,
    getData: (): MoodData => ({ date: startOfDay(date), moods, notes: notes.trim() || undefined }),
    savedToast: t(existingRecord ? 'logging.mood.updated' : 'logging.mood.saved'),
    logName: 'mood log',
    onClose: onComplete ?? onClose,
  });
  const guard = useDraftGuard([moods, notes], onClose);

  return (
    <CenteredSheet isOpen={isOpen} onClose={guard.requestClose} title={t(existingRecord ? 'logging.mood.editTitle' : 'logging.mood.title')}>
      <div className="stack">
        <p className="supporting">{formatLong(date)}</p>
        <MoodPicker value={moods} onChange={setMoods} />
        <NotesField value={notes} onChange={setNotes} />
        <LogFormActions
          onSave={handleSave}
          guard={guard}
          onDelete={handleDelete}
          canSave={canSave}
          isSubmitting={isSubmitting}
        />
      </div>
    </CenteredSheet>
  );
}
