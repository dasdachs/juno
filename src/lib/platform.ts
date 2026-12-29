/**
 * An iPhone or iPad browser tab, as opposed to the Home Screen app. The two
 * have separate storage, and the tab's is erased after a week without a visit.
 */
export function isIosBrowserTab(): boolean {
  const isIos =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return isIos && !window.matchMedia('(display-mode: standalone)').matches;
}
