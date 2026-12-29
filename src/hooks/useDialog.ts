import { useEffect, useRef } from 'react';
import { registerDialog } from '../lib/dialogHistory';
import { focusableItems, trapTab } from './focusTrap';

/**
 * Modal dialog behaviour shared by every sheet: Escape or Back to close, focus moved
 * into the dialog and trapped there, body scroll locked, and focus returned to
 * whatever was focused before it opened.
 *
 * `initialFocus` names the `data-focus-key` to focus on opening, when present.
 *
 * Attach the returned ref to the dialog element.
 */
export function useDialog<T extends HTMLElement = HTMLDivElement>(
  isOpen: boolean,
  onClose: () => void,
  initialFocus?: string
) {
  const dialogRef = useRef<T>(null);
  // Read through a ref so a new callback on each render is not mistaken for
  // the dialog closing and reopening, which would steal focus mid-typing.
  const onCloseRef = useRef(onClose);
  const initialFocusRef = useRef(initialFocus);
  useEffect(() => {
    onCloseRef.current = onClose;
    initialFocusRef.current = initialFocus;
  }, [onClose, initialFocus]);

  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Move focus into the dialog so keyboard and screen reader users land here.
    const items = focusableItems(dialogRef.current);
    const requested = items.find(item => item.dataset.focusKey && item.dataset.focusKey === initialFocusRef.current);
    (requested ?? items[0] ?? dialogRef.current)?.focus();
    const unregister = registerDialog(() => onCloseRef.current());

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key === 'Tab') trapTab(event, dialogRef.current);
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      unregister();
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [isOpen]);

  return dialogRef;
}
