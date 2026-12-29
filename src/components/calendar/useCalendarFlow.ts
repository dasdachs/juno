import { useCallback, useState } from 'react';
import { useLogForm } from '../logging';
import type { CycleData, DayData, HealthRecord, RecordType } from '../../lib/types';

/**
 * Which calendar sheet is showing. A form hides the day sheet or check-in
 * picker it was opened from, so closing the form brings that sheet back.
 */
export function useCalendarFlow(getRecordsByDate: (date: number) => HealthRecord[]) {
  const [selectedDate, setSelectedDate] = useState<number | null>(null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [editingStart, setEditingStart] = useState<CycleData | null>(null);
  /** The tile or entry that opened the form; it gets focus back. */
  const [returnFocus, setReturnFocus] = useState<string>();

  // Checking in is finished once saved; a day stays open for more entries.
  const handleComplete = useCallback(() => setIsPickerOpen(false), []);
  const { activeLog, openLog, openEdit, logForm } = useLogForm(handleComplete);

  const log = (type: RecordType, date: number) => {
    setReturnFocus(type);
    const existing = type === 'period'
      ? getRecordsByDate(date).find(record => record.type === 'period')
      : undefined;
    if (existing) openEdit(existing);
    else openLog(type, date);
  };

  return {
    selectedDate: activeLog || editingStart ? null : selectedDate,
    isPickerOpen: isPickerOpen && !activeLog,
    returnFocus,
    logForm,
    log,
    edit: (record: HealthRecord) => {
      setReturnFocus(record.id);
      openEdit(record);
    },
    editingStart,
    editStart: (start: CycleData) => {
      setReturnFocus(start.id);
      setEditingStart(start);
    },
    closeStart: () => setEditingStart(null),
    /** A corrected start takes the day sheet along to its new day. */
    completeStart: (date: number) => {
      setEditingStart(null);
      setSelectedDate(date);
    },
    selectDay: useCallback((day: DayData) => {
      setReturnFocus(undefined);
      setSelectedDate(day.timestamp);
    }, []),
    closeDay: () => setSelectedDate(null),
    openPicker: () => {
      setReturnFocus(undefined);
      setIsPickerOpen(true);
    },
    closePicker: () => setIsPickerOpen(false),
  };
}
