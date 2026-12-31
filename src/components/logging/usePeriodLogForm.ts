import { useState } from 'react';
import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { useDraftGuard } from './useDraftGuard';
import { useLogSubmit } from './useLogSubmit';
import { usePeriodSave } from './usePeriodSave';
import type { FlowIntensity, PeriodData } from '../../lib/types';

export type PeriodLogMode = 'single' | 'multi';

interface PeriodLogFormOptions {
  date: number;
  existingRecord?: { id: string; data: PeriodData };
  onClose: () => void;
  onComplete?: () => void;
}

/** State and save/delete handlers behind `PeriodLogForm`. */
export function usePeriodLogForm({ date, existingRecord, onClose, onComplete }: PeriodLogFormOptions) {
  const { t } = useTranslation();
  const isoDate = format(new Date(date), 'yyyy-MM-dd');
  const [flowIntensity, setFlowIntensity] = useState<FlowIntensity | null>(
    existingRecord?.data.flowIntensity ?? null
  );
  const [notes, setNotes] = useState(existingRecord?.data.notes ?? '');
  const [mode, setMode] = useState<PeriodLogMode>('single');
  const [startDate, setStartDate] = useState(isoDate);
  const [endDate, setEndDate] = useState(isoDate);
  const [isDetailed, setIsDetailed] = useState(Boolean(existingRecord));
  const [longRange, setLongRange] = useState<{ range: string; days: number } | null>(null);

  // The confirmation belongs to these exact dates; changing either withdraws it.
  const range = `${startDate}/${endDate}`;
  const longRangeDays = mode === 'multi' && longRange?.range === range ? longRange.days : undefined;
  const confirmLongRange = (days: number) => {
    if (longRangeDays) return true;
    setLongRange({ range, days });
    return false;
  };

  const handleClose = () => {
    // Reset form state when closing
    setMode('single');
    setStartDate(isoDate);
    setEndDate(isoDate);
    onClose();
  };

  const existingId = existingRecord?.id;
  const save = usePeriodSave({ existingId, date, flowIntensity, notes, mode, startDate, endDate, confirmLongRange });
  const submit = useLogSubmit({
    type: 'period',
    existingId,
    canSave: Boolean(flowIntensity),
    save: () => save(),
    savedToast: t(existingRecord ? 'logging.period.updated' : 'logging.period.saved'),
    logName: 'period log',
    onClose: onComplete ?? handleClose,
  });
  const guard = useDraftGuard([flowIntensity, notes, startDate, endDate], handleClose);

  // Flow is all a single day needs, so choosing it saves. If that fails, the full form keeps the choice.
  const isQuick = !isDetailed && mode === 'single';
  const chooseFlow = async (flow: FlowIntensity) => {
    if (submit.isSubmitting) return;
    setFlowIntensity(flow);
    if (isQuick && !(await submit.saveChoice(() => save(flow)))) setIsDetailed(true);
  };

  return {
    isQuick, showDetails: () => setIsDetailed(true), flowIntensity, chooseFlow, notes, setNotes, mode, setMode,
    startDate, setStartDate, endDate, setEndDate, guard, longRangeDays, ...submit,
    canSave: Boolean(flowIntensity) && !(mode === 'multi' && (!startDate || !endDate)),
  };
}
