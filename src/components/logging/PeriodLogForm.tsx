import { useTranslation } from 'react-i18next';
import { FlowIntensityPicker } from '../common/FlowIntensityPicker';
import { CenteredSheet, Notice, SegmentedButton } from '../ui';
import { LogFormActions } from './LogFormActions';
import { NotesField } from './NotesField';
import { PeriodDateRange } from './PeriodDateRange';
import { QuickSaveHint } from './QuickSaveHint';
import { usePeriodLogForm } from './usePeriodLogForm';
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

export function PeriodLogForm({ isOpen, onClose, onComplete, date, existingRecord }: PeriodLogFormProps) {
  const { t } = useTranslation();
  const { formatLong } = useDateFormat();
  const form = usePeriodLogForm({ date, existingRecord, onClose, onComplete });

  const modes = [
    { value: 'single' as const, label: t('logging.period.singleDay') },
    { value: 'multi' as const, label: t('logging.period.multipleDays') },
  ];

  return (
    <CenteredSheet isOpen={isOpen} onClose={form.guard.requestClose} title={t(existingRecord ? 'logging.period.editTitle' : 'logging.period.title')}>
      <div className="stack">
        {!existingRecord && (
          <>
            <p className="supporting">{formatLong(date)}</p>
            <SegmentedButton label={t('logging.period.daysToLog')} segments={modes} value={form.mode} onChange={form.setMode} />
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
                {t('logging.period.longRange', { count: form.longRangeDays })}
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
