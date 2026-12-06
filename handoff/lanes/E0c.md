# E0c: the web rules lanes A, B and C copied or lacked, now in the engine

Branch `claude/native-engine3`, base `claude/native-staging` at f2c6262. Opus session.

## What I did
* **index.html, four pure refactors** (each read twice; the web's behaviour and words are unchanged):
  * `commitExEdit(wid, idx, e, ne)` split out of the exercise editor's Save (openExEditor): the
    rename sweep and alias, the photograph, the write, the plan log row, invalidateMultiDay. The
    Save handler now calls it, then save/queueSync/hideModal/render as before. Checked by script:
    the moved body is byte-identical to the old one, less two spaces of indent.
  * `removePlanEx(wid, idx)` split out of the editor's Delete (after askConfirm).
  * `plateGapSay(gap, total, name)` split out of `plateGapHTML`: the "No plate count for 135 lb
    yet ..." sentence as plain text; the HTML now escapes it whole (the literal parts have no
    character esc changes, so the markup is the same).
  * `exNotePickable()`: a one-line accessor for the `EX_NOTE_PICKABLE` table (the engine roots
    functions only).
* **New roots** (tools/native/extract-engine.mjs), typed in packages/core/src/engine.ts
  (new exported types `PairFacts`, `PlateBreakdown`, `TodayNote`):
  * Lane A's copied list: `pairSidesWanted`, `pairFacts`, `sessionOrder`, `endsRound`,
    `setsRemainAfter`, `doneAfter`, `supersetMap`, `rpeTracked`; also `pairDone`,
    `setPairHasAnything`.
  * Lane A's missing list: `plateBreakdown`, `plateLine`, `plateGapFor`, `plateGapSay` (the plate
    line words); `swapOptionsFor`, `swapSquash`, `libraryCueFor`, `libraryGearFor`,
    `allExerciseNames`; `sideFull`, `limbWord`; `setGovernor`; `exNotePickable`, `addExNote`,
    `removeExNote`, `notesForSession`; `rememberGymSwap`; `sideRestFor`.
  * Lane C's list: `logPlanChange`, `planChangeIsNoOp`, `planDiff`, `planSnapOne`, `planSnapAdd`,
    `planSnapPos`, `planSnapGone`, `commitExEdit`, `removePlanEx`, `moveEx`.
  * Lane B's advice stack: `deloadNote`, `sleepNote`, `asymNote`, `focusNote`, `ruleNotes`,
    `todayNotes` (the web's order). `readinessToday` was already rooted (E0b).
  * The generator reached no browser global for any of them. No new cut was needed.
* **The phone calls the engine instead of its copies** (exported signatures unchanged):
  * `mobile/src/lib/workout.ts`: `pairWanted`, `pairFacts`, `rpeTracked`, `sessionOrder`,
    `endsRound`, `setsRemainAfter`, `doneAfter` and `supersetGroups`' letters (now the web's
    `supersetMap`) call the engine. The copies of `pairSidesWanted`, `pairFacts`, `pairDone`,
    `sessionOrder`, `endsRound`, `setsRemainAfter`, `doneAfter` are gone. The engine's pairFacts
    creates empty sides on the row it reads (the web's sideTarget), so it gets a copy.
    `swapChoices` returns a new field, `library` (`{name, gear, cue}[]`): the web's shortlist
    (`swapOptionsFor` of the plan's movement, without the one you are on, as openSwapModal does).
    `back` and `mine` are as before. SwapSheet (lane A's file) does not show `library` yet.
  * `mobile/src/ui/plan/planops.ts`: `logPlanChange`, `planChangeIsNoOp`, `planDiff`,
    `saveExercise`, `removeExercise`, `moveExercise` call the engine (`logPlanChange`,
    `planDiff`, `commitExEdit`, `removePlanEx`, `moveEx`). The phone's form (`formFor`,
    `exFromForm`) stays its own: it has fewer boxes than the web's.
* **Behaviour now as the web (was different in the copies):** a plan log row carries `rule`;
  taps on one setting inside 30 s fold into one row (and vanish if they land back at the start);
  the diff also names the alternating partner; the same move of the same exercise inside 10
  minutes is one row (the web's double-tap rule).
* **Kept different from the web, on purpose (lane C):** a move also photographs where the
  movement sat (`planSnapPos` on the row moveEx wrote), so "Put back" can undo a reorder. The
  web's move has no photograph. The phone also still refuses a second exercise of the same name
  on a day ("dupe"); the web does not ask.

## Files
index.html, tools/native/extract-engine.mjs, packages/core/src/engine.generated.js (generated),
packages/core/src/engine.ts, packages/core/src/index.ts (type exports), mobile/src/lib/workout.ts,
mobile/src/ui/plan/planops.ts, new tests/specs/engine3parity.mjs, planlogparity.mjs,
notesparity.mjs, new mobile/__tests__/engine3.test.ts.

## Checks (real numbers, this container)
* `node tools/native/extract-engine.mjs --check`: current (1065 names, 15970 lines; was 1004).
* New parity specs (web in Chromium vs engine in Node, fixed clock, Date poisoned, whole state
  compared after every step, control with the clock moved differs):
  * engine3parity: 29 ok, 0 broken. Rows of all six days at Start (19 paired sets, 3 one-side
    sets, superset A1/A2, governors "weaker" and "rebuild"); a live pair refusing its tick ("L
    effort, R reps") then allowing it, the rest starting only after the second side; effort off;
    plate lines under bar + plates without and with a bar weight, plates only, no plates named,
    kg, a gym's own plates; the gap sentence; shortlists for 19 movements; a gym swap remembered;
    notes added on a session and a set, then removed.
  * planlogparity: 32 ok, 0 broken. The log row (double tap and no-op dropped, a setting's taps
    folded, a run back to the start removed, the rule stamped), the 500 cap, planDiff with the
    alternating partner, the photographs. THE WEB'S REAL EDITOR FORM is filled in and its Save
    pressed (an edit with "75%", an add with a superset, a rename that swept 16 sessions and wrote
    an alias, a Save with nothing changed); the exercise the form built is handed to the engine's
    commitExEdit. Remove, move, and each change put back with planRevert.
  * notesparity: 19 ok, 0 broken. Deload due, running (day 3 of 7), just finished; too late for
    the night (and nothing with the guard off); the re-test card; easing in and the weaker-side
    rule; every day's grade row; readiness for 19 muscles; todayNotes in the web's order.
* Existing engine specs on the final engine: engineparity 12, sessionparity 16, planparity 19,
  restparity 18, bodyparity 24, shareparity 112, finishparity 7, finish2parity 17,
  workout2parity 26 checks, all ok.
* packages/core: `npm test` 17/17, typecheck clean.
* mobile: `npx jest` 34 suites, 310/310 (new engine3.test.ts: 13 tests; lane A's copies kept in
  the test as the reference, 18 seeded random workouts over all six days, every set of every
  state compared: the engine answers exactly as the copies did). `npx tsc --noEmit` clean.
  eslint on my files: 0 errors (two old unused-disable warnings were already there).
* Full suite `node tests/run.js` on 1a669c7 (before the last change, the todayNotes
  root): **374 specs passed**, exit 0, no flake reruns. After it only todayNotes was added; the 12
  engine parity specs above, core and mobile were rerun on the final tree and pass.

## What the lead must do
* **Add `engine3parity`, `planlogparity` and `notesparity` to REQUIRED** in tests/run.js.
* No routes, no Stack/Tabs entries.
* Optional, lane A's file: show `swapChoices(...).library` in `ui/workout/SwapSheet.tsx` (rows: name,
  then the gear and the cue), above "or pick anything else", as the web's openSwapModal does.

## Engine calls for later screens
All on an engine pointed at a COPY of the state, clock set to the device time:
```ts
const now = Date.now();
const e = createEngine({}, { nowMs: () => now });
e.setState(copyOfState);
```
**Today notes (lane B's "Before you start" stack):**
```ts
const notes = e.todayNotes(wid);   // = [deloadNote, sleepNote(wid), asymNote, focusNote(wid), ...ruleNotes]
for (const n of notes) {
  n.label;                         // plain text, the row's title
  n.raw ? htmlRuns(n.line) : n.line;  // focusNote's line is HTML (the exercise name in <b> or a button)
  n.tag;                           // focusNote: the grade chip (HTML: date and grade)
  n.act;                           // true: it asks something of you (the web marks the row)
  n.body;                          // HTML: the paragraphs, and the web's buttons (endDeloadBtn,
                                   // startDeloadBtn, asymRetestBtn, data-focusfix). Their actions
                                   // are not in the engine yet (see Left).
}
e.readinessToday(e.computeBodyAnalysisAt(now), group);   // a muscle's readiness (E0b)
```
**Plate line (lane A), for an exercise that does not count your bodyweight:**
```ts
// want: the first typed load (> 0) on the card, else the load the plan asks for
// the gym's own plates: put {gymId} on the copy as `active` (plateLine reads S.active),
// or pass the session to plateBreakdown(want, name, {gymId}).
const gap = e.plateGapFor(name, want);
if (gap) show(e.plateGapSay(gap, want, name));   // + the web's smallest-plate chips when
                                                 // gap.miss includes "which plates you have"
else {
  const line = e.plateLine(want, name);          // "45 lb bar + 2×45 a side", or ""
  if (line) show(e.fmtLoad(want) + " = " + line);
  const b = e.plateBreakdown(want, name);        // {bar, plates[] one side, exact, short?, platesOnly?}
}
```
**Sides:** `e.sideFull(en.altStyle, "L", name)` ("LEFT arm", "LEFT leg", "LEFT side", "LEFT arm on
top"), `e.limbWord(name)`, `e.sideRestFor(en)` (seconds between sides, 0 = none).
**On a tick:** `st.gov = e.setGovernor(en, si)` where the web stamps it.
**Exercise notes:** `e.exNotePickable()` (code, label, weight, grade), then
`e.addExNote({ex, code, text, sessionId, workoutId, set?})` and `e.removeExNote(sessionId, ex, si)`
on the copy (id, at, date from the clock; S.exNotes, the record the Body tab and the grade read).
**A gym without the movement:** `e.rememberGymSwap(gymId, fromName, toName)` (save/queueSync cuts).
**Every name you use:** `e.allExerciseNames()`.

## Left
* `startSideGap` (the timed pause between sides) is UI: it starts the web's rest clock, voice and
  alarm. A pure part would need a split; `sideRestFor` gives the length.
* The plate line for movements that count your bodyweight (`plateLineHTML`'s bw branch:
  `entryBwOn`, `bwLoadText`, `handLoadSay`) and the plan load the card offers (`planLoadPh`),
  not rooted.
* The actions behind the notes' buttons (start/end a deload, "Got it" on the re-test, the grade
  row's fix) and the note sheet's plan offer (`offerPlanNote`).
* `aiVocabulary` (the AI importer's word list) not rooted: no phone screen needs it yet.
* The rename of an existing exercise on the phone: `commitExEdit` does it (sweep, alias), but
  planops keeps the name read-only as lane C built it. A later Plan lane can allow it by passing
  the new name through.

## On-iPhone checks for docs/native/DEVICE-* `node tools/native/extract-engine.mjs --check`: current (1065 names, 15970 lines; was 1004).
* New parity specs (web in Chromium vs engine in Node, fixed clock, Date poisoned, whole state
  compared after every step, control with the clock moved differs):
  * engine3parity: 29 ok, 0 broken. Rows of all six days at Start (19 paired sets, 3 one-side
    sets, superset A1/A2, governors "weaker" and "rebuild"); a live pair refusing its tick ("L
    effort, R reps") then allowing it, the rest starting only after the second side; effort off;
    plate lines under bar + plates without and with a bar weight, plates only, no plates named,
    kg, a gym's own plates; the gap sentence; shortlists for 19 movements; a gym swap remembered;
    notes added on a session and a set, then removed.
  * planlogparity: 32 ok, 0 broken. The log row (double tap and no-op dropped, a setting's taps
    folded, a run back to the start removed, the rule stamped), the 500 cap, planDiff with the
    alternating partner, the photographs. THE WEB'S REAL EDITOR FORM is filled in and its Save
    pressed (an edit with "75%", an add with a superset, a rename that swept 16 sessions and wrote
    an alias, a Save with nothing changed); the exercise the form built is handed to the engine's
    commitExEdit. Remove, move, and each change put back with planRevert.
  * notesparity: 19 ok, 0 broken. Deload due, running (day 3 of 7), just finished; too late for
    the night (and nothing with the guard off); the re-test card; easing in and the weaker-side
    rule; every day's grade row; readiness for 19 muscles; todayNotes in the web's order.
* Existing engine specs on the final engine: engineparity 12, sessionparity 16, planparity 19,
  restparity 18, bodyparity 24, shareparity 112, finishparity 7, finish2parity 17,
  workout2parity 26 checks, all ok.
* packages/core: `npm test` 17/17, typecheck clean.
* mobile: `npx jest` 34 suites, 310/310 (new engine3.test.ts: 13 tests; lane A's copies kept in
  the test as the reference, 18 seeded random workouts over all six days, every set of every
  state compared: the engine answers exactly as the copies did). `npx tsc --noEmit` clean.
  eslint on my files: 0 errors (two old unused-disable warnings were already there).
* Full suite `node tests/run.js` on 1a669c7 (before the last change, the todayNotes
  root): **374 specs passed**, exit 0, no flake reruns. After it only todayNotes was added; the 12
  engine parity specs above, core and mobile were rerun on the final tree and pass..md
* E0c-a: a pair on the phone still refuses its tick with "Needs L reps, R reps before this set is
  done", and the rest starts after the second side, not the first (now the web's own code).
* E0c-b: Plan > edit an exercise, then "What changed your plan": the row reads as on the web, and
  "Put back" restores it. Move an exercise down, then put it back.
