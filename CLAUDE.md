# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Development Commands

```bash
npm run dev          # Start Vite dev server with HMR
npm run build        # TypeScript compile + Vite production build
npm run lint         # ESLint
npm run test         # Vitest in watch mode
npm run test:run     # Vitest single run
npm run test:coverage # Vitest with coverage report
```

## Architecture Overview

Juno is a privacy-focused period tracking PWA. All user data is encrypted client-side and stored in IndexedDB—no server communication.

### Core Security Model

**Encryption Layer** (`src/lib/crypto.ts`):
- Uses libsodium (Argon2id + XSalsa20-Poly1305 via `crypto_secretbox`)
- Password → master key → vault key derivation
- Vault key held in memory only while unlocked; cleared via `sodium.memzero()` on lock
- All records, cycles, and profile data encrypted before storage
- Stored rows are `{id, nonce, ciphertext, version}` only: entry type, dates and timestamps live inside the ciphertext and must never be copied into plaintext columns or indexes (filter/sort after decryption)
- Format v3: per-item key = keyed BLAKE2b over context + full ID; plaintext padded to 256-byte blocks; v2 rows are re-encrypted on unlock
- Deletions leave content-free tombstones (records and cycles); backups and sync files are passphrase-sealed (`sealWithPassword`)
- Changing the password rotates the vault key and re-encrypts every row; other tabs are told to lock via `src/lib/vaultEvents.ts`
- No remote resources: the avatar is an embedded `data:` image, and CSP `img-src` has no `https:`
- See `docs/reviews/SECURITY_REVIEW_2026-11-10.md` for the latest audit and open items

**Database** (`src/lib/db.ts`):
- Dexie wrapper over IndexedDB (database name: `JunoVault`)
- Tables: `records`, `keyStore`, `settings`, `userProfile`, `cycles`
- Encrypted wrappers: `EncryptedRecord`, `EncryptedCycleData`, `EncryptedUserProfile`
- Includes migration logic from legacy `HealthVault` database

### Application Flow

1. `AuthProvider` initializes crypto and checks vault existence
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

- **Contexts**: `AuthContext` manages vault state and session timeout
- **Hooks**: `useProfile`, `useCycles`, `useRecords`, `usePredictions`, `usePWAUpdate`
- **Pages**: Calendar (default), Insights, History, Settings, Profile
- **Components**: Calendar grid, logging forms (Period, Mood, Symptom, Intimacy, Note), common pickers

### UI: Material Design 3 via BeerCSS

- BeerCSS 5 is the only styling layer (no Tailwind, no `lucide-react`); only its CSS is imported, not its JS
- `src/components/ui/` holds the props-only core components (Button, TextField, BottomSheet, List, ...), each with a `*.snapshot.test.tsx`; screens compose these rather than styling raw elements
- Icons are Material Symbols ligatures via `<Icon name="..." />`; the font is bundled locally and `vite.beerFonts.ts` strips BeerCSS's CDN fallback (no remote resources)
- Colours come only from the MD3 tokens in `src/styles/theme.css` (rose-seeded, light/dark via a class on `<body>`); never hard-code a colour
- App-specific CSS lives in `src/styles/*.css`, imported from `main.tsx`
- UI files (components, pages) stay at 80 lines or fewer; split into small, semantically named pieces. Tests and CSS may be longer

### PWA Configuration

Options live in `vite.pwa.ts` (`vite-plugin-pwa`):
- `registerType: 'prompt'`: a new version waits until the user accepts it in `UpdateNotification`. Do not add `skipWaiting`; the reload locks the vault and drops drafts
- `src/hooks/usePWAUpdate.ts` is the only place that registers the service worker; it also checks for updates hourly and when the app returns to the foreground
- The precache holds the whole app; no runtime caching

### Device Onboarding by QR (`src/lib/transfer/`)

- Settings > Add a device shows an animated QR stream; "Set up from another device" on the first screen scans it. One-time copy, no network
- `deviceTransfer.ts` seals the compressed payload under the vault password, which is asked for again first; the password is never in a code
- `frames.ts` + `fountain.ts` define the wire format (`JUNO1:` prefix). Changing the block size, header or PRNG breaks pairing between app versions: bump the prefix
- UI: `src/components/devices/` (sender), `src/components/unlock/Pair*` and `CodeScanner` (receiver)

### Testing

- Vitest with jsdom environment
- `fake-indexeddb` for IndexedDB mocking
- Setup file: `src/test/setup.ts`
- Coverage thresholds: 60% lines/functions/statements, 50% branches
