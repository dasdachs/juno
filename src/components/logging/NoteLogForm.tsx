import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BottomSheet, TextField } from '../ui';
import { LogFormActions } from './LogFormActions';
import { useDraftGuard } from './useDraftGuard';
import { useLogSubmit } from './useLogSubmit';
import { useDateFormat } from '../../contexts/DateFormatContext';
import type { NoteData } from '../../lib/types';
import { startOfDay } from '../../lib/predictions';

interface NoteLogFormProps {
  isOpen: boolean;
  onClose: () => void;
  /** Runs after a save or delete. Defaults to `onClose`. */
  onComplete?: () => void;
  date: number;
  existingRecord?: {
    id: string;
    data: NoteData;
  };
}

export function NoteLogForm({ isOpen, onClose, onComplete, date, existingRecord }: NoteLogFormProps) {
  const { t } = useTranslation();
  const { formatLong } = useDateFormat();
  const [title, setTitle] = useState(existingRecord?.data.title ?? '');
  const [content, setContent] = useState(existingRecord?.data.content ?? '');
  const canSave = Boolean(content.trim());

  const { isSubmitting, handleSave, handleDelete } = useLogSubmit({
    type: 'note',
    existingId: existingRecord?.id,
    canSave,
    getData: (): NoteData => ({
      date: startOfDay(date),
      title: title.trim() || undefined,
      content: content.trim(),
    }),
    savedToast: t(existingRecord ? 'logging.note.updated' : 'logging.note.saved'),
    logName: 'note',
    noun: 'note',
    onClose: onComplete ?? onClose,
  });
  const guard = useDraftGuard([title, content], onClose);

  return (
    <BottomSheet isOpen={isOpen} onClose={guard.requestClose} title={t(existingRecord ? 'logging.note.editTitle' : 'logging.note.title')}>
      <div className="stack">
        <p className="supporting">{formatLong(date)}</p>
        <TextField
          type="text"
          label={t('logging.note.titleLabel')}
          placeholder={t('logging.note.titlePlaceholder')}
          value={title}
          onChange={setTitle}
        />
        <TextField
          multiline
          rows={5}
          label={t('logging.note.contentLabel')}
          placeholder={t('logging.note.contentPlaceholder')}
          value={content}
          onChange={setContent}
        />
        <LogFormActions
          onSave={handleSave}
          guard={guard}
          onDelete={handleDelete}
          canSave={canSave}
          isSubmitting={isSubmitting}
        />
      </div>
    </BottomSheet>
  );
}
