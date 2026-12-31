import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { vi } from 'vitest';
import { i18nOptions } from '../i18n';

// The real English texts, read from disk because there is no server to fetch them from
const english = resolve(__dirname, '../../public/locales/en/translation.json');
void i18next.use(initReactI18next).init({
  ...i18nOptions,
  initAsync: false,
  resources: { en: { translation: JSON.parse(readFileSync(english, 'utf8')) } },
});

// Mock crypto.getRandomValues for generateId()
if (typeof globalThis.crypto === 'undefined') {
  Object.defineProperty(globalThis, 'crypto', {
    value: {
      getRandomValues: (arr: Uint8Array) => {
        for (let i = 0; i < arr.length; i++) {
          arr[i] = Math.floor(Math.random() * 256);
        }
        return arr;
      },
    },
  });
}

// Mock window.matchMedia for component tests
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});
