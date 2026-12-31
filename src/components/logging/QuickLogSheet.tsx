import { useTranslation } from 'react-i18next';
import { CenteredSheet } from '../ui';
import { RecordTypeTiles } from '../calendar/RecordTypeTiles';
import type { RecordType } from '../../lib/types';

interface QuickLogSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (type: RecordType) => void;
  title?: string;
  initialFocus?: string;
}

/** Type picker shown by the "log today" shortcut. */
export function QuickLogSheet({
  isOpen,
  onClose,
  onSelect,
  title,
  initialFocus,
}: QuickLogSheetProps) {
  const { t } = useTranslation();
  return (
    <CenteredSheet isOpen={isOpen} onClose={onClose} title={title ?? t('logging.logForToday')} initialFocus={initialFocus}>
      <RecordTypeTiles onSelect={onSelect} />
    </CenteredSheet>
  );
}
