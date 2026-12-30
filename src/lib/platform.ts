// What the browser says about itself. Each function takes the window, so tests
// can pass a plain object.

type Browser = Pick<Window, 'matchMedia'> & {
  navigator: Pick<Navigator, 'userAgent' | 'maxTouchPoints'> & { standalone?: boolean };
};

export function isIos({ navigator }: Browser = window): boolean {
  return (
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  );
}

export function isAndroid({ navigator }: Browser = window): boolean {
  return /Android/.test(navigator.userAgent);
}

/** Opened from its own icon, as opposed to a browser tab. */
export function isInstalledApp(browser: Browser = window): boolean {
  return (
    browser.matchMedia('(display-mode: standalone)').matches || browser.navigator.standalone === true
  );
}

/**
 * An iPhone or iPad browser tab, as opposed to the Home Screen app. The two
 * have separate storage, and the tab's is erased after a week without a visit.
 */
export function isIosBrowserTab(): boolean {
  return isIos() && !isInstalledApp();
}
