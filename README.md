# Juno - Private Period Tracker

A secure, privacy-focused period tracking application built with React, TypeScript, and Vite. Your data stays on your device, encrypted and secure.

## Features

- **Privacy First**: All data is encrypted and stored locally on your device
- **Offline Ready**: Works fully offline as a Progressive Web App (PWA)
- **Secure**: End-to-end encryption with password protection
- **Fast**: Instant load times with cached assets
- **Mobile Optimized**: Standalone app experience on mobile devices

## Tech Stack

- **Frontend**: React 18 with TypeScript
- **Build Tool**: Vite with HMR support
- **Styling**: BeerCSS (Material Design 3)
- **PWA**: Vite PWA Plugin with Workbox
- **Encryption**: libsodium for secure data encryption
- **Testing**: Vitest with jsdom

## Documentation

See [docs/README.md](docs/README.md) for developer guides, reviews and archived plans.

## PWA Updates

A new version downloads in the background and then waits. Nothing changes until the user taps **Update** on the banner, because the reload locks the vault and drops unsaved input. **Later** hides the banner until the app is next opened. Closing every Juno tab and window also lets a waiting version take over.

Juno looks for a new version when it opens, when it returns to the foreground, and once an hour.

- `vite.pwa.ts` holds the manifest and service worker options (`registerType: 'prompt'`).
- `src/hooks/usePWAUpdate.ts` is the only place that registers the service worker.
- Updating one tab reloads the others too.

## Adding a Device

**Settings > Data > Add a device** copies a vault to a new phone or computer using QR codes. The old device shows a moving code and the new one reads it with its camera ("Set up from another device" on the first screen). No server or network is involved.

- The codes are encrypted with the vault password, like a backup file. The new device asks for that password.
- It is a one-time copy into a device without a vault, not ongoing sync.
- On an iPhone or iPad, add Juno to the Home Screen before copying: the Home Screen app and Safari do not share data.

Design: [docs/superpowers/specs/2026-12-29-pwa-and-device-pairing-design.md](docs/superpowers/specs/2026-12-29-pwa-and-device-pairing-design.md)

## Locking and unlocking

Juno locks after 30 minutes without input, or 5 minutes in the background. Both can be changed under Settings > Security. Closing or reloading Juno always locks it, because the key is only ever held in memory.

**Unlock with fingerprint or face** (Settings > Security, off by default) avoids retyping the password. The device keeps a passkey that yields a secret once it has checked the user, and that secret opens the vault. Nothing is sent anywhere.

- Whoever can unlock the device, including with its PIN, can then open Juno.
- The password keeps working and is still needed on other devices. Changing it turns this off; turn it on again afterwards.
- It needs a passkey store that supports the WebAuthn PRF extension. Where that is missing, Juno says so and the password remains.

## Releases

[semantic-release](https://semantic-release.org) picks the version from commit messages, tags it and writes the GitHub release notes. The version appears under Settings > About.

- `develop` publishes betas: `1.0.0-beta.1`, `1.0.0-beta.2` and so on.
- `main` publishes stable versions. To promote a beta, fast-forward `main` to `develop`.
- Betas go to the live site until the first stable version. From then on they go to a separate `develop` preview address. Data belongs to a site's address, so it does not move between the two.

Pull request titles follow [Conventional Commits](https://www.conventionalcommits.org): `fix:` and `perf:` make a patch release, `feat:` a minor one, `feat!:` a major one. `docs:`, `chore:` and `test:` do not release. Use squash merges, and never edit the version in `package.json`.

Releases are off until the `JUNO_RELEASES_ENABLED` repository variable is set. See [docs/developer/DEPLOYMENT.md](docs/developer/DEPLOYMENT.md#activate-github-releases-maintainer-only).

## Deployment

For detailed deployment instructions including free cloud hosting and self-hosted options, see [DEPLOYMENT.md](docs/developer/DEPLOYMENT.md).

**Quick start:**
- **Free Cloud**: `npx vercel` (requires Vercel account)
- **Self-hosted**: See DEPLOYMENT.md for Nginx, Docker, and Apache configurations
- **Automated Deployment**: Each release is deployed to the Cloudflare Worker `juno` (static files only, see `wrangler.jsonc`) by GitHub Actions.

**Requirements:**
- HTTPS is mandatory for PWA functionality
- Service worker must not be cached by CDN/server

## Licence

[MIT](LICENSE)
