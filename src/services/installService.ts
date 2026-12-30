import { isAndroid, isInstalledApp, isIos } from '../lib/platform';
import type { InstallOption, InstallService } from './types';

const DISMISSED_KEY = 'juno-install-dismissed';

/** Chromium only, so TypeScript does not know it. `prompt` works once. */
interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
}

function readDismissed(browser: Window): boolean {
  try {
    return browser.localStorage.getItem(DISMISSED_KEY) !== null;
  } catch {
    return false;
  }
}

/** Create it at startup: the browser offers its dialog early, and only once. */
export function createInstallService(browser: Window = window): InstallService {
  const listeners = new Set<(option: InstallOption) => void>();
  let promptEvent: InstallPromptEvent | null = null;
  let isDone = isInstalledApp(browser) || readDismissed(browser);

  const currentOption = (): InstallOption => {
    if (isDone) return 'none';
    if (promptEvent) return 'dialog';
    if (isIos(browser)) return 'ios-share';
    // Chromium has a dialog, and says when it is ready
    if (isAndroid(browser) && !('onbeforeinstallprompt' in browser)) return 'browser-menu';
    return 'none';
  };
  const notify = () => listeners.forEach((listener) => listener(currentOption()));
  const finish = () => {
    isDone = true;
    notify();
  };

  browser.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); // no second suggestion from the browser itself
    promptEvent = event as InstallPromptEvent;
    notify();
  });
  browser.addEventListener('appinstalled', finish);

  return {
    observe(onOption) {
      listeners.add(onOption);
      onOption(currentOption());
      return () => listeners.delete(onOption);
    },

    async install() {
      const event = promptEvent;
      promptEvent = null;
      notify();
      await event?.prompt();
    },

    dismiss() {
      try {
        browser.localStorage.setItem(DISMISSED_KEY, '1');
      } catch {
        // Storage unavailable: hidden until the next visit
      }
      finish();
    },
  };
}
