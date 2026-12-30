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
      closeLabel="Close"
      scrimLabel="Close day details"
      initialFocus={initialFocus}
    >
      <div className="stack">
        <RecordTypeTiles
          columns={5}
          labelPrefix="Log"
          isLogged={(type) => RECORD_TYPE_META[type].isLogged(day)}
          isDisabled={(type) => type === 'period' && periodTooEarly}
          onSelect={(type) => onLog(type, day.timestamp)}
        />
        {periodTooEarly && <p className="supporting">You can log a period once this day arrives.</p>}

        <div className="chip-set">
          {day.cycleDay && <Chip icon="cycle">Cycle Day {day.cycleDay}</Chip>}
          {day.isPredictedPeriod && !day.isPeriod && (
            <Chip icon="water_drop">Period predicted for this day</Chip>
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
