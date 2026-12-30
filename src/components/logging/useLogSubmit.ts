import { useState } from 'react';
import { useServices } from '../../services/ServicesContext';
import { useToast } from '../../contexts/ToastContext';
import { logger } from '../../lib/logger';
import { PeriodDayConflict } from '../../lib/errors';
import type { RecordData, RecordType } from '../../lib/types';

interface LogSubmitOptions {
  type: RecordType;
  /** Id of the entry being edited; omit when creating. */
  existingId?: string;
  canSave: boolean;
  /** Builds the payload to store. Unused when `save` is given. */
  getData?: () => RecordData;
  /** Custom persistence (period ranges). Resolve `false` to abort silently. */
  save?: () => Promise<boolean | void>;
  savedToast: string;
  /** Name used in log lines, e.g. `mood log`. */
  logName: string;
  /** What the toasts call the record. */
  noun?: 'entry' | 'note';
  onClose: () => void;
}

/** Save/delete plumbing shared by every log form: busy flag, toasts, close. */
export function useLogSubmit(options: LogSubmitOptions) {
  const { type, existingId, canSave, getData, save, savedToast, logName, noun = 'entry', onClose } = options;
  const { records } = useServices();
  const { showToast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  /** Resolves true once stored; the form is closed by then. */
  const run = async (verb: 'save' | 'delete', action: () => Promise<unknown>, doneToast: string): Promise<boolean> => {
    setIsSubmitting(true);
    try {
      if ((await action()) === false) return false;
      showToast(doneToast, 'announced');
      onClose();
      return true;
    } catch (error) {
      if (error instanceof PeriodDayConflict) {
        showToast(error.message, 'error');
        return false;
      }
      logger.error(`Failed to ${verb} ${logName}:`, error);
      showToast(`Couldn't ${verb} your ${noun}. Please try again.`, 'error');
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const saveRecord = async (data: RecordData) => {
    if (existingId) await records.update(existingId, { data });
    else await records.add([{ type, data, tags: [] }]);
  };

  const handleSave = async () => {
    if (!canSave) return;
    await run('save', save ?? (() => saveRecord(getData!())), savedToast);
  };

  const handleDelete = async () => {
    if (!existingId) return;
    await run('delete', () => records.remove(existingId), noun === 'note' ? 'Note deleted' : 'Entry deleted');
  };

  /** Saves a choice the moment it is made, before it reaches the form's state. */
  const saveChoice = (action: () => Promise<unknown>) => run('save', action, savedToast);

  return { isSubmitting, handleSave, saveRecord, saveChoice, handleDelete: existingId ? handleDelete : undefined };
}
