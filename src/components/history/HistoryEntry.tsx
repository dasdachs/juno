import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import type { HealthRecord } from '../../lib/types';
import { RECORD_TYPE_META } from '../../lib/recordTypeMeta';
import { Icon, ListItem } from '../ui';
import { RecordHeadline } from './RecordHeadline';

/** The secondary line: free-text notes, or a titled note's body. */
function supportingText(record: HealthRecord): string | undefined {
  if (record.type === 'note') {
    const data = record.data as { title?: string; content: string };
    return data.title ? data.content : undefined;
  }
  return (record.data as { notes?: string }).notes || undefined;
}

interface HistoryEntryProps {
  record: HealthRecord;
  onEdit: () => void;
}

/** One logged entry; tapping it opens the entry for editing. */
export function HistoryEntry({ record, onEdit }: HistoryEntryProps) {
  const { t } = useTranslation();
  const meta = RECORD_TYPE_META[record.type];

  return (
    <ListItem
      icon={meta.icon}
      iconTone={meta.tone}
      headline={
        <>
          <div className="entry-kind">{t(`recordType.${record.type}.label`)}</div>
          <RecordHeadline record={record} />
        </>
      }
      supporting={supportingText(record)}
      trailing={
        <span className="entry-trailing">
          <span className="small-text">{format(new Date(record.createdAt), 'p')}</span>
          <Icon name="edit" size="small" />
        </span>
      }
      onClick={onEdit}
      ariaLabel={t(`recordType.${record.type}.editEntry`)}
    />
  );
}
