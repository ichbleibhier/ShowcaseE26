# Existing users whose weeks were left open (lane AS, owner decision 22b)

## What goes wrong

Before this lane, a plan pinned to weekdays closed its cycle only when every workout in it had a session since
the cycle began (`recomputeCycle`, index.html). One missed workout left the cycle open indefinitely:

* later sessions of a workout already done in that cycle were not counted (the cycle counts each workout once);
* the strip kept pointing at the missed workout; the end-of-cycle review, calibration and block decisions that
  run at a cycle's close did not run;
* when the missed workout was finally done, one review covered several weeks.

Sessions themselves were never damaged: everything wrong is in derived fields (`cycleStart`, `cycleDone`,
`pointer`, `lastCycle`, `lastReview`).

## How the new rule treats it

From this lane on, a pinned cycle closes at the end of Sunday, done or not (`schedCloseWeek`). A state the new
rule has seen once in a healthy week is marked (`S.schedWeekV`), so later long absences roll over normally.

A state that arrives with a cycle opened **before last week** and without that mark was left open by the old
rule. That is the case this document is about, and it is **not** changed automatically.

## How to detect it

`schedReconcilePreview()` (engine, read-only) answers: stuck or not, opened since when, whole weeks open,
sessions since then, sessions not counted, workouts never done in it, and what a repair would set.

`node tests/sim/as-reconcile.mjs <state.json> [YYYY-MM-DD] [--pin]` prints it for a backup or fixture, runs the
repair **on a deep copy**, shows the result, then reverts the copy and checks it is back exactly. It exits
non-zero if any session changed. `--pin` treats the file as a pinned week (Monday start), because every fixture
in `tests/fixtures` is a rolling plan.

## Dry run on the fixtures (8 Dec 2026)

| fixture | as stored | with `--pin` |
|---|---|---|
| `state-2026-11-17.json` | nothing to repair (rolling plan) | **stuck**: open since 2026-11-10, 4 weeks, 0 sessions uncounted, Pull B and Legs B never done; the repair would set `cycleStart` 2026-12-07, write one review for 10 Nov to 7 Dec and a `weekclose` row; sessions unchanged; revert puts every field back (`differs: []`) |
| `replay-2026-11-15.json` | nothing to repair | nothing to repair |
| `sides-2026-11-15.json` | nothing to repair | nothing to repair |

Full output: `reconcile-dryrun-state-2026-11-17.txt` next to this file.

## Can it be fixed safely?

Yes, within these limits:

* **Additive**: the repair writes derived cycle fields and one `weekclose` row in `S.schedLog`. It never writes a
  session, a record, a grade or the plan, and it does not calibrate (below).
* **Reversible**: the row keeps every field it changed (`prev`), and `schedRevertRepair(id)` puts them back
  exactly (fields that were absent become absent again) and appends an `undo` row. It refuses once a session has
  been logged after the repair, because by then the new week is real history.
* **Off by default**: `SCHED_RECONCILE_LEGACY` in index.html is `false`. While it is off, such a state behaves
  exactly as before this lane.

What the repair does not do, and why:
* It writes **one** review for the whole open stretch, not one per week: rebuilding weekly reviews after the fact
  would mean re-running calibration and block decisions on old weeks, which is not additive.
* **It does not run the cycle-end calibration (the rule, lead, 8 Dec 2026).** The lead's rule: a repair of a stretch
  longer than two weeks skips calibration, the conservative choice, because weeks of drift folded into one "cycle"
  would tune volume landmarks and the climb state on a cycle that never really happened. In code a repair skips it
  **always**: every stretch a repair touches is already over a week long, and calibration writes landmark
  observations and `S.volClimb`, which the revert cannot put back, so skipping keeps the repair exactly reversible.
  The row says so (`calibration: "skipped"`); calibration resumes at the next ordinary weekly close. Checked in
  `tests/specs/asmissed.mjs` 7b (no call, `lmCalRun` and `volClimb` unchanged, revert still exact).

## To switch it on (lead)

1. Run the dry run on real backups you are allowed to read.
2. Set `SCHED_RECONCILE_LEGACY = true` in index.html, run `node tools/native/extract-engine.mjs`, and the gate.
3. The repair then happens on each device the next time it opens, once; the row and its revert stay available.
