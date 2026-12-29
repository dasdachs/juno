# Cycle Companion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the calendar landing page into a supportive today-first aide with an unobtrusive month overview.

**Architecture:** Keep the existing CalendarPage sheet/form orchestration. Calendar composes a CycleStatus companion and a separate MonthOverview, using the existing profile, records and predictions hooks. Presentational components consume existing encrypted-vault data through hooks; no persistence or prediction changes.

**Tech Stack:** React, TypeScript, BeerCSS 5 / MD3, Vitest, Playwright (dev only).

**Spec:** `docs/superpowers/specs/2026-11-21-cycle-companion-design.md`

## Global Constraints
- BeerCSS 5 and MD3 remain the only UI/design system.
- UI source files stay at 80 lines or fewer.
- No new production dependencies or external resources.
- No encryption, storage, prediction algorithm or onboarding behavior changes.
- No delegation capability: inline execution and explicit self-review.

## Review Focus
- A past estimate must not become a negative countdown or an alarming overdue claim (Task 2 status tests).
- Browsing another month must not move today's check-in date (Task 3 E2E persistence test).
- A year outside the default picker range remains selectable (Task 2 header test).
- Small screens and larger text must not clip dates or hide actions behind navigation (Task 3 browser geometry tests).
- Logged flow and estimated flow must remain distinct in both themes and accessible names (Tasks 2–3).

---

### Task 1: Real-browser harness and baseline
**Files:** Create `playwright.config.ts`, `e2e/helpers.ts`, `e2e/calendar.spec.ts`; modify `package.json`, lockfile and `.gitignore`.
**Interfaces:** `createVault(page, { lastPeriod?, monday? })` completes real onboarding at fixed local date 2026-11-21. Browser tests consume visible controls, not app-internal state.
- [x] Add Playwright dev dependency, Chromium projects for mobile and desktop, a Vite web server and ignored browser artifacts.
- [x] Write a baseline test that creates a vault, browses a month and opens a day; run it against the unchanged UI and capture baseline screenshots.
- [x] Add a failing companion-first test: the heading/check-in action must be visible before the month, and the check-in opens the real logging sheet. Run it and confirm the missing UI is the failure.

### Task 2: Companion and quieter month
**Files:** Modify `CalendarPage.tsx`, `Calendar.tsx`, `CycleStatus.tsx`, `CalendarHeader.tsx`, `CalendarGrid.tsx`, `CalendarDay.tsx`, `CalendarLegend.tsx`, `useCalendarMonth.ts`, `src/main.tsx`, `src/styles/app.css`; create `MonthOverview.tsx`, `MonthPicker.tsx`, `src/styles/calendar.css` and focused `*.test.tsx` calendar tests.
**Interfaces:** `Calendar({onDaySelect, onCheckIn})`; `CycleStatus` receives today's cycle/record/loading context and `onCheckIn`/`onViewToday` actions. `MonthOverview` owns month navigation and consumes `getMonthData`, records and weekStartsOn. `useCalendarMonth` exposes atomic `goToMonth(year, month)`. `MonthPicker` calls `onSelect(year, month)` only on confirmation.
- [x] Write and run failing status tests for first use, zero/one/many days, low confidence, negative estimates, recorded period and loading.
- [x] Implement the companion card, page heading and in-context check-in action; remove the redundant calendar FAB.
- [x] Write and run failing tests for atomic month/year confirmation/cancellation and out-of-range years; implement the month heading and picker.
- [x] Write and run failing grid tests for trailing-week trimming and arrow/Home/End focus; implement compact days without losing accessible detail.
- [x] Implement the compact key and explanatory sheet; use scoped token-only CSS for responsive surfaces and clear day states.
- [x] Run focused tests, full Vitest suite and the companion E2E test; expected all pass. Inspect screenshots, not only selectors.

### Task 3: Browser-verified flows and final review
**Files:** Extend `e2e/calendar.spec.ts` and add focused E2E files if useful. Update execution record below with evidence.
**Interfaces:** The real app's accessible labels and visible dialogs, backed by actual encrypted IndexedDB.
- [x] Test past-month browsing followed by today's logging, selected-day logging/editing, reload/unlock persistence and Monday alignment.
- [x] Test keyboard day navigation and dialog focus return, direct month selection, guide dismissal, mobile/desktop layout, 320px width, larger text and dark mode. Inspect screenshots at representative sizes.
- [x] Run `npm run test:run`, `npm run test:e2e`, `npm run lint`, `npm run build` and `git diff --check`; expected exit 0.
- [x] Perform a separate standards/spec self-review, including <=80-line UI files and no hardcoded colours or external resources. Address important findings with regression tests.
- [x] Record results and limitations. Leave changes uncommitted for review.

## Execution record
- Baseline: 62 Vitest files, 429 tests passed (2026-11-21).
- Decision: work in the existing clean `cloudflare-deplyoment` feature checkout; no worktree consent or subagent tool is available.
- Decision: the user explicitly delegated further design decisions; proceed without another approval round.
- Browser baseline: 2 navigation/onboarding tests passed; 2 companion-first tests failed on the missing UI before implementation.
- Unit red/green: 7 companion cases, 3 month-picker cases and 2 compact-grid/keyboard cases failed before implementation and passed afterward.
- Browser geometry caught BeerCSS's implicit header grid area and inherited styling; added assertions for heading order and full-width mobile surfaces before fixing.
- Scope adjustment justified by E2E: separate records/cycles hook instances stayed stale after saves. Added failing real-DB reader tests, then Dexie liveQuery subscriptions to existing loaders. Storage/encryption and prediction calculations are unchanged.
- Responsive regression tests caught bottom-nav overflow at larger text and sub-44px day-sheet choices; fixed nav spacing and wrapping type tiles.
- Final verification: 65 Vitest files / 443 tests passed; 14 browser cases repeated twice / 28 runs passed; lint exit 0 (5 existing warnings); production build and git diff --check exit 0.
- One earlier concurrent unit/browser run reported DatabaseClosedError during SettingsPage.test.tsx's vault-deletion teardown. Subsequent standalone full runs passed. No unrelated settings changes were made.
- Final review: self-review only, no subagent tool. No unaddressed important findings. Review/limitations: docs/superpowers/specs/2026-11-21-cycle-companion-verification.md.
