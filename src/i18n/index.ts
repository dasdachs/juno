import type { Locale } from 'date-fns';
import { enUS } from 'date-fns/locale/en-US';
// Not from the index: every test file loads this module, and the index is slow to load
import { setDefaultOptions } from 'date-fns/setDefaultOptions';
import i18next, { type InitOptions } from 'i18next';
import HttpBackend from 'i18next-http-backend';
import { initReactI18next } from 'react-i18next';

// Texts live in public/locales/<language>/translation.json. They are fetched
// from Juno's own origin and are part of the service worker's precache, so the
// app stays usable offline. To add a language, add its JSON file and a line here.

export const DEFAULT_LANGUAGE = 'en';

/** Every supported language, with the locale that names its months and weekdays. */
const DATE_LOCALES: Record<string, Locale> = { en: enUS };

export const i18nOptions = {
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: Object.keys(DATE_LOCALES),
  // React escapes what it renders
  interpolation: { escapeValue: false },
} satisfies InitOptions;

i18next.on('languageChanged', (language) => {
  document.documentElement.lang = language;
  setDefaultOptions({ locale: DATE_LOCALES[language] });
});

/** Call before the first render. Rejects if the texts could not be fetched. */
export async function loadTranslations(): Promise<void> {
  await i18next
    .use(HttpBackend)
    .use(initReactI18next)
    .init({ ...i18nOptions, backend: { loadPath: '/locales/{{lng}}/{{ns}}.json' } });

  // init() resolves even when loading failed; the app would show bare keys
  if (!i18next.hasResourceBundle(DEFAULT_LANGUAGE, 'translation')) {
    throw new Error('Translations could not be loaded');
  }
}
