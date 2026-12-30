import { FlowIntensityPicker } from '../common/FlowIntensityPicker';
import { CenteredSheet, Notice, SegmentedButton } from '../ui';
import { LogFormActions } from './LogFormActions';
import { NotesField } from './NotesField';
import { PeriodDateRange } from './PeriodDateRange';
import { QuickSaveHint } from './QuickSaveHint';
import { usePeriodLogForm, type PeriodLogMode } from './usePeriodLogForm';
import { useDateFormat } from '../../contexts/DateFormatContext';
import type { PeriodData } from '../../lib/types';

interface PeriodLogFormProps {
  isOpen: boolean;
  onClose: () => void;
  /** Runs after a save or delete. Defaults to `onClose`. */
  onComplete?: () => void;
  date: number;
  existingRecord?: {
    id: string;
    data: PeriodData;
  };
}

const MODES: Array<{ value: PeriodLogMode; label: string }> = [
  { value: 'single', label: 'Single Day' },
  { value: 'multi', label: 'Multiple Days' },
];

export function PeriodLogForm({ isOpen, onClose, onComplete, date, existingRecord }: PeriodLogFormProps) {
  const { formatLong } = useDateFormat();
  const form = usePeriodLogForm({ date, existingRecord, onClose, onComplete });

  return (
    <CenteredSheet isOpen={isOpen} onClose={form.guard.requestClose} title={existingRecord ? 'Edit Period' : 'Log Period'}>
      <div className="stack">
        {!existingRecord && (
          <>
            <p className="supporting">{formatLong(date)}</p>
            <SegmentedButton label="Days to log" segments={MODES} value={form.mode} onChange={form.setMode} />
            {form.mode === 'multi' && (
              <PeriodDateRange
                startDate={form.startDate}
                endDate={form.endDate}
                onStartChange={form.setStartDate}
                onEndChange={form.setEndDate}
              />
            )}
          </>
        )}
        <FlowIntensityPicker value={form.flowIntensity} onChange={(flow) => void form.chooseFlow(flow)} />
        {form.isQuick ? (
          <QuickSaveHint onAddNote={form.showDetails} />
        ) : (
          <>
            <NotesField value={form.notes} onChange={form.setNotes} />
            {form.longRangeDays && (
              <Notice tone="error">
                That is {form.longRangeDays} days of period. Check the dates, or tap Save again to log them all.
              </Notice>
            )}
            <LogFormActions
              onSave={form.handleSave}
              guard={form.guard}
              onDelete={form.handleDelete}
              canSave={form.canSave}
              isSubmitting={form.isSubmitting}
            />
          </>
        )}
      </div>
    </CenteredSheet>
  );
}
