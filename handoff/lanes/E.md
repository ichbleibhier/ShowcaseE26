# Lane E: the Body tab (Sonnet)

Branch `claude/native-body`, based on `claude/native-staging` (f2c6262). Needs E0b (engine Body calls), already merged there.

## What I did
The web's Body tab on the phone. Default export `mobile/src/ui/body/BodyScreen.tsx`.
* **Verdict** (`bodyStatusNow`): title, dot colour, line. "Things to know" (`bodyKnowRows`, at most 3) and "See all details" (the 7 `bodyFactRows`). A fact row scrolls to its section when the screen has one (cycle, load, niggles, you); the others (trend, priority, sides, patterns) are shown as plain rows.
* **Numbers**: `bodyTiles` (hard sets, 7-day weight, est. bench, sessions), `bodyRecoveryTiles` (recovery, tiredness, load, sleep, with meters), "What this means" with "Why does it say that?", and "Your training load" (the web's four rows).
* **Weak points** (read, top 3 and "Show N more", tap for the why and detail), with the web's "needs a week of sessions" gate.
* **Muscle list**: one row per muscle, weekly sets against the personal MEV / MAV / MRV as a four-zone bar (`A.lm`, `A.vol`, `A.state`), with the engine's state sentence. Tap opens the **muscle detail sheet** (web `openGroupDetail`): right now, hard sets vs target, range and where the range comes from (`landmarkConfidence`), last trained, still scheduled, tired / recovered / injury risk / growth, what is feeding it, flagged weak points. No body-map drawing: the web's map is a hand-drawn figure; the phone has the list.
* **Niggles** (read): open ones with area, level, exercise, age, times said, note; "Nothing open. N settled in the last month."
* **Weigh-ins and tape** ("You"): latest weigh-in with sparkline and trend (react-native-svg, already in the app), `weightTrend` line, per-measurement current value and change, left/right gap notes, entry list. **Log a new one** as the web's `openBodyLog`: weight, time of day, optional tape fields, Save, Delete entry (with confirm). Writes go through `AppState.replaceState` on a copy; the record shape is the web's (`bodyLog[day] = {w, t, ...tape}`, empty entry deletes the day).
* **Empty state** as the web: "Nothing to show yet", the two sentences and "Start your first workout" (goes to Today). A weigh-in can still be logged there.
* Accessibility: every row is one labelled element, 44 pt targets, large-text stacking, headers. Copy: the engine's long dashes are turned into commas (`plain`), no em dashes anywhere.

## Files (mine only)
`mobile/src/ui/body/BodyScreen.tsx`, `BodySheets.tsx`, `model.ts`; `mobile/__tests__/body2.test.tsx`; this note.

## Checks (real numbers, this container)
* `cd mobile && npx jest`: 34 suites, 306 tests pass (9 new in body2). `npx tsc --noEmit` clean.
* body2 compares every tile, recovery tile, fact row, band range and sheet number with the engine on `state-2026-11-17.json` at 2026-11-17 12:00; checks the weigh-in record written and deleted in the store; the empty state; niggles; the web's copy lint (tools/copy/tells.mjs) over the rendered words.
* Full suite `node tests/run.js` (root): started, NOT finished when this note was pushed. The lead should rerun it on this branch.

## What the lead must wire
* `mobile/src/app/(tabs)/body.tsx`: `export { default } from "../../ui/body/BodyScreen";` and the tab between History and Plan. No new route.
* `BodyScreen` takes an optional `nowMs` prop (tests only); the tab file needs none.

## Left (outside my files or not in the engine)
* **Logging a niggle** is not done: the web's `openHurt` starts from an exercise and writes `hurtAdd` + a joint reading (`jointRecord`, `jointSettle`) that are not engine roots. "It has settled" / "Still there" / Remove need the same. Lane E0 would have to export `hurtAdd`, `hurtSettle`, `hurtAgain`, `hurtRemove`.
* **Not ported** (no engine root): the "weigh-in due" prompt (`bodyLogDue`, `bodyDueLine`) and the usual-time drift warning, the 7-day trend sparklines (`bodyTrends`), the five map views and the body map itself, sleep catch-up, specialization card (`specCardHTML`), side balance, "what moves your numbers", plan-fix buttons on weak points, quieting a finding, the "From your workouts" flags list, tape unit conversion.
* The measurement trend and left/right gap (`bodyTrend`, `measPair` in `model.ts`) are ports of the web's, not engine calls, because the engine does not export them. They are small; a parity spec against the web would settle them.
* The weigh-in time is a text field (HH:MM), not a time picker.

## On-iPhone checks for docs/native/DEVICE-CHECKS.md
* E-a: Body tab numbers (verdict, hard sets, recovery %, each muscle's sets and range) match the web app on the same account at the same time.
* E-b: log a weigh-in with a tape measure; it shows in the web after a sync, and the trend line changes.
* E-c: VoiceOver reads each muscle row as one item (name, sets, range, state) and the sheet opens on tap; large text stacks the tiles.
* E-d: with no sessions the tab says "Nothing to show yet".
