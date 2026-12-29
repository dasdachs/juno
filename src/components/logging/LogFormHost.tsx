import { useState, useCallback } from 'react';
import { PeriodLogForm } from './PeriodLogForm';
import { SymptomLogForm } from './SymptomLogForm';
import { MoodLogForm } from './MoodLogForm';
import { IntimacyLogForm } from './IntimacyLogForm';
import { NoteLogForm } from './NoteLogForm';
import { asExisting, recordDate, type ActiveLog } from './activeLog';
import type { HealthRecord, RecordType } from '../../lib/types';
import type { PeriodData, SymptomData, MoodData, IntimacyData, NoteData } from '../../lib/types';

interface LogFormHostProps {
  activeLog: ActiveLog | null;
  onClose: () => void;
  onComplete: () => void;
}

/**
 * Renders whichever log form is currently active. Only the active form is
 * mounted, so each one seeds its state from props on open and unmounts on close.
 */
export function LogFormHost({ activeLog, onClose, onComplete }: LogFormHostProps) {
  if (!activeLog) return null;

  // Forms seed their state from props on mount, so each target needs its own
  // instance — keying on the record (or the date, when creating) remounts them.
  const key = `${activeLog.type}:${activeLog.record?.id ?? activeLog.date}`;
  const shared = {
    isOpen: true,
    onClose,
    onComplete,
    date: activeLog.date,
  };

  switch (activeLog.type) {
    case 'period':
      return <PeriodLogForm key={key} {...shared} existingRecord={asExisting<PeriodData>(activeLog.record)} />;
    case 'symptom':
      return <SymptomLogForm key={key} {...shared} existingRecord={asExisting<SymptomData>(activeLog.record)} />;
    case 'mood':
      return <MoodLogForm key={key} {...shared} existingRecord={asExisting<MoodData>(activeLog.record)} />;
    case 'intimacy':
      return <IntimacyLogForm key={key} {...shared} existingRecord={asExisting<IntimacyData>(activeLog.record)} />;
    case 'note':
      return <NoteLogForm key={key} {...shared} existingRecord={asExisting<NoteData>(activeLog.record)} />;
    default:
      return null;
  }
}

/**
 * Owns "which log form is open" for a page, and renders it.
 * `onSaved` runs after a save or delete, but not when the form is dismissed.
 */
export function useLogForm(onSaved?: () => void) {
  const [activeLog, setActiveLog] = useState<ActiveLog | null>(null);

  const openLog = useCallback((type: RecordType, date: number) => {
    setActiveLog({ type, date });
  }, []);

  const openEdit = useCallback((record: HealthRecord) => {
    setActiveLog({ type: record.type, date: recordDate(record), record });
  }, []);

  const closeLog = useCallback(() => setActiveLog(null), []);

  const completeLog = () => {
    closeLog();
    onSaved?.();
  };

  return {
    activeLog,
    openLog,
    openEdit,
    closeLog,
    logForm: <LogFormHost activeLog={activeLog} onClose={closeLog} onComplete={completeLog} />,
  };
}
