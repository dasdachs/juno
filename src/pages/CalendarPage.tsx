import { useTranslation } from 'react-i18next';
import { useRecords } from '../hooks/useRecords';
import { usePredictions } from '../hooks/usePredictions';
import { Calendar, DayDetailSheet } from '../components/calendar';
import { useCalendarFlow } from '../components/calendar/useCalendarFlow';
import { PeriodStartForm } from '../components/calendar/PeriodStartForm';
import { QuickLogSheet } from '../components/logging';

export function CalendarPage() {
  const { t } = useTranslation();
  const { records, getRecordsByDate, isLoading } = useRecords();
  const predictions = usePredictions();
  const flow = useCalendarFlow(getRecordsByDate);

  // Looked up on every render, so a day left open reflects what was just saved.
  const selected = flow.selectedDate === null ? null : new Date(flow.selectedDate);
  const selectedDay = selected && predictions
    .getMonthData(selected.getFullYear(), selected.getMonth(), records)
    .days.find(day => day.timestamp === flow.selectedDate);

  return (
    <div className="page-container cycle-page">
      <Calendar
        predictions={predictions}
        records={records}
        recordsLoading={isLoading}
        getRecordsByDate={getRecordsByDate}
        onDaySelect={flow.selectDay}
        onCheckIn={flow.openPicker}
        onLogPeriod={() => flow.log('period', Date.now())}
      />

      <QuickLogSheet
        title={t('cycleStatus.checkIn')}
        isOpen={flow.isPickerOpen}
        onClose={flow.closePicker}
        onSelect={(type) => flow.log(type, Date.now())}
        initialFocus={flow.returnFocus}
      />

      <DayDetailSheet
        day={selectedDay ?? null}
        records={selectedDay ? getRecordsByDate(selectedDay.timestamp) : []}
        onClose={flow.closeDay}
        onLog={flow.log}
        onEditRecord={flow.edit}
        onEditStart={flow.editStart}
        initialFocus={flow.returnFocus}
      />

      {flow.logForm}
      {flow.editingStart && (
        <PeriodStartForm start={flow.editingStart} onClose={flow.closeStart} onComplete={flow.completeStart} />
      )}
    </div>
  );
}
