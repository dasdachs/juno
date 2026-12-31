import { useTranslation } from 'react-i18next';
import type { RecordType } from '../../lib/types';
import { Chip } from '../ui';

export type HistoryFilterValue = RecordType | 'all';

const TYPES: RecordType[] = ['period', 'intimacy', 'symptom', 'mood', 'note'];

interface HistoryFilterProps {
  value: HistoryFilterValue;
  onChange: (value: HistoryFilterValue) => void;
}

/** Filter chips: all entries, or a single record type. */
export function HistoryFilter({ value, onChange }: HistoryFilterProps) {
  const { t } = useTranslation();
  return (
    <div role="group" aria-label={t('history.filter')} className="chip-set">
      <Chip selected={value === 'all'} onClick={() => onChange('all')}>
        {t('history.all')}
      </Chip>
      {TYPES.map((type) => (
        <Chip key={type} selected={value === type} onClick={() => onChange(type)}>
          {t(`recordType.${type}.label`)}
        </Chip>
      ))}
    </div>
  );
}
