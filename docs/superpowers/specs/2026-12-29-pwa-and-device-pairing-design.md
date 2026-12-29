# PWA repair and QR device onboarding

## Part 1: what was wrong with the PWA

| Finding | Effect | Fix |
|---|---|---|
| The manifest and `index.html` name four PNG icons that do not exist. The SPA fallback answers those URLs with HTML. | Not reliably installable; blank Home Screen icon on iOS | Add the icons, a separate maskable one, and a test that every referenced icon exists |
| Two owners register the service worker: an injected script and `usePWAUpdate`. The hook only listens when nothing is registered yet. | The banner can appear on first install and does not appear for later updates; no hourly check after the first visit | One owner: `useRegisterSW` from `vite-plugin-pwa` |
| `skipWaiting` activates a new version under a running page, and the hook then hides its own banner. | Page and cache can be different versions | `registerType: 'prompt'`: a new version waits until the user accepts |
| Updates are only looked for on load and hourly. An installed app is resumed, not reloaded. | Phones can stay on an old version for days | Also check when the app returns to the foreground |
| Runtime caches duplicate the precache. | A second, stale copy of JS and CSS | Removed |
| Storage was never marked persistent. | The browser may evict the only copy of the data | Ask for persistent storage once a vault is unlocked |

Reloading locks the vault and drops an unsaved draft, so an update is never applied without a tap.

## Part 2: QR device onboarding

**Intent.** Set up a second device from the first one, without an account, a server or moving a file by hand.

**Goals.** Works offline. Moves entries, cycles and profile. A recording of the screen is no more useful than a stolen backup file.

**Non-goals.** Ongoing sync, merging into a device that already has a vault, revoking devices. This is a one-time copy, and the UI says so.

### Approaches

1. **Animated QR, sealed with the vault password (chosen).** The old device shows a stream of codes and the new one reads them with its camera. No network. Needs a camera only on the new device.
2. **One QR holding a key, data through a relay.** Quicker for large vaults, but breaks "no server communication".
3. **WebRTC, signalled by QR.** Needs scans in both directions, and fails on networks that isolate clients.

### Flow

```
Old device: Settings > Add a device      New device
1. code with the app address       ->    system camera opens Juno
                                         (iPhone/iPad: add to Home Screen first)
2. enter vault password                  Set up from another device
3. moving code                     ->    camera, progress bar
4. Done                                  enter the same password -> calendar
```

### Security

- The password is asked for again before anything is shown, so an unlocked, unattended phone does not give up its data.
- The payload is compressed, then sealed by the same Argon2id + secretbox construction as backups. A `purpose` field inside the seal stops other sealed data being accepted.
- The password is never in a code. Someone filming the screen has to guess it, so passwords below the current policy are refused.
- The new device creates its own random vault key. No vault key leaves a device.
- Contents go through `assertValidPayload` and are written in the existing create-and-fill step: a failure leaves no vault behind.

### Transport

- Frame: `JUNO1:` + base45(`id:4 | length:4 | seq:4 | chunk:290`), a version 11 code at error correction L.
- The first pass sends each chunk once. Every later frame is the XOR of a pseudorandom set of chunks, so any missed frame is made up by any later one.
- 8 frames a second (2.5 with reduced motion), about 2 KB/s. Limit 512 KB sealed; above that the UI points to a backup file.

### Dependency

`qr` (MIT/Apache-2.0, no dependencies) for encoding and decoding. `BarcodeDetector` is missing on iOS and Firefox.
