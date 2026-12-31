import { useTranslation } from 'react-i18next';
import { RECORD_TYPE_META, RECORD_TYPE_ORDER } from '../../lib/recordTypeMeta';
import type { RecordType } from '../../lib/types';
import { cx, Icon } from '../ui';

interface RecordTypeTilesProps {
  onSelect: (type: RecordType) => void;
  /** Types that already have an entry; their tiles are tinted. */
  isLogged?: (type: RecordType) => boolean;
  /** Types that cannot be logged here. */
  isDisabled?: (type: RecordType) => boolean;
  /** Tiles are announced as an action: "Log Period" instead of "Period". */
  namesAction?: boolean;
  columns?: 3 | 5;
}

/** One tile per record type, used wherever the user picks what to log. */
export function RecordTypeTiles({ onSelect, isLogged, isDisabled, namesAction, columns = 3 }: RecordTypeTilesProps) {
  const { t } = useTranslation();
  return (
    <div className={cx('tile-grid record-type-tiles', columns === 5 && 'cols-5')}>
      {RECORD_TYPE_ORDER.map((type) => {
        const meta = RECORD_TYPE_META[type];
        return (
          <button
            key={type}
            type="button"
            data-focus-key={type}
            className={cx('tile', isLogged?.(type) && meta.tone)}
            disabled={isDisabled?.(type)}
            onClick={() => onSelect(type)}
            aria-label={namesAction ? t(`recordType.${type}.log`) : undefined}
          >
            <Icon name={meta.icon} />
            <span>{t(`recordType.${type}.label`)}</span>
          </button>
        );
      })}
    </div>
  );
}
