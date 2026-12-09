# Adaptive scheduling: final review (lane AS)

Branch `claude/adaptive-schedule`. Read with AUDIT.md (what was broken and why), RESEARCH.md (the evidence)
and DESIGN.md (the model). Everything below was run in this session; where something was not run, it says so.

## 1. What was wrong, in one paragraph

The user's plan was pinned to weekdays (as every imported plan that names its days is). On a pinned rest day
the only way to train was a "you missed a workout" card, and that card depended on a list of missed days that
was written only when the web app started from cold. An iPhone home-screen app usually resumes from the
background instead, so the card never appeared, every day on the strip was locked and there was no start
button: he was stuck until the next day. The phone app never wrote that list at all. A second fault sat behind
it: on a pinned week the cycle stayed open until every workout had been done, so one missed Legs day left the
next week's sessions uncounted. Reproduced in `tests/sim/as-repro.mjs` (AUDIT.md section 1).

## 2. What was built

**Two ways, one switch** (owner/lead answers in DESIGN.md section 7):

* **Same days each week**: the weekday decides. A missed workout is found live (not only at a cold start), named,
  and offered at the right moment: on a rest day "Do Legs today", "Keep the rest day", "Let it go"; on a
  training day "Do Upper" (default), "Do Legs instead", "Let Legs go". The week closes at the end of Sunday,
  done or not (decision 22b).
* **In order**: the next workout is the next one not done. Nothing is lost, so nothing needs offering.
* **When I miss a workout**: Ask me (default, decision 22a) / Let it go / Fit it in.
* **Schedule help** on or off: the card, "Why this?", muscle coverage, last week's review and pattern suggestions.

**The engine** is one deterministic set of functions in `index.html`, generated into `packages/core` for the
phone (`tools/native/extract-engine.mjs` ROOTS): `schedMissed`, `schedOffer`, `schedPreview`, `schedApply`,
`schedUndo`, `schedAuto`, `schedCoverage`, `schedPatterns`, `schedApplyMove`, `schedSetMode`,
`schedCloseWeek`, `schedWeekReport`, `schedReconcilePreview`, plus the existing `fillMissedRestDays`, now run
when the web app returns from the background and when the phone opens or returns. Every sentence the card shows
is built by the engine, so the web and the phone say the same words (checked word for word in
`tests/specs/asmissed.mjs` section 9).

**Decision rules, not a score** (RESEARCH.md section 3 lists each with its evidence label):
* a miss is offered only within its own week; one at a time; never two sessions on one day; never extra sets;
* overlap is the one recovery rule: a workout whose main muscles (from the app's own fractional-set table)
  were trained yesterday is not the default make-up; overlap with tomorrow gives way when those muscles are
  behind over the last two weeks;
* a niggle that is still open, or a low energy check-in, makes rest the advice, and says why;
* "Why this?" lists only facts the engine checked, and labels the overlap rule as a rule of thumb.

**Data** (additive; old data reads as before): `S.schedLog` (append-only rows: makeup, swap, letgo, move,
weekclose, undo), `prefs.schedHelp`, `prefs.missedHabit`, `prefs.schedMode`, `S.schedDismiss`, `S.schedWeekV`.
A make-up uses the existing `S.override` and rest tombstone, so `todaysWorkoutId` on both apps already answered
it. Sessions are never written by any of this: a make-up is an ordinary session on the day it was done, linked
to its planned day only by its `schedLog` row. Undo appends a row; it is refused once a session exists.

**Existing users' data** (decision 22b, lead's note): a pinned cycle left open by the OLD rule is not closed
by itself. `schedReconcilePreview()` / `node tests/sim/as-reconcile.mjs <state.json> [date]` is the read-only
dry run; the repair is `SCHED_RECONCILE_LEGACY` in index.html, **off** until the lead reviews it. A state the
new rule has seen once (`schedWeekV`) rolls over normally, so a long absence is not mistaken for old data.

## 3. Screens

Web (393 x 852, Editorial look; the hero above the cards is unchanged):

| | |
|---|---|
| ![](shots/web-1-rest-day-offer.png) | ![](shots/web-3-preview.png) |
| Rest day, the missed workout offered | Preview before anything changes |
| ![](shots/web-4-applied-with-undo.png) | ![](shots/web-5-settings-week.png) |
| Applied: Legs today, with an undo | Settings > Your week |
| ![](shots/web-2-why-this.png) | ![](shots/web-6-settings-coverage-patterns.png) |
| "Why this?" | Coverage, last week, patterns |

Phone: see section 6 (browser previews of the native code, bannered as such; not iPhone screenshots).

## 4. Tests and results

New:
* `tests/specs/asmissed.mjs` (web, Playwright, real index.html; also runs the phone's engine): the reported case
  resumed from the background; preview, apply, undo; a made-up session is ordinary (no double, no rewrite, no
  undo); overlap with yesterday vs tomorrow; a niggle; swap on a training day; let go; both habits; help off;
  in order; the week close (including a plan whose layout starts on Wednesday); old stuck cycles left for the
  dry run; a long absence rolls over; the weekly review; coverage; a Monday pattern, its move and undo; web and
  engine give the same offer word for word.
* `mobile/__tests__/sched.test.tsx` (Jest): the same case through the phone's wrappers, the rest screen with the
  engine's card, Settings > Your week through the real app, and its copy through `tools/copy/tells.mjs`.

Gate (see section 7 for the exact numbers on the final commit).

## 5. Simulation: old against new on identical lives

`node tests/sim/as-sim.mjs` (writes `sim-results.json`). Twelve simulated lifters, 16 weeks each. A seeded random
"life" decides each day whether the person can train and whether they want to make up a miss; both systems live
the same draws. OLD is the engine at 7ca435d with the web's cold-start gap filler (50% of days); NEW is this
branch. **This is software validation only: it measures what the scheduler does, not muscle growth, and better
numbers here are not evidence of better gains.**

| profile | sessions | rest-day make-ups | workout balance (min/max done) | muscle-fortnights short | overlap days | days the cycle sat stuck | doubles | sessions rewritten | backlog max |
|---|---|---|---|---|---|---|---|---|---|
| the reported user (PPL+UL, makes misses up) | 76 → 75 | 8 → 7 | 0.76 → 0.88 | 0.01 → 0.01 | 5 → 2 | 4 → 0 | 0 | 0 | 2 |
| owner's habit (PPL+UL, lets misses go) | 68 → 68 | 0 → 0 | 0.86 → 0.86 | 0.01 → 0.01 | 0 → 0 | 5 → 0 | 0 | 0 | 0 |
| beginner, full body x3 | 44 → 45 | 6 → 7 | 0.93 → 0.88 | 0.01 → 0.01 | 7 → 7 | 0 → 0 | 0 | 0 | 2 |
| intermediate, upper/lower, hypertrophy | 62 → 62 | 3 → 3 | 0.88 → 0.94 | 0 → 0 | 2 → 2 | 0 → 0 | 0 | 0 | 1 |
| strength-focused, upper/lower, "fit it in" | 61 → 62 | 5 → 8 | 0.76 → 0.88 | 0.01 → 0 | 3 → 1 | 3 → 0 | 0 | 0 | 1 |
| advanced, PPL x2 (six days) | 90 → 91 | 3 → 4 | 0.81 → 0.81 | 0 → 0 | 2 → 2 | 10 → 0 | 0 | 0 | 2 |
| strict weekly schedule | 79 → 79 | 0 → 0 | 0.94 → 0.94 | 0.01 → 0.01 | 0 → 0 | 0 → 0 | 0 | 0 | 1 |
| unpredictable schedule | 57 → 62 | 6 → 11 | 0.75 → 0.71 | 0.05 → 0.02 | 2 → 0 | 1 → 0 | 0 | 0 | 3 |
| frequent misser | 47 → 48 | 8 → 9 | 0.33 → 0.21 | 0.13 → 0.10 | 7 → 4 | 3 → 0 | 0 | 0 | 4 |
| always misses Mondays | 67 → 71 | 7 → 11 | 0.44 → 0.81 | 0.01 → 0 | 13 → 11 | 4 → 0 | 0 | 0 | 2 |
| limited days, consecutive training | 61 → 63 | 3 → 5 | 0.25 → 0.31 | 0.08 → 0.02 | 1 → 0 | 20 → 0 | 0 | 0 | 3 |
| in order (rolling), frequent misser | 35 → 43 | 0 → 0 | 0.50 → 0.50 | 0.28 → 0.10 | 2 → 3 | 0 → 0 | 0 | 0 | 0 |

Reading it honestly:
* The stuck cycle (audit case D) is gone in every pinned profile. No doubles, no rewritten sessions, the backlog
  never exceeds the week.
* **The simulation changed the design.** The first version offered a miss only within two days; it let the
  Monday-misser's workout go every week (balance 0.44 → 0.13) and blocked full-body make-ups on overlap with
  tomorrow. Now a rest day takes any miss of the week and a muscle deficit outweighs overlap with tomorrow;
  balance for that profile is 0.81.
* Where it is worse: the **frequent misser** (balance 0.33 → 0.21) and the **unpredictable** profile
  (0.75 → 0.71) and the **beginner** (0.93 → 0.88). The old card always offered the earliest undone workout of an
  open cycle, which kept rotating through them; the new one prefers the newest non-overlapping miss and closes
  each week. More sessions happen and fewer muscles go short in those profiles, but the per-workout spread is
  less even. Whether that matters is a judgment, not a measurement; the pattern suggestions ("Push is the workout
  most often missed", "Switch to in order") are the intended answer for such people.
* In order: more sessions (35 → 43) because missed days are now recorded live, so a rest that came due no longer
  lingers until a cold start. No offers are ever made there (checked).

## 6. Phone previews

`node tests/sim/as-phone-shots.mjs` after an Expo web export. Browser previews of the native code
(react-native-web), each bannered "BROWSER PREVIEW, not an iPhone screenshot"; 393 x 852, retaken 8 Dec 2026 on c31b7c5.

| | |
|---|---|
| ![](shots/phone-1-rest-day-offer.png) | ![](shots/phone-3-preview.png) |
| Rest day, the missed workout offered | Preview before anything changes |
| ![](shots/phone-4-applied-with-undo.png) | ![](shots/phone-2-why-this.png) |
| Applied, with an undo | "Why this?" |
| ![](shots/phone-5-settings-week.png) | ![](shots/phone-6-settings-coverage.png) |
| Settings > Your week | Coverage |

Your week is in the Editorial look: sentence-case labels over hairline rows (no card per group), a cream/hairline
choice row and the kit's own Toggle in cream ink. Still not editorial, and not this lane's file: the shared settings
page header (`mobile/src/app/settings.tsx`: the back pill's blue chevron and the title style), used by every settings page.

## 7. Regression

Gate on the final commit, as the lane prompt asks: `node tests/run.js`, `cd mobile && npx jest && npx tsc
--noEmit`, `node tools/native/extract-engine.mjs --check`. Results are in handoff/lanes/AS.md with the commit.
Note: the web suite needs a full clone (spec `actionpref` reads commit b2d3d69): `git fetch --unshallow`.

## 8. Limitations, honestly

* Nothing ran on an iPhone. Phone screens are checked in Jest and in browser previews only.
* The overlap rule, the "main muscles" threshold, the two-week coverage window and the "three in six weeks"
  pattern rule are assumptions or heuristics (RESEARCH.md section 3), not measured facts.
* Coverage counts logged working sets with the app's fractional table; it says nothing about effort or
  recovery, and the screen says so ("a guide, not a measurement").
* The missed-workout card shows on **rest days only** (decision 22 follow-up, 9 Dec 2026): on a training day Today
  shows just the planned workout; a later rest day this week offers the miss; with no rest day left it is let go at the
  week's close and counted as missed. The engine still computes a training-day offer (and "Let it go" as a habit still
  acts on it); only the card is gone. Checked in `asmissed.mjs` 5b and `sched.test.tsx`.
* The weekly review is a line in Settings > Your week, not a notification or a separate screen.
* "Move it" (a weekday pattern) moves the workout to the nearest rest day of the same week; it does not
  re-plan the split.
* The legacy repair is off by design until reviewed; such users keep the old behaviour until then.
* Time zones and midnight: dates are local calendar days throughout (the session's own `date`), the same as
  the rest of the app. Changing time zone mid-week can shift which weekday "today" is; nothing is rewritten.
* Multi-device: `schedLog` rows have unique ids and are append-only, and every sync path takes the union by id
  (`mergeSchedLog`: the web's tab merge, account merges and backup restore; the phone's `reconcile`), checked
  against each other in `packages/core/test/schedmerge.test.ts`. `schedDismiss` and the prefs travel with the
  rest of the state (newest copy wins), as other preferences do.

## 9. Open items for the lead and the owner

1. **Turn on the legacy repair?** Run `node tests/sim/as-reconcile.mjs <a real backup>` first. Lead decision.
2. ~~The training-day card under Today's start button~~: decided, rest days only (decision 22 follow-up).
3. Weekly review as its own screen or notification (decision 22b mentions "end-of-week review"): today it is a
   line in Settings.

## 10. How to try it yourself

Web (any browser): open the app with a plan that names its weekdays (import one, or Settings > Your plan).
Skip a training day. The next day (or later that week, on a rest day) Today shows "<workout> didn't happen
yesterday." Tap the button to see the preview, Apply, and Undo from the line under the start button.
Settings > Your week has the two ways, "When I miss a workout", the help switch, coverage, last week and
suggestions.

Phone: the same, on Today and in Settings > Your week.

Developers: `node tests/sim/as-repro.mjs` (the original bug on the old behaviour and the fix),
`node tests/specs/asmissed.mjs`, `cd mobile && npx jest __tests__/sched.test.tsx`, `node tests/sim/as-sim.mjs`.

## 11. Files changed

* `index.html`: the engine block (schedule section near the rest days), the week close in `recomputeCycle`, the
  resume hook (visibilitychange), the boot hook, `weekPinnedDow` (in-order switch), the rest-day card, the
  training-day card, Settings > Your week and its handlers, CSS.
* `tools/native/extract-engine.mjs` (ROOTS), `packages/core/src/engine.generated.js` (regenerated),
  `packages/core/src/engine.ts` (types), `packages/core/src/schedule.ts` (the hand port honours "in order").
* `mobile/src/ui/today/sched.ts`, `SchedCard.tsx`, `RestDay.tsx`, `rest.ts`, `mobile/src/app/(tabs)/index.tsx`,
  `mobile/src/app/settings.tsx`, `mobile/src/ui/settings/WeekPrefs.tsx`.
* Sync: `mergeSchedLog` in index.html (tab, account and backup merges; `BACKUP_FIELDS`), `packages/core/src/merge.ts`,
  `mobile/src/lib/sync.ts`.
* Tests: `tests/specs/asmissed.mjs`, `mobile/__tests__/sched.test.tsx`, `packages/core/test/schedmerge.test.ts`; tools: `tests/sim/as-repro.mjs`,
  `as-sim.mjs`, `as-reconcile.mjs`, `as-shots.mjs`, `as-phone-shots.mjs`.
* Docs: `docs/native/scheduling/` (AUDIT, RESEARCH, DESIGN, REPORT, sim-results.json, shots/).
