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
  title = 'Log for today',
  initialFocus,
}: QuickLogSheetProps) {
  return (
    <CenteredSheet isOpen={isOpen} onClose={onClose} title={title} initialFocus={initialFocus}>
      <RecordTypeTiles onSelect={onSelect} />
    </CenteredSheet>
  );
}
