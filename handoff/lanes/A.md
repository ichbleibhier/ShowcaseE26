# Lane A: workout depth (branch `claude/native-workout2`, base `claude/native-staging` at e30be06)

Opus session, 6 Dec 2026. All rules come from the engine (`createEngine`, family 1). A few small
screen helpers the web keeps outside the engine are copied line for line and named after their web
originals (list under "For the lead").

## What the phone does now

1. **Left/right pairs.** `startWorkout(state, wid, now, { sides: true })` keeps the web's pair row
   (perSide, startSide, sideRest, altStyle in `frozen`; the weaker side's `oneSide` set kept) and
   gives each set `sides.L` / `sides.R` with the plan's load filled in. `AppState.begin` uses it.
   Each side has its own load, reps and RPE (`ui/workout/PairSet.tsx`). The pair has one tick, gated
   as the web gates it ("Needs L reps, R reps before this set is done"; effort too where RPE is
   tracked). The second side aims at the first side's reps. "Swap sides" for a set on the wrong side.
   A done pair folds to one line. The session stores sets in the web's shape (top-level fields empty,
   numbers and ticks on the sides, `at` on the set); `finishWorkout` keeps a set when anything
   happened on either side.
2. **Supersets.** One card of rounds: "Superset A · alternate, then rest", legs labelled A1/A2
   (the web's supersetMap letters), "Round r of N", "no set this round" on an uneven pair, and
   "Rest after this round" or "Last round of the session, no rest needed" after each round. Pair,
   rounds and roles from `supersetPair` / `supersetRounds` / `supersetInfo`.
3. **Per-set targets.** `Coach.view` now returns `rx[]` per row from `setPrescription` (plus
   `rpeTargetFor`): each set's reps hint (a wave's week, "3+", a rebuild), its effort hint, and the
   line above the row (`ui/workout/SetTag.tsx`: technique, "Stop at N" for the matched side, or why,
   e.g. "as many as you have, stopping one short of a missed rep"; the plan's load when the box
   differs; "4 of 8 reps" on a rebuild).
4. **Switch a movement.** "Switch exercise" on every card opens the web's two-step sheet
   (`ui/workout/SwapSheet.tsx`): the way back to the plan's movement first, a search of your own
   movements (plan and log), or a name as typed; then "Why the switch?" with the web's four reasons
   and an optional note, or "Just switch it". The switch is the engine's `applySwap` on a copy
   (`swapMovement` in lib/workout.ts): renamed in place, or split when sets are logged, refused on
   half of a superset in the web's words. The card says "Instead of X today".
5. **Notes.** "Add a note" opens the web's scope bar (Exercise or a set number) and its "In your
   own words" box; saved as `unote` on the entry or set, shown on the card, carried into the session.
6. **Plate line: not done.** `plateBreakdown` is not in the engine. Needs rooting (below).
7. **Rest clock and alarm.** The rest now runs on the web's `restTimer`: started by the tick that
   ends a round (not the first side of a pair, not the first movement of a superset round, not the
   session's last set, not when catching up a set behind a done one), and the rest is written on the
   set (`set.rest`, seconds) when the next rest starts or on "I'm ready". Untick keeps `restFrom`,
   so a re-tick resumes the clock. Under the rest bar: −30s, +30s (this rest only, never below 15 s)
   and "I'm ready" (`ui/workout/RestControls.tsx`). The alarm follows `prefs.restAlert` (default
   off): "buzz" = haptic + "Rest is up: NAME" on screen and to VoiceOver, once; "notify" also
   schedules a local notification (expo-notifications, already a dependency) for the moment the
   rest is up, cancelled when the rest stops or its target moves.

Behaviour change to know: the rest bar used to show after ANY tick; now it shows only when the web
would start a rest (as above). Sessions now carry `rest` on sets (the web's rest-discipline grade
reads it).

## Files (all inside the lane's list)
* `mobile/src/lib/workout.ts`: set/entry types (sides, oneSide, rest, unote, restTimer); `startWorkout`
  option `sides`; `finishWorkout` keeps pairs and notes; new section LANE A (pairs, order, endsRound,
  rest clock, logSet/logSide/tickPair/swapPairSides/adjustRest/setNote, swapMovement, swapChoices,
  supersetGroups).
* `mobile/src/lib/coach.ts`: sets passed to the engine whole (sides, rest); `rx` per set; `restFor`.
* `mobile/src/state/AppState.tsx`: begin with sides; setSet through logSet; new logSide, tickPair,
  swapSides, stopRest, adjustRest, restAlerted, swapExercise, noteOn. Nothing existing removed.
* `mobile/src/app/workout.tsx`: superset card, pair rows, set tags, notes, switch, rest controls,
  a notice line for the web's toasts. `RestBar`, `SetRow` and the 44-pt layout unchanged.
* New `mobile/src/ui/workout/`: PairSet, SetTag, RestControls, restAlarm, Sheet, NoteSheet, SwapSheet.
* New tests: `mobile/__tests__/workout2.test.tsx` (16), `workout2ui.test.tsx` (6),
  `workout2golden.test.tsx` (1) and its file `mobile/__tests__/workout2-session.json`.
* New spec `tests/specs/workout2parity.mjs`.

## Checks (real numbers, this container)
* `cd mobile && npx jest`: 30 suites, 265/265 pass. `npx tsc --noEmit`: clean.
* eslint on my files: 0 errors (two old `Date.now()` in render in workout.tsx fixed too).
* Specs run alone: workout2parity, nativesession, finishparity, finish2parity, sessionparity,
  engineparity, nativecoach: all pass. workout2parity: same 6 rows (pair fields included), same set
  counts, same sets after settling, the web reads the pair as a pair (23 sets, volume 13665.8 both),
  same grade (B−, 82 of 100), progression and records; control (one side removed) reads differently.
* Full suite `node tests/run.js` on 02c22b7: **369 specs passed**, exit 0 (workout2parity among them; no flakes this run).

## For the lead
* **Add `workout2parity` to REQUIRED** in tests/run.js.
* **finish2.test.tsx** (lines 59-69) asserts the OLD flat start ("pairs are left off until the
  phone can log them"). I did not edit it: `startWorkout()` without options still builds that shape,
  and the app passes `{ sides: true }`. When you are happy, make sides the default and update that
  assertion (and the finish2golden / finish2parity comments that say the phone cannot log a pair).
* No route or layout changes needed.
* **Engine roots wanted** (copied or missing today):
  - copied in lib/workout.ts, please root: `pairSidesWanted`, `pairFacts`, `sessionOrder`,
    `endsRound`, `setsRemainAfter`, `doneAfter`, `supersetMap` (letters), `rpeTracked`.
  - missing: `plateBreakdown` (+ `plateLineHTML` words) for the plate line; `swapOptionsFor`,
    `libraryCueFor`, `allExerciseNames`, `aiVocabulary` for the swap shortlist and library search
    (the phone searches only your plan and log); `sideFull`/`limbWord` ("Left arm first"; the phone
    says "Left first, then right"); `setGovernor` (the web stamps `st.gov` on a tick);
    `addExNote`/`removeExNote` + `EX_NOTE_PICKABLE` (note chips and the S.exNotes record the Body
    tab reads; the phone writes only `unote`); `rememberGymSwap` ("This gym doesn't have it" at a
    known gym); `sideRestFor`/`startSideGap` (a timed pause between the sides).
* **app.json**: expo-notifications has no config plugin entry. Local notifications are scheduled
  without it; check on a device build. If the alarm should also show while the app is open, add
  `Notifications.setNotificationHandler` in `_layout.tsx` (the screen already shows the alarm).

## Not done
Plate line, voice entry, add/reorder exercise, travel swaps, technique sub-sets (drop/myo pieces),
the countdown display (`prefs.restClock` "down"; the bar counts up), reps/RPE locked while resting
(`restLocks`), "copy last time" on an empty tick, bodyweight mode, preflight.

## Add to docs/native/DEVICE-CHECKS.md (Workout)
- A-a. **Pair.** Plan a one-limb movement as a pair (or use one). Each set shows Left and Right lines
  with load, reps, RPE. Tap the tick with nothing typed: "Needs L reps, R reps before this set is
  done". Fill both sides; the tick folds the pair to one line. "Swap sides" moves the numbers.
- A-b. **Superset.** The superset is one card: "Superset A", A1 and A2, rounds. Ticking the first
  movement starts no rest; ticking the second does.
- A-c. **Rest controls.** After a tick: +30s, −30s, "I'm ready" all respond; "I'm ready" hides the bar.
- A-d. **Alarm.** With Rest alert set to buzz (web Settings), wait out a rest: one buzz and "Rest is
  up: NAME". With notify, lock the phone during a rest: a notification arrives when it is up (first
  time, allow notifications).
- A-e. **Switch.** "Switch exercise", type a name, pick a reason: the card shows the new name and
  "Instead of X today"; switching again offers the way back first.
- A-f. **Note.** Add a note to the exercise and to set 2; both show on the card and in the finished
  session on the web's History.
- A-g. **VoiceOver / Largest Text** on a pair: each box says "set 1 left, reps"; at Largest Text the
  sides stack and nothing is cut off.
