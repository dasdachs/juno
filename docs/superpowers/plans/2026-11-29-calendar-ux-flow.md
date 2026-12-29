# Calendar UX Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** Proposal for review; do not implement until approved.

**Goal:** Let people log or correct their period without duplicating it, and keep them on the date they are working on.

**Architecture:** Calendar owns navigation between companion, picker, date sheet and form; the month stays mounted. Resolve actions from live decrypted records for the target local date. Reuse the existing forms and MD3 sheet primitives.

**Tech Stack:** React, TypeScript, BeerCSS 5, Dexie, Vitest, Playwright.

**Spec:** [Calendar UX review and proposed direction](../specs/2026-11-29-calendar-ux-review.md), particularly “Proposed behavior.”

## Global Constraints

- Keep the companion-first layout, existing month and History navigation, keyboard day movement, week-start choice and period date-range entry.
- Use BeerCSS 5, MD3 tokens, existing UI primitives and local assets only; UI source files remain at most 80 lines.
- No new production dependencies, analytics, remote resources, prediction algorithm changes, onboarding changes, fertility claims or new plaintext data/metadata in storage.
- Do not change encryption, record format or sync/import conflict handling. Future-date eligibility does not change.

## Review Focus

- Cancel in a historical form after browsing far from today → same date sheet, same browsed month and focus on the originating action (Task 1).
- Confirm Delete removes a focused row → focus falls back inside the date sheet; closing it returns to the day trigger (Task 1).
- Cycle-card shortcut used while an older month is visible → the form still targets today (Task 2).
- Imported duplicate period records and mixed logged/unlogged ranges → no implicit overwrite or partial conflicting write (Task 2).
- Estimated date contains a non-period entry → the note is visible but the period remains explicitly estimated (Task 3).

---

### Task 1: Keep the selected date across form navigation

**Files:** `src/pages/CalendarPage.tsx`, new `src/components/calendar/useCalendarFlow.ts`, `src/components/calendar/{Calendar,DayDetailSheet}.tsx`, `src/components/logging/LogFormHost.tsx`, `useLogSubmit.ts`, `usePeriodLogForm.ts` and the five `*LogForm.tsx` components as needed to pass form outcomes; `e2e/calendar-flows.spec.ts`, `e2e/calendar-accessibility.spec.ts`, `src/pages/CalendarPage.integration.test.tsx`.

**Interfaces:** Keep `ActiveLog` from `src/components/logging/activeLog.ts`. Extend `LogFormHostProps` and each form's shared props with `onComplete?: () => void` (successful save or delete); `onClose: () => void` is dismissal. If `onComplete` is absent, successful persistence still calls `onClose`, preserving History. `useCalendarFlow()` owns exactly one active route and remembers where to hand focus back; Calendar shares a live date lookup with the page using the existing `getMonthData` data source.

- [ ] **Test the behavior.** Add `returns to the same historical date after cancel, save and delete`: browse February 2024, open February 29, activate **Log Note**, Escape, and assert the date sheet and originating action have focus as appropriate (`toBeVisible` for sheet, `toBeFocused` for action). Save a note and assert the open date sheet shows the new edit row. Open it, confirm Delete, then assert the row is gone, focus is on the sheet's close button, and closing restores focus to February 29. Add `returns to the today picker on dismiss but not after a save`: dismiss via the form close button, assert the picker and its originating category; save via a second form and assert no dialog, updated count and focus on **Check in today**. Update existing cases that expected the date sheet to disappear after save/delete; assert there is never more than one active dialog at a time.
- [ ] **Run red.** `npm run test:e2e -- --project=mobile e2e/calendar-flows.spec.ts e2e/calendar-accessibility.spec.ts`. Expect the new return-to-date and return-to-picker assertions to fail.
- [ ] **Implement route/return.** Store the origin surface, target timestamp and initiating control (or its stable identity). Derive day flags and entries when the date sheet is rendered rather than keeping its pre-edit `DayData` snapshot. Date-origin forms return to the same date for every outcome; quick-picker forms return to the picker only on dismissal; direct companion forms return to their trigger. Restore focus to the originating control if present, otherwise the sheet close control or **View today** for a vanished companion trigger. Keep the shared dialog primitive unless testing shows a general defect. Do not add nested active dialogs.
- [ ] **Run green.** Repeat the mobile E2E command and run `npm run test:run -- src/pages/CalendarPage.integration.test.tsx src/components/logging`. Expect all targeted cases to pass, including History's unchanged default form-completion behavior where tested.
- [ ] **Review the task diff** before proceeding; leave uncommitted unless requested.

### Task 2: Make period tracking direct and prevent accidental duplicate adds

**Files:** New `src/components/calendar/periodAction.ts` and `periodAction.test.ts`; `src/pages/CalendarPage.tsx`, `src/components/calendar/{Calendar,CycleStatus,DayDetailSheet,RecordTypeTiles}.tsx`, `src/components/logging/{QuickLogSheet,PeriodLogForm}.tsx`, `src/components/logging/usePeriodSave.ts` and `usePeriodLogForm.ts`, `src/components/logging/PeriodLogForm.test.tsx`, `e2e/calendar-flows.spec.ts`.

**Interfaces:** `resolvePeriodAction(records: readonly HealthRecord[], date: number): PeriodAction` where `PeriodAction` is `{ kind: 'log' } | { kind: 'edit'; record: HealthRecord } | { kind: 'view' }`. Compare normalized local dates using the existing `startOfDay`. `findPeriodOverlap(records: readonly HealthRecord[], dates: readonly number[]): number | null` returns the first conflicting local-day timestamp in input order. Both ignore tombstoned and non-period records.

- [ ] **Test the behavior.** Assert the resolver returns `log`, `edit` with the original ID, and `view` for zero, one and two active same-date period records, ignoring notes, tombstones and records on the adjacent date. Assert the overlap helper reports an existing day in the middle of a three-day range. In mobile E2E, browse October, use **Log period** directly, and assert the form date is November 21, 2026. Save Medium, then use **Edit period** and save Light; **View today** must show exactly one period row, Light, and no Medium row. Assert the date sheet and picker both offer edit instead of create. For an overlapping range, assert the error is shown, the form stays open, and neither previously unlogged edge date gets a period entry. Retain the working non-overlapping range path and test edit/delete on the original record.
- [ ] **Run red.** `npm run test:run -- src/components/calendar/periodAction.test.ts src/components/logging/PeriodLogForm.test.tsx` and `npm run test:e2e -- --project=mobile e2e/calendar-flows.spec.ts`. Expect missing direct action/overlap guard failures before the implementation.
- [ ] **Implement the actions.** Use the existing tonal button as the companion's secondary period control; keep **Check in today** filled/primary. Use the same labels and route resolver in the picker and date sheet. If multiple records already exist, open the date sheet and focus its first period entry (or just focus it if the sheet is already open), without opening a form or changing any records. On closing a date sheet opened from the picker, focus **View today** if the original picker control is no longer present. Show the existing record date in **Edit Period** as well as **Log Period**.
- [ ] **Implement the save guard.** Before `startNewCycle` or any `addRecord`, validate all locally normalized create dates against the live, loaded period records. Use **A period is already logged for this date.** for single-day conflicts and **This range includes a day with a logged period. Edit that day or choose a different range.** for ranges. Return `false` so the form/draft remains open. Do not run the create guard for edits. This is a guard for the normal UI flow, not a cross-tab or sync uniqueness guarantee.
- [ ] **Run green.** Repeat the targeted unit and E2E commands; expect pass, including the absence of a second record and no writes on the two non-conflicting edge days. Review the task diff.

### Task 3: Make date states and forecasts immediately legible

**Files:** `src/components/calendar/{DayDetailSheet,DayRecordList,CalendarLegend}.tsx`, `src/components/calendar/dayLabel.ts`, `src/styles/calendar.css` only if needed; `src/components/calendar/{DayDetailSheet,CalendarDay}.test.tsx`, `e2e/calendar-accessibility.spec.ts`.

- [ ] **Test the states.** An empty ordinary date displays **No entries for this date**; existing entries come before generic add actions in reading and tab order; the calendar key, estimated date button's accessible label, and day status use **Estimated period**. On an estimated date with a note only, assert the note appears beside **This is an estimate, not a logged period.** and the date still has an estimated, not logged-period, marker. On an actual logged period date assert the forecast label is suppressed. Keep geometry checks for light/dark mobile and large text.
- [ ] **Run red.** `npm run test:run -- src/components/calendar` and `npm run test:e2e -- --project=mobile e2e/calendar-accessibility.spec.ts`; expect missing state copy/order and renamed labels to fail.
- [ ] **Implement the states.** Put date status, entries or empty copy, and then generic add controls in that order. Use the copy above, preserve the dashed/filled shapes and today ring, and let content wrap; don't change the prediction data or disable existing future-date actions.
- [ ] **Run green.** Repeat the targeted commands. Expect all Calendar cases to pass, including the accessible date name and narrow layout. Review the task diff.

### Final verification and usability check

- [ ] Run `npm run test:run`, `npm run lint`, `npm run build`, `npm run test:e2e`, and `git diff --check`. Report any pre-existing warnings separately. Inspect mobile/desktop light/dark captures and verify the companion actions, date sheet and focus behavior at 320px and at enlarged text.
- [ ] Run the four scripted usability tasks in the [review](../specs/2026-11-29-calendar-ux-review.md#proposed-behavior) with synthetic data, if participants are available. Record where people hesitate and whether they ever confuse an estimate with an entry. Defer multi-date grid selection unless this shows a recurring need; do not add telemetry.
