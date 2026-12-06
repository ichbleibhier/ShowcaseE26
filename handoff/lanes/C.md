# Lane C: plan editing on the Plan tab (Sonnet)

Branch `claude/native-plan`, base `claude/native-staging`. Nothing ran on an iPhone.

## What it does
All of it lives inside the Plan tab (a `view` state in `plan.tsx`), so **no route file and no
Stack/Tabs entry is needed**.
* **Split picker and switching**: the seven built-in splits, "Currently ...", the web's confirm
  words, engine `switchSplit` (days both splits share keep their exercises, cycle restarts, logs a
  "programme" row, logged workouts untouched).
* **Custom split builder**: 2-6 training days, 0-5 rests, day names; engine `buildCustomSplit`; sets
  `customSplit`, clears `splitId` and any layout, keeps exercises on matching day ids, restarts the cycle.
* **Rest-day layout editor**: add a rest after a day, move a rest earlier/later, remove a rest, restore
  the original. Engine `setSplitLayout` / `clearSplitLayout` (refuses a layout that drops a day or has
  more than 5 rests). Writes the web's "schedule" log row.
* **Exercise editor for a day** (and the finisher): add (with names offered from the plan and the log),
  edit, remove (asks), move up/down. Fields as the web's openExEditor: sets, rep range, target RPE,
  starting weight or a percentage ("75%", "85% TM"), RPE for each set (the ramp; also rewrites the
  `rpe` range), rest window, superset flag, note.
* **Plan history and revert**: "What changed your plan": newest first, Everything / Structural only,
  "Put back" on every row with a photograph (engine `planRevert`).
* Every write is a pure function on a copy, stored with `AppState.replaceState` (`ui/plan/planops.ts`).

## Files
`mobile/src/app/(tabs)/plan.tsx`; `mobile/src/ui/plan/{planops.ts,parts.tsx,DayEditor.tsx,SplitEditor.tsx,PlanHistory.tsx}`;
`mobile/__tests__/plan2.test.tsx`, `plan2copy.test.tsx`. Nothing in `state/` or `lib/` touched.

## What the lead must wire
Nothing. No new routes.

## Written by hand, with no engine function (for the lead to move into the engine later)
Same fields as the web, copied from index.html:
* `logPlanChange` (dedupe within 10 min, no-op filter, 500 cap) and `planDiff`, `planSnapOne`,
  `planSnapAdd`, `planSnapGone` (`ui/plan/planops.ts`). The row's `rule` is not stamped (the web
  classifies unstamped rows on the way out).
* The exercise editor's save, remove and move (`saveExercise`, `removeExercise`, `moveExercise`).
  Move also writes a position photograph, so it can be put back (the web's move has none).
* `customSplitFrom` (web has no "custom split of N days" outside onboarding and the importer).
* Fields the phone form does not show are carried across, as the web does: slotKind, supersetEnd,
  warmups, warmupNote, sideMode, incr, imported, rampIn; plus tech, alt, altPick, cross, uni
  (the web reads those off its form).

## Left (not on the phone yet)
* **Rename** of an existing exercise (the web sweeps logged history and the alias table, with an
  attachment special case). The name is read-only when editing; remove and re-add.
* Set type (technique, lengthened scope), the "sides" choice, the alternate exercise and its mode.
* The exercise library picker (`openAddExercise`); names are typed, with suggestions from the plan and log.
* History rows "from your log" (derived from sessions, `planLogDerived`), Copy and Export CSV.
* Plan quality, volume and cycle-week cards; download a plan document.
* Undo of a split switch, a custom split or a rest-day layout is as on the web: switch back, or
  "Restore the original schedule". They have no photograph in the history, here or on the web.
* "Delete" of a day, and renaming a day.

## Checks (real numbers)
* mobile jest: 29 suites, 256/256 before the last test-type fix; plan2 + plan2copy 14/14 after it.
* `npx tsc --noEmit`: clean.
* Full suite `node tests/run.js`: 368 specs passed, 0 failed (no flake reruns needed).
* mobile jest on the final tree: 29 suites, 256/256 (plan2 and plan2copy 14/14); tsc clean.

## Add to docs/native/DEVICE-CHECKS.md (on an iPhone)
* C-a: Plan > "Change your schedule": pick another split. The confirm sheet reads right; the day cards
  change; History still has every workout.
* C-b: "Build your own split": steppers are easy to tap, the keyboard does not hide the day-name field.
* C-c: "Arrange the rest days": add, move, remove; VoiceOver reads "Place 3, Rest day".
* C-d: Edit a day: Edit, up and down, Add, Delete. Fields scroll above the keyboard; percent weight "75%" is accepted.
* C-e: "What changed your plan": make an edit, find it, "Put back", and see the plan return.
* C-f: Large text: the buttons stack and nothing is cut off.
