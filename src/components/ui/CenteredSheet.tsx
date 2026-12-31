import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useDialog } from '../../hooks/useDialog';
import { Scrim } from './Scrim';
import { IconButton } from './IconButton';

export interface CenteredSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Accessible name of the close button. Defaults to `Close <title>`. */
  closeLabel?: string;
  /** Accessible name of the backdrop. Defaults to `Close`. */
  scrimLabel?: string;
  /** `data-focus-key` of the control to focus on opening. Defaults to the close button. */
  initialFocus?: string;
}

/** Modal in the middle of the screen: title row, scrollable content. */
export function CenteredSheet({ isOpen, onClose, title, children, closeLabel, scrimLabel, initialFocus }: CenteredSheetProps) {
  const { t } = useTranslation();
  const dialogRef = useDialog<HTMLDialogElement>(isOpen, onClose, initialFocus);

  if (!isOpen) return null;

  return (
    <>
      <Scrim onClose={onClose} label={scrimLabel} />
      <dialog ref={dialogRef} open className="active sheet" aria-modal="true" aria-label={title} tabIndex={-1}>
        <nav className="sheet-header">
          <h6 className="max">{title}</h6>
          <IconButton icon="close" label={closeLabel ?? t('common.closeNamed', { title })} onClick={onClose} />
        </nav>
        <div className="sheet-content">{children}</div>
      </dialog>
    </>
  );
}
