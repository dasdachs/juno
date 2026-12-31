# Juno

Juno is a privacy-focused period tracking PWA. All user data is encrypted client-side and stored in IndexedDB—no server communication.

## Core Security Model

**Vault boundary** (`src/vault/`):

- The rest of the app imports only from `src/vault` (its `index.ts`); ESLint rejects deep imports, and direct use of libsodium or Dexie outside it
- `primitives.ts` is pure (no storage or key state); `session.ts` holds the vault key; `tombstones.ts`, `db.ts` and `events.ts` complete it
- The vault imports only `types`, `logger` and `dateFormat` from `src/lib`. Backup, sync, transfer and period history stay in `src/lib` and use the public API

**Encryption Layer** (`src/vault/primitives.ts`, `src/vault/session.ts`):

- Uses libsodium (Argon2id + XSalsa20-Poly1305 via `crypto_secretbox`)
- Password → master key → vault key derivation
- Vault key held in memory only while unlocked; cleared via `sodium.memzero()` on lock. The one exception is staying unlocked, below
- All records, cycles, and profile data encrypted before storage
- Stored rows are `{id, nonce, ciphertext, version}` only: entry type, dates and timestamps live inside the ciphertext and must never be copied into plaintext columns or indexes (filter/sort after decryption)
- Format v3: per-item key = keyed BLAKE2b over context + full ID; plaintext padded to 256-byte blocks; v2 rows are re-encrypted on unlock
- One damaged row must never block writes or erase data: read tables with `readRows`; period history keeps cycles whose logs are unreadable. Transactions that rebuild it include `keyStore`, for the stale-key check
- Deletions leave content-free tombstones (records and cycles); backups and sync files are passphrase-sealed (`sealWithPassword`)
- Biometric unlock (opt-in): `keyStore` row `device` holds the vault key wrapped under a passkey's PRF secret (`src/lib/passkey.ts`). A password change deletes it. Turning it on asks for the password first
- Stay unlocked (installed app only, on for new vaults): `keyStore` row `open` holds the vault key wrapped by a non-extractable WebCrypto key (`src/vault/openKey.ts`). `stayUnlockedService` decides when; the vault does not know about the setting or the installed app. The user's Lock deletes the row and locks every window; automatic locking clears memory only
- Changing the password rotates the vault key and re-encrypts every row; other tabs are told to lock via `src/vault/events.ts`
- No remote resources: the avatar is an embedded `data:` image, and CSP `img-src` has no `https:`
- See `docs/reviews/SECURITY_REVIEW_2026-11-10.md` for the latest audit and open items

**Database** (`src/vault/db.ts`):

- Dexie wrapper over IndexedDB (database name: `JunoVault`)
- Tables: `records`, `keyStore`, `settings`, `userProfile`, `cycles`
- Encrypted wrappers: `EncryptedRecord`, `EncryptedCycleData`, `EncryptedUserProfile`
- Includes migration logic from legacy `HealthVault` database

### Services and dependency injection (`src/services/`)

- `types.ts` defines one interface per service (vault, biometrics, stayUnlocked, install, settings, records, cycles, profile, backup, transfer, sync); `encrypted/` implements them on the vault
- `main.tsx` calls `createServices()` and passes the result to `<App services={...}>`; `App.tsx` composes every provider and gives it what it needs as props
- Components and hooks call `useServices()`. ESLint rejects imports of the vault, storage modules or implementations from UI code (type-only imports are fine)
- Pure code (predictions, `calendarMonth`, date formats, password policy) stays plain functions, imported directly
- Errors the UI tells apart live in `src/lib/errors.ts`

### Application Flow

1. `VaultProvider` initializes crypto and checks vault existence
2. `UnlockScreen` handles vault creation or password unlock
3. `OnboardingCheck` ensures profile setup before main app access
4. Main app renders within `Layout` with bottom navigation

### Data Types (`src/lib/types.ts`)

Record types: `period`, `intimacy`, `symptom`, `mood`, `note`

Each record stores encrypted JSON containing typed data (`PeriodData`, `IntimacyData`, etc.) with `HealthRecord` as the base interface.

### Prediction Engine (`src/lib/predictions.ts`)

- Weighted moving average of last 6-12 cycles with recency bias
- Confidence levels (low/medium/high) based on cycle count and standard deviation
- Exports: `predictNextCycle()`, `getCurrentCycleDay()`, `getDaysUntilNextPeriod()`

### Key React Patterns

- **Contexts**: `VaultContext` holds vault state; `autoLock.ts` locks it, by the clock because phones suspend timers
- **Hooks**: `useProfile`, `useCycles`, `useRecords`, `usePredictions`, `usePWAUpdate`
- **Pages**: Calendar (default), Insights, History, Settings, Profile
- **Components**: Calendar grid, logging forms (Period, Mood, Symptom, Intimacy, Note), common pickers

### UI: Material Design 3 via BeerCSS

- BeerCSS 5 is the only styling layer (no Tailwind, no `lucide-react`); only its CSS is imported, not its JS
- `src/components/ui/` holds the props-only core components (Button, TextField, CenteredSheet, List, ...); screens compose these rather than styling raw elements
- Icons are Material Symbols ligatures via `<Icon name="..." />`; the font is bundled locally and `vite.beerFonts.ts` strips BeerCSS's CDN fallback (no remote resources)
- Colours come only from the MD3 tokens in `src/styles/theme.css` (rose-seeded, light/dark via a class on `<body>`); never hard-code a colour
- App-specific CSS lives in `src/styles/*.css`, imported from `main.tsx`
- Components, pages, hooks and contexts stay at 80 lines or fewer (ESLint `max-lines`); split into small, semantically named pieces. Tests and CSS may be longer

### Texts and Languages (`src/i18n/`)

- i18next with react-i18next. All user-visible text is in `public/locales/en/translation.json`, never in code; its keys are typed, so an unknown key fails `tsc`
- `loadTranslations()` fetches the file before the first render (same origin, precached by the service worker). English is the default, the fallback and for now the only language
- Components use `useTranslation()`. Hooks' event handlers, `src/lib` and services use `import { t } from 'i18next'`, called when the text is needed and never at module level, where nothing is loaded yet
- Write whole sentences per case instead of joining translated words; use `count` for plurals and `<Trans>` for markup inside a sentence
- The vault stays free of i18n: its errors are internal and in English, as are log messages
- To add a language: add `public/locales/<code>/translation.json` and its date-fns locale (from `date-fns/locale/<code>`; the `date-fns/locale` index loads all of them) in `src/i18n/index.ts`. There is no language setting yet
- Tests load the real English file in `src/test/setup.ts`

### PWA Configuration

Options live in `vite.pwa.ts` (`vite-plugin-pwa`):

- `registerType: 'prompt'`: a new version waits until the user accepts it in `UpdateNotification`. Do not add `skipWaiting`; the reload drops drafts and may lock the vault
- `src/hooks/usePWAUpdate.ts` is the only place that registers the service worker; it also checks for updates hourly and when the app returns to the foreground
- `src/services/installService.ts` knows how Juno can be installed from this browser; `InstallNotice` shows it. It is created at startup because browsers announce their dialog early. Browser and OS checks live in `src/lib/platform.ts` and take the window, for tests
- The precache holds the whole app, including `locales/**/*.json`; no runtime caching

### Device Onboarding by QR (`src/lib/transfer/`)

- Settings > Add a device shows an animated QR stream; "Set up from another device" on the first screen scans it. One-time copy, no network
- `deviceTransfer.ts` seals the compressed payload under the vault password, which is asked for again first; the password is never in a code
- `frames.ts` + `fountain.ts` define the wire format (`JUNO1:` prefix). Changing the block size, header or PRNG breaks pairing between app versions: bump the prefix
- UI: `src/components/devices/` (sender), `src/components/unlock/Pair*` and `CodeScanner` (receiver)

### Testing

- Keep the suite small: one test per guarantee, at the highest level that is still fast. Playwright (`e2e/`) proves user flows; Vitest proves encryption, data rules, locking and failure handling
- UI tests pass fake services through the providers instead of mocking our modules; service tests run on real crypto and fake-indexeddb
- Vitest with jsdom environment
- `fake-indexeddb` for IndexedDB mocking
- Setup file: `src/test/setup.ts`
- Coverage thresholds: 60% lines/functions/statements, 50% branches
