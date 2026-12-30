# Stay unlocked in the installed app

Status: approved 2026-12-30

**Intent.** Typing the password on a phone is tedious. In the installed app (PWA), Juno opens straight away unless the user locks it or turns automatic locking on.

**Goals.** Survives the phone closing the app, restarts and app updates. "Lock" really locks. Setup and device pairing do not change. People using a browser tab learn that they can install Juno.

**Non-goals.** Staying unlocked in a browser tab. A new PIN. Changes to fingerprint unlock, backups or what is encrypted.

**Must not happen.** Juno reopening by itself after "Lock". An existing user losing automatic locking without choosing to.

## Approaches

1. **Keep a usable key on the device (chosen by the user).** The only one that survives the phone closing the app. Costs protection against someone with the unlocked phone or a copy of its storage.
2. **Turn the timers off, key in memory only.** Keeps today's protection, but the password returns whenever the phone closes the app.

Limiting it to the installed app was also the user's decision.

## Behaviour

| Situation | Installed app | Browser tab |
|---|---|---|
| Idle, in the background, closed, updated | Stays unlocked | Locks as today |
| "Lock" tapped | Key deleted; password or fingerprint needed | Same, and also locks the installed app if they share storage |
| "Stay unlocked" turned off | Key deleted; today's timers apply | Not shown |
| Password changed | Stays unlocked under the new key; other open windows lock | Same as today; any kept key is deleted |

- Settings > Security, installed app only: a "Stay unlocked" switch, on for new vaults. The timer settings appear when it is off. Text: "Anyone who can open this device can open Juno. You still need your password after locking, so keep it safe."
- **Existing users** have no stored value for this setting, which counts as off. They turn it on once.
- Turning it on asks for the password first, as fingerprint unlock does.

## Detecting the installed app

`isInstalledApp()` in `src/lib/platform.ts`: `display-mode: standalone`, or `navigator.standalone` on iOS. It is checked each time the app runs.

This is a product rule, not a security boundary. On iPhone and iPad the Home Screen app has its own storage. On Android and desktop the installed app normally shares storage with the browser it was installed from: a tab will not use the kept key, but the key is in that shared storage. Someone who sets up in a tab and then installs types the password once more.

## Storage

- A new `keyStore` row, `open`: the vault key encrypted with a non-extractable WebCrypto AES-GCM key kept in the same row, plus `issuedFor`, as in the `device` row, so a stale key is never used.
- Non-extractable stops scripts from reading the wrapping key. It does not protect against a copy of the whole browser profile.
- Written after setup, pairing, restore or unlock when the app is installed and the setting is on. Never included in backups, sync files or device transfer.
- At startup in the installed app, the vault tries this row before showing the unlock screen. Missing, stale or damaged: show the unlock screen. The usual format upgrade runs after opening.
- A password change replaces or deletes the row in the same transaction. The WebCrypto work happens before the transaction, because awaiting it inside would end the transaction.

## Locking

- Automatic locking clears memory only. Tapping "Lock" clears memory at once, then deletes the row and tells other open windows to lock.
- If deleting the row fails, the user is told that Juno may open without a password next time.
- With "Stay unlocked" on, no timers or page-hide lock run. If settings cannot be read, the strict limits apply as today.

## Install suggestion

A small notice at the top of the main app, with a close button. It is shown only in a browser tab with the vault open, so setup, pairing and the unlock screen do not change.

| Where | What the notice offers |
|---|---|
| Android and desktop browsers with `beforeinstallprompt` (Chromium-based) | An "Install" button that opens the browser's own dialog. Shown only once the browser has sent the event |
| Firefox on Android | Text: open the browser menu, then Install or Add to Home screen |
| iPhone and iPad | Text only, as browsers there have no install dialog. Export a backup in Settings first, then Share > Add to Home Screen, then "Restore a backup" in the new app |
| Other browsers | Nothing |

- iPhone and iPad need the backup step because the Home Screen app cannot see the tab's vault. Before iOS 16.4, only Safari can add the app.
- The event can arrive before the vault is open and its `prompt()` works once, so it is caught at startup, kept, and dropped after use. `preventDefault()` stops the browser showing its own bar as well.
- Closing the notice hides it for good in that browser: one content-free `localStorage` flag, cleared by "Delete all data". Installing (`appinstalled`) hides it too.

Sources: [web.dev: Installation](https://web.dev/learn/pwa/installation), [web.dev: Customize install](https://web.dev/articles/customize-install), [MDN: Making PWAs installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable).

## Tests

- Vitest: opens from the kept key; not after "Lock", with a stale or damaged row, or after erasing; survives a password change; settings without the new field count as off.
- Playwright: installed app reopens unlocked after a reload and stays locked after "Lock"; a tab asks for the password after a reload. Existing reload tests run as a tab and should not change.
- Install notice, Vitest: the right version per platform, the button opens the kept prompt, closing it lasts, never shown in the installed app. The real browser dialogs need a manual check on an Android phone and an iPhone.

## Also update

`README.md`, `AGENTS.md`, the open limits in the security review, and the update banner, which says Juno will ask for the password.

## Left to the builder

File layout, names and exact wording, within the existing vault boundary: the vault does not know about the installed app or the setting; the services decide.
