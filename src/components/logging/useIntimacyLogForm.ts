import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { startOfDay } from '../../lib/predictions';
import type { IntimacyData, IntimacyType } from '../../lib/types';
import { useDraftGuard } from './useDraftGuard';
import { useLogSubmit } from './useLogSubmit';

interface IntimacyLogFormOptions {
  date: number;
  existingRecord?: { id: string; data: IntimacyData };
  onClose: () => void;
  onComplete?: () => void;
}

/** State and save/delete handlers behind `IntimacyLogForm`. */
export function useIntimacyLogForm({ date, existingRecord, onClose, onComplete }: IntimacyLogFormOptions) {
  const { t } = useTranslation();
  const [type, setType] = useState<IntimacyType | null>(existingRecord?.data.type ?? null);
  const [notes, setNotes] = useState(existingRecord?.data.notes ?? '');
  const [isDetailed, setIsDetailed] = useState(Boolean(existingRecord));
  const dataFor = (chosen: IntimacyType): IntimacyData =>
    ({ date: startOfDay(date), type: chosen, notes: notes.trim() || undefined });

  const { saveRecord, saveChoice, ...submit } = useLogSubmit({
    type: 'intimacy',
    existingId: existingRecord?.id,
    canSave: Boolean(type),
    getData: () => dataFor(type!),
    savedToast: t(existingRecord ? 'logging.intimacy.updated' : 'logging.intimacy.saved'),
    logName: 'intimacy log',
    onClose: onComplete ?? onClose,
  });
  const guard = useDraftGuard([type, notes], onClose);

  // The type is all it needs, so choosing one saves. If that fails, the full form keeps the choice.
  const chooseType = async (chosen: IntimacyType) => {
    if (submit.isSubmitting) return;
    setType(chosen);
    if (!isDetailed && !(await saveChoice(() => saveRecord(dataFor(chosen))))) setIsDetailed(true);
  };

  return { type, chooseType, notes, setNotes, isQuick: !isDetailed, showDetails: () => setIsDetailed(true), guard, ...submit };
}
