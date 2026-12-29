# Cycle companion — verification and self-review

## Result
The landing page now leads with today/cycle context and an in-context check-in action. The month is a secondary overview with a readable month heading, on-demand month/year selection, fewer visual codes and an explanatory guide. The floating action no longer covers content. BeerCSS 5 / MD3, local theme tokens, encrypted storage and prediction calculations remain in place.

## Evidence (21 November 2026)

| Check | Result |
| --- | --- |
| `npm run test:run` | 65 files, 443 tests passed |
| `npm run test:e2e -- --repeat-each=2` | 14 cases × 2 repetitions = 28 passed |
| `npm run lint` | Exit 0; 5 pre-existing react-refresh warnings |
| `npm run build` | Exit 0; existing large-chunk and stale Browserslist notices remain |
| `git diff --check` | Exit 0 |
| Changed UI file sizes | All 10 modified/new UI source files <=80 lines; largest 64 |
| New calendar CSS colours | Theme tokens only; no hardcoded colours |

Browser tests exercise real authentication, onboarding, crypto and IndexedDB. They cover saving, editing, deleting, immediate UI refresh, reload/unlock persistence, past-day versus today anchoring, month selection, Monday alignment, leap day, keyboard movement/focus return, predicted/logged markers, light/dark, 320px/phone/tablet/desktop geometry, 150%/200% text, touch-target sizes, day-sheet labels and no external HTTP requests. Today's medium-flow marker passes a 4.5:1 text-contrast assertion in both themes.

Screenshots were inspected before and after the redesign, including mobile light, desktop dark and narrow-screen dark layouts. Generated screenshots and failure traces live under ignored `test-results/`; run instructions are in `e2e/README.md`.

## Problems caught, not merely assumed
- Missing companion UI: new browser tests failed before implementation.
- Status/empty state, direct month selection and keyboard grid behavior: 12 new component tests failed before their implementations.
- BeerCSS's default `header` grid placement created unintended implicit grid columns. Browser geometry checks now assert heading order and usable mobile surface width.
- Saving through one hook instance left other records/cycles readers stale. Two real-DB tests reproduced this; observing existing encrypted-row queries fixes it without plaintext metadata or new production dependencies.
- Bottom navigation overflowed at enlarged text; day-sheet choices were below 44px at narrow width. Geometry regressions now guard responsive spacing/wrapping.

## Review
**Self-review only:** no subagent tool or Sol model selector was exposed. This is not an independent review.

Checked against the design and repository standards: component responsibilities, UI source-size limit, theme usage, no remote resources, retained day details and record editing, atomic/cancellable month selection, honest prediction wording, loading/first-use/past-estimate states, cleanup of reactive subscriptions, and scope of shared CSS changes. No unaddressed critical or important findings remain from this review.

Decisions made:
- Kept the existing feature checkout and left changes uncommitted. Integration remains the user's decision.
- Added reactive subscriptions to existing loaders because a visually improved but stale aide would be misleading. This affects other consumers of the hooks; real-DB and full-suite tests cover the change.
- Adjusted shared mobile navigation spacing because large-text overflow blocked use of the redesigned screen. No navigation destinations or routing changed.

## Limits and observations
- Browser coverage is Chromium desktop and mobile emulation, not WebKit/Firefox or physical-device testing.
- Screenshots are manually inspected artifacts, not pixel-diff baselines; tests verify structure, geometry and behavior, not whether real users find the tone helpful.
- At 320px, seven calendar columns retain at least 40px-wide / 48px-high targets; tested wider layouts retain at least 44px-wide targets. Day-sheet choices retain at least 44px width and fit their labels at the tested sizes.
- One earlier unit run concurrent with browser tests reported `DatabaseClosedError` in `SettingsPage.test.tsx` during its vault-deletion teardown. Subsequent standalone full runs passed. Unrelated settings code was not changed.
- Existing lint/build warnings were not broadened into unrelated cleanup.
