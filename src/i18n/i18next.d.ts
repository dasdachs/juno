import 'i18next';
import type translation from '../../public/locales/en/translation.json';

// Makes an unknown key a type error. English defines the keys.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: typeof translation };
  }
}
