# Calendar browser tests

```sh
npm ci
npx playwright install chromium  # On Linux CI: npx playwright install --with-deps chromium
npm run test:e2e
```

[Lefthook](https://lefthook.dev) runs these tests, lint and the unit tests before each `git push` (`lefthook.yml`; `npm install` sets up the hook). Pull requests do not run the browser tests on GitHub. A release does, after the merge and before it publishes.

Playwright starts Vite on `127.0.0.1:4173`. Two Chromium projects exercise a touch-enabled mobile viewport and a desktop viewport. `npm run test:e2e:ui` opens the interactive runner; `npx playwright show-report` opens the most recent report.

Tests create an isolated real vault and complete onboarding through visible controls. They use synthetic data and a fixed browser date (21 November 2026). The default time zone is `Europe/Berlin`. The onboarding tests run in `America/Los_Angeles` to catch dates shifting to the previous day. Tests do not bypass authentication, write plaintext fixtures to IndexedDB, or change production security settings.

## Coverage

- Onboarding date selection, skipping after a selection, and persistence after unlocking again.
- Setting up a second device by QR: two isolated contexts, one filming the other's screen through a replaced camera.
- Companion-first layout and useful no-cycle state.
- Month browsing, direct month/year selection, Monday alignment and leap day.
- Today anchoring while browsing other months.
- Note creation, keyboard entry, editing, deletion, reload/unlock persistence.
- Period editing from both calendar shortcuts, backdating, overlap handling and cycle changes after deletion.
- Keyboard day navigation, modal dismissal and focus restoration.
- Light/dark themes, estimated versus logged markers, and logged-day text contrast.
- 320px and tablet widths, 150%/200% text at phone width, day target geometry, marker bounds and day-sheet choice sizes.
- No requests to remote HTTP resources during the calendar flow.

Screenshots are saved under `test-results/` for manual visual review; failures also retain traces. They are not pixel-diff baselines. Browser geometry and behavior have explicit assertions. `test-results/` and `playwright-report/` are intentionally ignored by Git.

These tests do not establish usability with real users, physical-device behavior, or Firefox/WebKit compatibility. No sensitive real-world data belongs in test fixtures or screenshots.
