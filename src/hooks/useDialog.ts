import { useEffect, useRef } from 'react';
import { registerDialog } from '../lib/dialogHistory';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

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

    const focusableItems = () =>
      Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? []
      );

    // Move focus into the dialog so keyboard and screen reader users land here.
    const items = focusableItems();
    const requested = items.find(item => item.dataset.focusKey && item.dataset.focusKey === initialFocusRef.current);
    (requested ?? items[0] ?? dialogRef.current)?.focus();
    const unregister = registerDialog(() => onCloseRef.current());

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== 'Tab') return;

      const items = focusableItems();
      if (items.length === 0) {
        event.preventDefault();
        dialogRef.current?.focus();
        return;
      }

      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const insideDialog = dialogRef.current?.contains(active) ?? false;

      if (event.shiftKey && (active === first || !insideDialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !insideDialog)) {
        event.preventDefault();
        first.focus();
      }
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
