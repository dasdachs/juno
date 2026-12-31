import { useTranslation } from 'react-i18next';
import { RECORD_TYPE_META } from '../../lib/recordTypeMeta';
import { startOfDay } from '../../lib/predictions';
import { useDateFormat } from '../../contexts/DateFormatContext';
import type { CycleData, DayData, HealthRecord, RecordType } from '../../lib/types';
import { CenteredSheet, Chip } from '../ui';
import { DayRecordList } from './DayRecordList';
import { RecordTypeTiles } from './RecordTypeTiles';

interface DayDetailSheetProps {
  day: DayData | null;
  records: HealthRecord[];
  onClose: () => void;
  onLog: (type: RecordType, date: number) => void;
  onEditRecord: (record: HealthRecord) => void;
  onEditStart: (start: CycleData) => void;
  initialFocus?: string;
}

export function DayDetailSheet(props: DayDetailSheetProps) {
  const { t } = useTranslation();
  const { day, records, onClose, onLog, onEditRecord, onEditStart, initialFocus } = props;
  const { formatLong } = useDateFormat();

  if (!day) return null;

  // A future start would replace the current cycle. One that is already saved
  // stays reachable so it can be corrected or deleted.
  const periodTooEarly = day.timestamp > startOfDay(Date.now()) && !day.isPeriod;

  return (
    <CenteredSheet
      isOpen
      onClose={onClose}
      title={formatLong(day.date, true)}
      closeLabel={t('common.close')}
      scrimLabel={t('day.closeDetails')}
      initialFocus={initialFocus}
    >
      <div className="stack">
        <RecordTypeTiles
          columns={5}
          namesAction
          isLogged={(type) => RECORD_TYPE_META[type].isLogged(day)}
          isDisabled={(type) => type === 'period' && periodTooEarly}
          onSelect={(type) => onLog(type, day.timestamp)}
        />
        {periodTooEarly && <p className="supporting">{t('day.periodTooEarly')}</p>}

        <div className="chip-set">
          {day.cycleDay && <Chip icon="cycle">{t('day.cycleDay', { day: day.cycleDay })}</Chip>}
          {day.isPredictedPeriod && !day.isPeriod && (
            <Chip icon="water_drop">{t('day.periodPredicted')}</Chip>
          )}
        </div>

        <DayRecordList
          records={records}
          onEdit={onEditRecord}
          suppliedStart={day.suppliedStart}
          onEditStart={onEditStart}
        />
      </div>
    </CenteredSheet>
  );
}
