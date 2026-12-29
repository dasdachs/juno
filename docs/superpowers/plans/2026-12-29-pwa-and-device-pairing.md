# Plan: PWA repair and QR device onboarding

Design: [2026-12-29-pwa-and-device-pairing-design.md](../specs/2026-12-29-pwa-and-device-pairing-design.md)

1. **PWA assets and config.** Icons in `public/`; options in `vite.pwa.ts`; test that referenced icons exist with the stated size.
2. **Updates.** `usePWAUpdate` on `useRegisterSW`; foreground and hourly checks; banner with Later / Reload; persistent storage.
3. **Crypto.** Byte variants of the password seal; `verifyPassword`.
4. **Transport** (`src/lib/transfer/`). base45, fountain code, frames. Tests: round trip, 30% loss, late start, foreign codes, restarted sender.
5. **Payload** (`deviceTransfer.ts`). Tests: round trip, wrong password, weak password, wrong purpose, size limit.
6. **Sender UI.** Settings > Add a device.
7. **Receiver UI.** "Set up from another device" on the first screen.
8. **Verify.** Unit tests, lint, types; Playwright transfer between two isolated browser contexts; a real build upgraded to a second build; offline start.
9. **Docs.** README, DEPLOYMENT, CLAUDE.md.
