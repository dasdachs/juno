import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

const vaultOnlyPackages = ['libsodium-wrappers-sumo', 'dexie'].map((name) => ({
  name,
  message: 'Only src/vault may use this. Import what you need from src/vault.',
}))

const vaultInternals = {
  regex: '(^|/)vault/.+',
  message: 'Import from src/vault (its index), not from a file inside it.',
}

// The vault may know the stored data types and two small helpers, nothing else.
const appCode = {
  regex: '^\\.\\./(?!lib/(types|logger|dateFormat)$)',
  message: 'The vault must not depend on the rest of the app.',
}

// The UI reaches storage through the services from useServices(). Types are fine.
const storageModules = [
  '(^|/)vault(/index)?$',
  '(^|/)encrypted(/|$)',
  '(^|/)createServices$',
  '(^|/)lib/(exportImport|periodHistory|transfer/deviceTransfer)$',
  '(^|/)lib/sync(/|$)',
].map((regex) => ({
  regex,
  allowTypeImports: true,
  message: 'UI code gets this from useServices().',
}))

export default tseslint.config(
  { ignores: ['dist', 'test-results', 'playwright-report'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
    },
  },
  // The vault boundary. Each file matches one of these blocks: a later match
  // would replace the rule's options, not add to them.
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/vault/**', 'src/**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        paths: vaultOnlyPackages,
        patterns: [vaultInternals],
      }],
    },
  },
  {
    // Tests may build raw ciphertexts, but still go through the public API.
    files: ['src/**/*.test.{ts,tsx}'],
    ignores: ['src/vault/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: [vaultInternals] }] },
  },
  {
    files: ['src/vault/**/*.ts'],
    ignores: ['src/vault/primitives.ts', 'src/vault/**/*.test.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [appCode] }] },
  },
  {
    files: ['src/vault/primitives.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          regex: '^(\\.|dexie)',
          message: 'Primitives stay pure: no storage, vault state or app imports.',
        }],
      }],
    },
  },
  // A different rule name from the blocks above, so it adds to them.
  {
    files: ['src/{components,hooks,pages,contexts}/**/*.{ts,tsx}', 'src/App.tsx'],
    ignores: ['**/*.test.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-restricted-imports': ['error', { patterns: storageModules }],
      'max-lines': ['error', 80],
    },
  },
)
