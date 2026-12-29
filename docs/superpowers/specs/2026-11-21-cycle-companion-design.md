# Calendar as a cycle companion

## Intent
The user finds the current screen too much like a business calendar. Make it an aide: help someone orient themselves, notice how they feel and record what is useful, with a calendar as supporting context. The user delegated design decisions and authorised proceeding without further approval questions.

## Approach
- **Chosen: companion first, month second.** A calm today/cycle card with a prominent check-in action, followed by a compact month overview. On wide screens, place them side by side. Keep existing private logging and editing flows.
- Rejected: merely restyling the full calendar. That retains the unwanted scheduling hierarchy.
- Rejected: replacing the month with a cycle wheel/timeline. That obscures history and risks suggesting unsupported biological phases or precision.

## Experience
- Page heading: “Your cycle, your pace”. Today is the anchor, even when browsing past months.
- Cycle context has honest first-use, loading, period-logged, countdown and past-estimate states. No fertility claims, health advice, deadlines or invented phases. Predictions are explicitly estimates.
- “Check in today” opens the existing logging-type sheet. A secondary “View today” opens today's entries; its count reflects stored records, not fabricated activity.
- The month is a secondary “Your days” surface. A readable month/year trigger opens a month picker; previous/next and a labelled Today action remain. Long-range browsing is preserved, including years reached with the arrows outside the default picker range.
- Remove repeated cycle-day microtext and the four-colour dot code. Keep cycle-day and record details in accessible labels and the day sheet. Use one check-in dot, distinct filled logged-period and dashed estimated-period markers, with a concise key and optional explanatory sheet.
- Omit completely outside-month trailing weeks. Keep meaningful neighbouring days and respect Sunday/Monday preference.
- Keyboard users can move between days with arrows, Home and End. Native day buttons retain clear focus and accessible full-date labels. Dialogs must return focus.
- No floating action covering content; the primary action belongs beside the relevant context.

## Constraints
BeerCSS 5 and MD3 remain the only UI/design system. Use existing props-based UI components, local icons/fonts and theme tokens only. UI source files stay at 80 lines or fewer. Do not change encryption, storage formats, prediction algorithms or onboarding behavior. No new production dependencies or external resources. Playwright is a development dependency only.

## Verification
Add real-browser E2E tests with actual vault creation/onboarding/encrypted persistence (no test-only app bypass). Fix time in tests. Verify mobile/desktop and light/dark layouts, narrow-width overflow and target sizes, today anchoring after month browsing, arbitrary month selection, week-start preference, keyboard operation, real period/note logging and editing, reload/unlock persistence, and guide dismissal/focus. Capture screenshots for visual inspection. Existing unit/integration tests, lint and production build must pass.

## Execution constraints
No subagent tool/model selector is exposed; implementation and final self-review will run in this session and be labelled as such. Continue in the existing clean feature checkout rather than introduce an unrequested worktree or switch branches. Leave changes available for review without committing or merging.
