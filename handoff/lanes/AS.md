# Lane AS: adaptive training and scheduling — branch `claude/adaptive-schedule`

Status: done and pushed; the legacy-data repair is built, **off**, reversible, and waiting for the lead's review of the
dry run. No deploys, nothing posted anywhere, no real user data read.

Read first: `docs/native/scheduling/REPORT.md` (the final review), then AUDIT, RESEARCH, DESIGN, RECONCILE in the same
folder. Owner decisions 22a and 22b are in docs/native/OWNER-DECISIONS.md.

## What changed (in short)

* **The reported bug is fixed.** On a weekday-pinned plan a missed workout is now found live (on cold start, on return
  from the background, and on the phone on open and return), not only on a web cold start; the user is asked what to
  do (decision 22a: "Ask me" is the default). Reproduced before and after in `tests/sim/as-repro.mjs`.
* **Two ways to schedule**: "Same days each week" and "In order", plus "When I miss a workout" (Ask me / Let it go /
  Fit it in) and a "Schedule help" switch. Settings > Your week on web and phone.
* **Decision 22b**: a same-days week closes at the end of Sunday whether or not everything was done (`schedCloseWeek`,
  logged as a `weekclose` row); missed workouts show in "Last week" (planned vs done, misses named), in muscle coverage
  and in planned vs done sets; calendar-week reviews work for in-order plans too; a miss can be made up only within its
  own week, one at a time, never two sessions in a day, so there is no backlog and no doubled volume.
* **One deterministic engine** in index.html, extracted to packages/core (ROOTS in tools/native/extract-engine.mjs):
  `schedMissed`, `schedOffer`, `schedPreview`, `schedApply`, `schedUndo`, `schedAuto`, `schedCoverage`, `schedPatterns`,
  `schedApplyMove`, `schedSetMode`, `schedCloseWeek`, `schedWeekReport`, `schedReconcilePreview`, `schedRepairNow`,
  `schedRevertRepair`. Web and phone show the same sentences (checked word for word).
* **Data is additive**: `S.schedLog` (append-only rows; synced as a union by id on every path), `S.schedDismiss`,
  `S.schedWeekV`, `prefs.schedMode`, `prefs.missedHabit`, `prefs.schedHelp`. No session, record, grade or plan is
  ever written by scheduling. A make-up is an ordinary session on the day it was done.
* **Existing users** (RECONCILE.md): cycles left open by the old rule are detected (`schedReconcilePreview`, dry-run tool
  `node tests/sim/as-reconcile.mjs <state.json> [YYYY-MM-DD] [--pin]`). The repair is behind
  `SCHED_RECONCILE_LEGACY = false` in index.html; it keeps every field it changes on its row (`prev`) and
  `schedRevertRepair(id)` puts them back exactly, refusing once a newer session exists.

### This session (continuation)

* Merged the newest `claude/native-staging` (clean, no conflicts).
* **Bug fixed** in the dry run: a trailing `//` comment in `schedReconcilePreview` had swallowed the `sessionsSince`
  field, so the dry run never reported how many sessions fell in the open stretch. Fixed in index.html, engine
  regenerated, `reconcile-dryrun-state-2026-11-17.txt` regenerated (now shows `"sessionsSince": 4`).
* The repair and revert were only exercised by the dry-run tool, not by the gate. Added four checks to
  `tests/specs/asmissed.mjs` section 7b: `sessionsSince` matches the sessions in the stretch; the repair closes the
  stretch and stores `prev`; reverting restores every cycle field exactly (absent stays absent) with sessions untouched
  and an `undo` row; a revert is refused once a session was logged after the repair.
* **Three regressions found by the full gate after the merge, fixed:**
  * `onboardparity`: `schedLog()` created an empty `S.schedLog = []` even when only read, so the web wrote a field the
    phone did not. Reads (`schedRows`, `schedCanUndo`, the Settings undo lookup) no longer create it; only a write does.
  * `dgsettings`: the new "Your week" page was not filed in `SET_SECTIONS`, so it fell into a stray "More" group. It is
    now under Training, after "plan".
  * `dgtoday`: the resume hook (visibilitychange) redrew unconditionally, restarting the hero video that had paused off
    screen. It now redraws only when the schedule state changed or the day turned over (`SCHED_RESUME_DAY`).
* Phone previews produced (Expo web export + `tests/sim/as-phone-shots.mjs`), added to REPORT.md section 6.

### Follow-up after the merge into staging (fd08872), lead's request

* **Phone Settings > Your week restyled** (`mobile/src/ui/settings/WeekPrefs.tsx` only): sentence-case labels over
  hairline rows, no card per group; the two choices are a cream/hairline row (the chosen one cream ink on near-black,
  the others hairline outlines) that keeps the radiogroup/radio roles, labels and every testID of the settings `Seg` it
  replaced; "Schedule help" uses the kit's own `Toggle` (cream in the editorial look) instead of the blue/teal system
  switch, same testID and label (the visible explanation stays next to it; the old switch's accessibilityHint is gone
  with it). Patterns sit under a "Noticed" label. Engine, words and behaviour unchanged.
* **Web checked for the same tells**: Your week already uses hairline rows, a cream switch and an underline choice; the
  missed card has one cream button and text links. No change needed. Copy: every user-facing string in the web's
  schedule engine, its card and Settings, and the phone's WeekPrefs/SchedCard/sched.ts through `tools/copy/tells.mjs`
  `lint`: 89 strings, **0 findings** (plus the existing Jest copy check in `sched.test.tsx`).
* **Calibration rule (lead)**: a repair of old data skips the cycle-end calibration and writes `calibration: "skipped"`
  on its row. The lead's rule is "stretches longer than two weeks"; the code skips for **every** repair, because every
  stretch a repair touches is already over a week and calibration writes `lmCalRun`, landmark observations and
  `S.volClimb`, which the revert cannot restore; skipping keeps the repair exactly reversible. Normal weekly closes
  calibrate as before. Written into RECONCILE.md; new check in `asmissed.mjs` 7b. The repair stays OFF.
* **New 393 x 852 previews**, web and phone, in `docs/native/scheduling/shots/` (`tests/sim/as-shots.mjs` viewport
  changed from 390 x 844 to 393 x 852).
* Gate on c31b7c5 (real output): `cd mobile && npx jest` 68 suites / 546 tests passed; `npx tsc --noEmit` exit 0;
  `packages/core` npm test 19 pass / 0 fail; `extract-engine --check` current; alone: `asmissed` "all good",
  `dgsettings` "All good", `dgtoday` "All good", `onboardparity` "all good". The full `node tests/run.js` was not
  re-run for this follow-up (the lead's full run on fd08872 is the last full web result).

### Rest days only (decision 22 follow-up, 9 Dec 2026)

* Web (`index.html`, Today's training-day render) and phone (`mobile/src/app/(tabs)/index.tsx`): the missed-workout card
  under Start is gone; the undo line for a change made today stays. The rest-day offer and the week close are unchanged.
  The engine is unchanged (`extract-engine --check` current), so `schedOffer()` still answers on a training day and the
  existing section 5 assertions stand; nothing draws it.
* New checks, no existing assertion changed: `asmissed.mjs` 5b (Friday after a missed Wednesday: Today is Upper, no
  card; checked to FAIL on the previous index.html; Sunday, the rest day, offers Legs; left alone, the week's review
  counts it as missed). `sched.test.tsx`: the engine still knows the miss on Friday and the Today tab source draws no
  `SchedCard` while the rest screen still gets the offer. A full app render moved to a Friday hangs Jest under a faked
  clock, so the phone check is at the source; the behaviour is checked end to end on the web.
* Gate on 54c0ca2: jest 68 suites / 547 tests passed; tsc exit 0; core 19/19; extract-engine current; alone:
  `asmissed` "all good", `dgtoday` "All good", `dgsettings` "All good". Full `node tests/run.js` not re-run.

## Files

`index.html`; `tools/native/extract-engine.mjs`; `packages/core/src/{engine.generated.js,engine.ts,merge.ts,schedule.ts}`;
`packages/core/test/schedmerge.test.ts`; `mobile/src/app/(tabs)/index.tsx`, `mobile/src/app/settings.tsx`,
`mobile/src/lib/sync.ts`, `mobile/src/ui/settings/WeekPrefs.tsx`, `mobile/src/ui/today/{RestDay.tsx,SchedCard.tsx,rest.ts,sched.ts}`;
`mobile/__tests__/sched.test.tsx`; `tests/specs/asmissed.mjs`; `tests/sim/as-{repro,sim,reconcile,shots,phone-shots}.mjs`;
`.gitignore` (`tests/sim/.cache/`); `docs/native/scheduling/*`.

The Today hero files hashed by `mobile/__tests__/herolock.test.ts` are untouched (herolock passes).

## Specs touched

No existing assertion was changed. New spec files: `tests/specs/asmissed.mjs`, `mobile/__tests__/sched.test.tsx`,
`packages/core/test/schedmerge.test.ts`. This session only **added** checks to `asmissed.mjs` (listed above).

## Gate (head 2957053, 8 Dec 2026, real output, after merging claude/native-staging)

* `node tests/run.js` (full clone, `npm ci` in mobile/ and packages/core/): **386 specs passed**, exit 0.
  The first run on 59a36e7 (right after the merge) had **3 of 386 failed: dgsettings, dgtoday, onboardparity**. All three
  passed on staging alone, so this branch caused them; fixed in 2957053 (see below), each re-run alone ("All good" /
  "all good"), then the whole suite again: 386/386.
* `cd mobile && npx jest`: **68 suites, 546 tests passed** (herolock included). `npx tsc --noEmit`: no output, exit 0.
* `node tools/native/extract-engine.mjs --check`: "engine.generated.js is current".
* Also: `cd packages/core && npm test`: 19 pass, 0 fail; `npm run typecheck`: exit 0.

## Not done / limits

* **Phone previews** (REPORT.md section 6) are browser previews, not iPhone screenshots.
* The shared settings page header on the phone (`mobile/src/app/settings.tsx`: back pill with a blue chevron, old title
  style) is used by every settings page and is not this lane's file; left for whoever owns Settings.
* Nothing ran on an iPhone.
* The overlap rule, the main-muscle threshold, the two-week coverage window and the weekday-pattern rule are heuristics
  or assumptions (RESEARCH.md section 3).

## Open questions

Lead:
1. **Switch on the legacy repair?** Review `docs/native/scheduling/RECONCILE.md` and the dry run
   (`reconcile-dryrun-state-2026-11-17.txt`); run the tool on any real backup you may read. To switch on: set
   `SCHED_RECONCILE_LEGACY = true`, run `node tools/native/extract-engine.mjs`, run the gate.
2. Should a repair of a stretch longer than two weeks skip the cycle-end calibration? (One line in `schedCloseWeek`.)

Owner:
1. ~~The training-day card under Today's start button~~: decided (lead's recommendation, owner agreed), rest days only;
   done, see "Rest days only" above.
2. **The end-of-week review** is a line in Settings > Your week ("Last week: 3 of 5 workouts. Legs was let go…").
   Enough, or a screen / a phone-only reminder on Monday?
