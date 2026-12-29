const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export const focusableItems = (container: HTMLElement | null) =>
  Array.from(container?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? []);

/** Keeps a Tab press inside `container`, wrapping around at either end. */
export function trapTab(event: KeyboardEvent, container: HTMLElement | null) {
  const items = focusableItems(container);
  if (items.length === 0) {
    event.preventDefault();
    container?.focus();
    return;
  }

  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  const inside = container?.contains(active) ?? false;

  if (event.shiftKey && (active === first || !inside)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || !inside)) {
    event.preventDefault();
    first.focus();
  }
}
