# Lane PB: manual plan builder on the phone (branch claude/native-builder)

Status: done and pushed. Gate: `cd mobile && npx jest && npx tsc --noEmit` = 58 suites, 451 tests pass (442 + my 9), tsc clean.
(One run showed `ds.test.tsx` failing under load; it passes alone and on the next full run. Not touched by this lane.)
No AI, no network. Owner decision 8, manual half.

## What it is
`BuildPlanSheet` (export from `mobile/src/ui/plan/build/index.ts`), a full-screen modal, four steps:
1. **build.**: plan name, training days (2 to 6), optionally a split's day names as a starting point (the lifts are never copied), name each day.
2. **lifts.**: pick a day, search the exercise library or type any name ("Add "x" as typed"), per lift sets (stepper), rep range, RPE; up, down, remove.
3. **week.**: stats (days, lifts, sets a week), the week day by day, every problem listed (tap one to jump to that day). "Use this plan" is off while any problem stands.
4. **done.**: green check, "Done", and "Put the old plan back".
One cream primary per step. Close asks before dropping work in progress. Polite live messages for every add, move, remove.

## Wiring for the lead (I did not touch plan.tsx)
```tsx
import { BuildPlanSheet } from "../../ui/plan/build";
<BuildPlanSheet visible={building} onClose={() => setBuilding(false)} onAdopted={() => {/* e.g. home() */}} />
```
Props: `visible`, `onClose`, `onAdopted?`, `now?` (clock, for tests). It reads/writes through `useApp().replaceState`. Suggested entry: a quiet "Build a plan by hand" button on Plan next to "Your training schedule".

## How it adopts (no plan rules reinvented)
`model.ts adoptDraft(state, draft, now)`, pure, on a copy: the engine's `buildCustomSplit` writes the cycle (rests fill a 7 day week); each lift goes through `planops.exFromForm` (the phone's own exercise field rules); `customSplit`, `splitId: null`, `program`, pointer 0, cycle restarted, layout cleared, override cleared (same as `customSplitFrom`); logged sessions and `program.finisher` kept; the row is written by the engine's `logPlanChange` (kind `programme`).
**History entry and revert:** the row carries `before` (program, customSplit, splitId, splitLayout, pointer, cycleDone, cycleStart, restDays, cycleManual, override as they were). `undoAdopt` puts them all back, marks the row `reverted`, and writes a `revert` row. The engine's `planRevert` works one exercise at a time (`undo` rows) and cannot undo a whole plan, so the whole-plan revert is mine and is offered on the done step. **Gap for the lead:** the History screen's "Put back" button shows only for rows with `undo`/`easeKey` (`planRevertable`), so this row has no button there. Either extend `planRevertable`/`revertChange` in planops.ts to call `undoAdopt` when `row.before` exists (small, one function), or leave the undo on the done step only. I did not edit planops.ts (not mine).

## Library: missing API
The engine does not export the whole exercise library (EX_LIBRARY is private; only `swapOptionsFor(name)` per station movement, `libraryCueFor`, `libraryGearFor`, `allExerciseNames` are). `library.ts` therefore builds its pool from what is exported: the movements `buildPlan` writes for every gear and goal (133 names today), their swap shortlists, plus the person's own plan and log. It misses some staples (e.g. an overhead press, deadlift); typing a name adds those. **Wanted in core:** `exerciseLibrary(): {name, gear, cue, slot}[]` (the merged EX_LIBRARY). When it exists, `libraryPool()` becomes one line.
Search: every typed word must be in the name, punctuation ignored, 12 results shown.

## Files
New: `mobile/src/ui/plan/build/{BuildPlanSheet.tsx, model.ts, library.ts, index.ts}`, `mobile/__tests__/planbuild.test.tsx` (9 tests), `docs/native/redesign/phone/pb/` (5 previews + `pb-shots.mjs`), this note. No existing file changed. No existing test touched; no spec changes.

## Tests (ran, all pass)
planbuild.test.tsx: build a 3-day plan (program, split, cycle, sessions untouched, input untouched); reorder and remove, then edited sets/reps/RPE reach the plan; validation (a day with no lifts, duplicate day names, bad sets/reps/RPE, adopt refuses, duplicate and empty lift names); adopt writes a history row with the old plan and undo restores program, splitId and customSplit and writes `revert`; starters and library search; the sheet end to end through its own controls (name, starter, add from search and typed, reorder, edit reps, review, use, saved state checked, put the old plan back, Done); a day with no lifts blocks "Use this plan" and the problem jumps to that day; close asks only when work exists; VoiceOver labels and a single "Add lifts" primary.

## Looks and accessibility
Editorial kit only: `E`/`ETYPE`, DisplayWord, HairlineRow, StatTriplet, PrimaryButton, SecondaryButton, DoneCheck, SectionLabel; flat, no card per item, no glow, green only on the done check, danger coral only for "No lifts yet". Every control has an accessibilityLabel ("Fewer training days", "Move Barbell Row up", "Remove X from Push", "Close the plan builder"); rows are single VoiceOver elements with spoken sentences; steppers and the rep/RPE fields stack in a column at the largest text size (`useLargeText`); display words have `maxFontSizeMultiplier` 1.15 (the kit's). Reduce Motion handled by the kit pieces.

## Previews (BROWSER PREVIEW, not iPhone; blur and the real fonts are the browser's)
`docs/native/redesign/phone/pb/`: `pb-1-start`, `pb-2-lifts`, `pb-3-review-problems`, `pb-4-review-ready`, `pb-5-done`. Made with a local, uncommitted patch mounting the sheet in plan.tsx (reverted; `git status` clean of it). `pb-3` and `pb-4` were shot before two small fixes (the "1 lifts" plural, and "0 min" on an empty day now reads "empty"); not re-shot.

## Left / not done
Not checked on an iPhone or with VoiceOver on a device. No drag-to-reorder (up/down buttons, as the day editor). No rest, superset, weight or ramp boxes in the builder (edit them afterwards in the day editor). Day order cannot be changed after naming (model has `moveDay`, no UI yet). A built plan has no meso/block data (the web's built plans set `meso`; a hand plan leaves it as it was).
