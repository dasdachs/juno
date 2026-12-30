import { expect, it, vi } from 'vitest';
import { createInstallService } from './installService';
import type { InstallOption } from './types';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)';
const ANDROID = 'Mozilla/5.0 (Android 15; Mobile; rv:140.0) Gecko/140.0 Firefox/140.0';
const DESKTOP = 'Mozilla/5.0 (X11; Linux x86_64)';

/** Just enough of a window. */
function browser({ userAgent = DESKTOP, installed = false, chromium = false } = {}) {
  const stored = new Map<string, string>();
  return Object.assign(new EventTarget(), {
    navigator: { userAgent, maxTouchPoints: 0 },
    matchMedia: () => ({ matches: installed }),
    localStorage: {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => void stored.set(key, value),
    },
    ...(chromium && { onbeforeinstallprompt: null }),
  }) as unknown as Window;
}

function start(from: Window) {
  const service = createInstallService(from);
  let option: InstallOption | undefined;
  service.observe((next) => (option = next));
  return { service, option: () => option };
}

function offerDialog(to: Window) {
  const prompt = vi.fn().mockResolvedValue(undefined);
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt });
  to.dispatchEvent(event);
  return { event, prompt };
}

it.each([
  ['iPhone', { userAgent: IPHONE }, 'ios-share'],
  ['Firefox on Android', { userAgent: ANDROID }, 'browser-menu'],
  ['Chrome on Android, before its dialog is ready', { userAgent: ANDROID, chromium: true }, 'none'],
  ['other browsers', {}, 'none'],
  ['the installed app', { userAgent: IPHONE, installed: true }, 'none'],
] as const)('knows how to install on %s', (_case, options, expected) => {
  expect(start(browser(options)).option()).toBe(expected);
});

it("opens the browser's dialog once, in place of the browser's own suggestion", async () => {
  const from = browser({ userAgent: ANDROID, chromium: true });
  const { service, option } = start(from);
  const { event, prompt } = offerDialog(from);
  expect(event.defaultPrevented).toBe(true);
  expect(option()).toBe('dialog');

  await service.install();
  await service.install();
  expect(prompt).toHaveBeenCalledOnce();
  expect(option()).toBe('none');
});

it('stops suggesting once installed, or for good once dismissed', () => {
  const installedFrom = browser({ userAgent: IPHONE });
  const first = start(installedFrom);
  installedFrom.dispatchEvent(new Event('appinstalled'));
  expect(first.option()).toBe('none');

  const from = browser({ userAgent: IPHONE });
  const { service, option } = start(from);
  service.dismiss();
  offerDialog(from);
  expect(option()).toBe('none');
  expect(start(from).option()).toBe('none');
});
