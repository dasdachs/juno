import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SymptomPicker } from '../common/SymptomPicker';
import { CenteredSheet } from '../ui';
import { LogFormActions } from './LogFormActions';
import { NotesField } from './NotesField';
import { useDraftGuard } from './useDraftGuard';
import { useLogSubmit } from './useLogSubmit';
import { useDateFormat } from '../../contexts/DateFormatContext';
import type { SymptomEntry, SymptomData } from '../../lib/types';
import { startOfDay } from '../../lib/predictions';

interface SymptomLogFormProps {
  isOpen: boolean;
  onClose: () => void;
  /** Runs after a save or delete. Defaults to `onClose`. */
  onComplete?: () => void;
  date: number;
  existingRecord?: {
    id: string;
    data: SymptomData;
  };
}

export function SymptomLogForm({ isOpen, onClose, onComplete, date, existingRecord }: SymptomLogFormProps) {
  const { t } = useTranslation();
  const { formatLong } = useDateFormat();
  const [symptoms, setSymptoms] = useState<SymptomEntry[]>(existingRecord?.data.symptoms ?? []);
  const [notes, setNotes] = useState(existingRecord?.data.notes ?? '');
  const canSave = symptoms.length > 0;

  const { isSubmitting, handleSave, handleDelete } = useLogSubmit({
    type: 'symptom',
    existingId: existingRecord?.id,
    canSave,
    getData: (): SymptomData => ({ date: startOfDay(date), symptoms, notes: notes.trim() || undefined }),
    savedToast: t(existingRecord ? 'logging.symptom.updated' : 'logging.symptom.saved'),
    logName: 'symptom log',
    onClose: onComplete ?? onClose,
  });
  const guard = useDraftGuard([symptoms, notes], onClose);

  return (
    <CenteredSheet isOpen={isOpen} onClose={guard.requestClose} title={t(existingRecord ? 'logging.symptom.editTitle' : 'logging.symptom.title')}>
      <div className="stack">
        <p className="supporting">{formatLong(date)}</p>
        <SymptomPicker value={symptoms} onChange={setSymptoms} />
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
