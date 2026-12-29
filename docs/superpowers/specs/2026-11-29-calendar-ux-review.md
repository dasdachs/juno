# Calendar UX review and proposed direction

**Status:** Research and recommendation, not an approved redesign. Reviewed the working-tree [cycle companion](2026-11-21-cycle-companion-design.md), not the calendar at `HEAD`. The [draft implementation plan](../plans/2026-11-29-calendar-ux-flow.md) is separate.

## What Juno does today

| Journey | Current flow | UX finding |
| --- | --- | --- |
| Orient today | Open Calendar → see today/cycle card and estimate or first-use guidance | Keep this hierarchy. Today stays anchored even when the month changes. On the tested phone, the companion actions are visible without scrolling; expect to scroll for the grid. |
| Log today | **Check in today** → category → form → save | Good for open-ended tracking. For someone looking specifically to log a period, first-use copy says to log one but the visible action does not say **Log period**. A direct action would remove the picker from that journey. |
| Review or log on a date | Month → date → generic category tiles, then context and entries if present | Month navigation is capable, but an empty day has no explicit empty state. A populated day leads with add actions before the entries a returning user may want to correct. |
| Edit/delete | Date → entry → edit, or delete and confirm | Save, delete and cancel all leave the day sheet. On cancel, focus returns to the underlying calendar date in the tested flow, but the user must reopen the same day to see its other entries. |
| Correct a logged period | Date → **Log Period** tile, or an entry deeper in the same sheet | **Highest trust issue.** The tile is tinted for an existing period but still opens the create form. Saving another flow produced both Medium and Light records for the same date while the grid rendered a single flow marker. |
| Understand a forecast | Dashed marker → date with a prediction chip → optional marker guide | The shape distinction already works. The grid label, legend and date sheet use different forecast terms. A predicted day can also have a logged note; make it clear that this does not confirm a period. |

**Evidence and limits.** Source inspection: `src/pages/CalendarPage.tsx`, `src/components/calendar/{Calendar,CycleStatus,CalendarDay,DayDetailSheet,DayRecordList,RecordTypeTiles,CalendarLegend}.tsx`, and `src/components/logging/usePeriodSave.ts`. Five existing mobile Playwright flow/accessibility cases passed. Separate Pixel 7 Chromium probes used synthetic vaults and a fixed date: cancel from a November 20 note form closed both sheets; adding Light after a Medium flow produced two edit rows on November 21; November 22 (a predicted date) accepted a note without recording bleeding. These are browser observations, not usability-study results. No real health data was used.

## Benchmark: four comparable products

Two independent read-only Pi research sessions investigated Clue/Flo and Apple/Garmin in parallel. The findings below were checked against first-party help or product material. These are documented workflows, not live competitor app tests: no comparative timing, tap-count or accuracy claims.

| Product | Documented pattern | What Juno can learn |
| --- | --- | --- |
| **Clue** | The Cycle View is the current-cycle “home base”; a date opens its tracking overview and can be edited there. The calendar's blood-drop action selects one or more flow dates and saves them together ([Clue guide](https://helloclue.com/articles/how-to-use-clue/how-to-use-clue-plus)). | Keep the day as the edit context. Calendar multi-select is an option if backfilling proves common, not a reason to replace Juno's existing date-range form now. |
| **Flo** | The main screen has **Log Period** apart from **+** for symptoms. Historical period changes run through **Edit period dates**. The calendar uses red dotted circles for predicted days ([period logging](https://help.flo.health/hc/en-us/articles/360015313191-How-do-I-log-the-start-end-of-my-period-or-edit-a-logged-one), [symptom logging](https://help.flo.health/hc/en-us/articles/4406826542740-Logging-your-symptoms), [marker key](https://help.flo.health/hc/en-us/articles/360014347632-How-do-I-use-the-app)). | Make periods findable by name and keep the generic check-in. Do **not** copy Flo's automatic marking of the period end. |
| **Apple Health** | Cycle Tracking users select the date, tap its oval to log a period, or choose a category for symptoms. The iPhone guide distinguishes predicted and logged days and documents a history edit flow ([logging](https://support.apple.com/en-gb/120356), [prediction and history](https://support.apple.com/en-gb/guide/iphone/iph1a4a00aa0/26/ios/26)). | Keep the selected date central and the logged/estimated states distinguishable. Don't make a calendar tap itself write data. |
| **Garmin Connect** | Describes period start/end, daily symptoms and notes, and predictions after logging cycle details. Exact current mobile edit/delete controls were not verified ([Garmin feature page](https://connect.garmin.com/features/menstrual-cycle-tracking/)). | Keep check-in useful even when someone is not logging periods. Explain estimates as based on what has been recorded without promising precision. |

## Approaches

1. **Polish only.** Fix duplicate entry and sheet return; leave everything behind the category picker. Lowest UI cost, but the period task stays hidden behind generic wording.
2. **Recommended: companion plus direct period action.** Keep the month and generic check-in; add a secondary period action that switches from log to edit and return users to the date they were working on. One more control on a small screen, but no new navigation model.
3. **Calendar-first period editor.** Let users select dates directly in the grid. Strong for bulk history, but adds a second interaction mode and gives the month more weight. Defer unless users struggle with the current date-range form.

## Proposed behavior

- **Today:** keep **Check in today** primary and **View today** as the path to all of today's entries. Add a secondary period action for today's date, even while browsing an older month.
- **Period action:** with no live period record on the target local date, show **Log period**; with one, show **Edit period**; with several legacy records, show **View period entries** and let the user choose which to correct. Apply the same rule to the check-in picker and date sheet. Never silently merge, overwrite or delete a record. In the create form, reject a range that overlaps any already logged day before beginning its writes; retain the draft so the user can correct it.
- **Date context:** open a date → see date, status and existing entries (or **No entries for this date**) before the generic adding controls. Keep the date visible while editing a period. Close, Escape, Cancel, successful Save and confirmed Delete return a form opened from a date sheet to that same refreshed sheet; closing it returns focus to its calendar or companion trigger. Dismissal from the today picker returns to the picker; successful Save or confirmed Delete returns to the companion with an updated count. Forms opened directly from the companion return there. Only one sheet is active at a time; a changed or deleted control gets a stable focus fallback.
- **Forecasts:** use **Estimated period** consistently on the marker key, day label and day sheet, and explain that it's not a logged period. Keep shape distinctions and modest first-use/low-history copy. Do not change what dates can be logged in this follow-up. Decide separately whether notes or other entries on future dates should be supported as planning or read-only dates.

```text
Today:  Check in today    [Log period / Edit period]    View today
Date:   Date → estimated or logged status → entries (or empty state) → add
        ↳ form → return to the same date and the updated entries
```

**Constraints:** Keep the companion-first layout, existing month and History navigation, keyboard day movement, week-start choice and period date-range entry. Use BeerCSS 5, MD3 tokens, existing UI primitives and local assets only; UI source files remain at most 80 lines. No new production dependencies, analytics, remote resources, prediction algorithm changes, onboarding changes, fertility claims or new plaintext data/metadata in storage. Do not change encryption, record format or sync/import conflict handling.

**Product check before expanding scope:** With a handful of participants using scripted fake data, ask them to log today's period, correct a past flow, return from an aborted edit, and explain a dashed day. Look for unprompted completion and zero mistaken duplicate adds or forecast-as-record interpretations. Check whether the extra action crowds the 320px layout before considering more controls. No in-app instrumentation is needed.
