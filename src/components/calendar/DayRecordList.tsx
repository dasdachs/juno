import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { RECORD_TYPE_META } from '../../lib/recordTypeMeta';
import type { CycleData, HealthRecord, NoteData } from '../../lib/types';
import { Icon, List, ListItem } from '../ui';
import { describeRecord } from './describeRecord';

interface DayRecordListProps {
  records: HealthRecord[];
  onEdit: (record: HealthRecord) => void;
  /** A cycle start on this day that has no entry of its own. */
  suppliedStart?: CycleData;
  onEditStart: (start: CycleData) => void;
}

function headlineFor(record: HealthRecord, t: TFunction): string {
  if (record.type === 'note') return (record.data as NoteData).title || t('recordType.note.label');
  return describeRecord(record, t);
}

function supportingFor(record: HealthRecord, t: TFunction): string {
  if (record.type === 'note') return (record.data as NoteData).content;
  return t(`recordType.${record.type}.label`);
}

/** The entries logged on one day; tapping one opens it for editing. */
export function DayRecordList({ records, onEdit, suppliedStart, onEditStart }: DayRecordListProps) {
  const { t } = useTranslation();
  if (records.length === 0 && !suppliedStart) return null;

  return (
    <section>
      <h4 className="section-title">{t('day.loggedData')}</h4>
      <p className="supporting">{t('day.loggedDataHint')}</p>
      <List>
        {suppliedStart && (
          <ListItem
            icon={RECORD_TYPE_META.period.icon}
            iconTone={RECORD_TYPE_META.period.tone}
            headline={t('day.periodStart')}
            supporting={t('day.periodStartSource')}
            trailing={<Icon name="edit" />}
            onClick={() => onEditStart(suppliedStart)}
            focusKey={suppliedStart.id}
            ariaLabel={t('day.editPeriodStart')}
          />
        )}
        {records.map((record) => (
          <ListItem
            key={record.id}
            icon={RECORD_TYPE_META[record.type].icon}
            iconTone={RECORD_TYPE_META[record.type].tone}
            headline={headlineFor(record, t)}
            supporting={supportingFor(record, t)}
            trailing={<Icon name="edit" />}
            onClick={() => onEdit(record)}
            focusKey={record.id}
            ariaLabel={t('day.editEntry', { entry: describeRecord(record, t) })}
          />
        ))}
      </List>
    </section>
  );
}
