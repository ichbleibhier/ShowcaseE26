# Scheduling audit (lane AS, phase 1)

Branch `claude/adaptive-schedule`, from `claude/native-staging` at 7ca435d. Everything below was read in
`index.html` (line numbers as of 7ca435d) and `mobile/`, and the central finding is reproduced by
`tests/sim/as-repro.mjs` (run it: `node tests/sim/as-repro.mjs`).

## 1. The short answer: why the user could not do his missed workout

There are two ways a plan's rest days are placed, and the user's plan almost certainly used the second one:

* **Rolling** (the default, and every built-in split): a rest sits *after N training days*. A missed day moves
  nothing, so the next day simply shows the missed workout again. In this mode the user's problem does not
  happen.
* **Pinned to weekdays** (`customSplit.startDow` set and a 7-slot layout; every imported plan that names its
  days gets this): the weekday decides. `todaysWorkoutId()` returns the weekday's workout, and
  `scheduledRestToday()` returns true on the weekday's rest, whatever happened before.

On a pinned rest day the only way to train is the "You missed a workout this cycle, train Legs instead" card.
That card is drawn only when `skipsThisCycle()` is not empty, and a skip is written in exactly one place:
`fillMissedRestDays()`, called from `migrate()`, which runs on a **cold start** only. So:

| How the user met Thursday | What the app showed | Way to train Legs |
|---|---|---|
| A. Web app opened fresh on Thursday | Rest day + "Train Legs instead" | Yes, one tap |
| B. Web app left in the background since Wednesday and brought back (normal for a home-screen app on iPhone) | Rest day, **no offer**: `skipLog` is empty because migrate() did not run | **None.** Every plate on the strip is locked (`slotIsLocked`: pinned rest locks all), the rest card has no button, "choose my own day" is off by default and also refuses on a pinned rest |
| C. Phone app (Expo) | Rest day, **no missed card**: the phone never calls fillMissedRestDays (it is not in the engine's ROOTS) | Only a generic quiet "Train today instead" button that does not say which workout |

Probe output on the old code (Berlin time, plan Mon Push / Tue Pull / Wed Legs / Thu rest / Fri Upper /
Sat Lower / Sun rest; Push and Pull done, Legs missed):

```
B. THURSDAY 09:00, RESUMED FROM THE BACKGROUND: rest true, skips [], offer false,
   startable false, plates "push:past pull:past legs:locked upper:locked lower:locked"
A. THURSDAY 09:00, OPENED FRESH: rest true, skips ["2026-12-02"], offer "Train Legs instead"
C. THE PHONE ON THURSDAY: rest true, skipLog [], offerTrain false, fillMissedRestDays not in engine
```

So whether the user could recover depended on whether iOS had happened to evict the page overnight. In case B
the only exits were "reset cycle" (which throws away the week's ticks) or editing the rest-day layout by hand,
which is plausibly what the outside script did.

### And it gets worse the week after (case D)

A pinned week and a rolling cycle are two different clocks, and the app runs both. `recomputeCycle()` closes a
cycle only when **every** rotation day has a session since `cycleStart`, and it counts each workout once. Miss
Legs and never make it up, and:

```
D. A WEEK LATER, LEGS STILL NOT DONE: cycleDone [push, pull, upper, lower], pointer legs,
   cycleStart 2026-11-30, 6 sessions since the start, 4 counted
```

Week 2's Push and Pull are not counted; the cycle stays open until Legs is done; the end-of-cycle review then
covers two weeks; the rest card on every pinned rest day says "Your rotation picks back up tomorrow with
Legs" when tomorrow is pinned to something else. This is exactly the "repeatedly missing the same workout"
worry in the brief, and the app has no way to see it as a pattern.

## 2. How scheduling works now

### State (all in `S`, synced as one document; see `mergeDiskInto`)

| Field | Meaning | Written by |
|---|---|---|
| `splitId` / `customSplit` | the split: `days[]`, `layout[]` (ids and `"rest"`), optional `startDow` | split picker, builder, import |
| `splitLayout` | the user's own layout edit for the current split key | rest-day editor |
| `pointer` | index into `ROTATION` of the next workout; **derived** as the first not-done slot | `recomputeCycle` |
| `cycleStart`, `cycleDone[]`, `lastCycle`, `cycleManual` | the open cycle and which rotation slots have a session in it | `recomputeCycle`, reset, plan changes |
| `restDays[]` | rest dates spent in the current cycle (pruned against `cycleStart`) | `takeRestDay`, `fillMissedRestDays` |
| `restLog[]`, `restAuto[]` | all-time rest dates; which ones the app filled in | same |
| `skipLog[]` | all-time dates that were training days with nothing logged | `fillMissedRestDays` only |
| `restDeleted[]` | tombstones: "I trained / this was not a rest"; also used as "train instead today" | release functions, `restSkipTrain` |
| `override` | `{date, workoutId}`: do another day of the plan today without spending the pointer | `pickDayToday`, only when `prefs.dayOrder === "any"` |
| `prefs.restMode` | `"floating"` = rests are credits you spend; otherwise positions in the layout | import, settings |
| `prefs.dayOrder` | `"fixed"` (default) or `"any"` | import, settings |
| `sessions[]` | `{id, workoutId, date, startedAt, finishedAt, entries}`; `date` is the local day it was started | `finishWorkout` / phone `settleSession` |
| `planLog[]` | every plan change with a before/after, for "put back" | `logPlanChange` |

Merging: sessions union by id with tombstones; `restLog/restDays/restDeleted/restAuto/skipLog` union as sets;
the plan is taken from the copy with the newer edit. Nothing records *which workout* a missed day was meant to
be, nor that a session was done *in place of* another day.

### Decisions

* `todaysWorkoutId()` (index.html 20268; ported by hand to `packages/core/src/schedule.ts`): override, else
  the pinned weekday's workout, else `ROTATION[pointer]`.
* `restSchedule()` / `restStatus()` (10291-10390): each rest is "after N training days"; a trailing rest wraps
  to the start of the next cycle. Satisfied by a rest date on or after its anchor; "missed" once the rotation
  passes it.
* `scheduledRestToday()` (10403): pinned week = weekday says rest; otherwise the due rest, unless a session is
  logged today or today is tombstoned.
* `fillMissedRestDays()` (10569): on cold start, each past day without a session (up to 14) becomes a rest if
  `restOwedNow()` (the count-based schedule, also used for pinned weeks), else a skip.
* `recomputeCycle()` (57991): `cycleDone` from sessions since `cycleStart`; full cycle closes, writes the review,
  pointer back to 0; otherwise pointer = first not-done slot.
* `slotIsPast/slotIsLocked/pickDayToday`: the strip only runs forward; free choice only with `dayOrder: "any"`.

### Surfaces

* Web Today rest branch (40633): rest card, the missed card (`#restSkipTrain`, `#restSkipKeep`; the dismiss is
  not persisted), tomorrow's preview.
* Web strip `cycleSlots()` / `plateStrip()`; History calendar marks `hx-skip` "missed".
* Phone Today (`mobile/src/app/(tabs)/index.tsx`) + `ui/today/RestDay.tsx` + `ui/today/rest.ts`: the same
  rules through the engine, except the gap filler.

## 3. Capabilities and limits found

What works and should be kept:
* Rest positions vs credits, the wrapped trailing rest, tombstones that survive sync, auto-filled rests marked
  as such, skips distinct from rests (no guilt colour), the 14-day cap on back-filling, the derived pointer.
* A real muscle model already exists: `musclesFor()` / `muscleFrac()` with fractional credit (direct 1.0,
  synergists 0.3-0.6, grip and bracing excluded), anchored to Pelland et al. 2025's fractional counting.
  `programWeeklySets()` and `planSessionSets()` give planned sets per muscle. All of it is in the generated
  engine already.
* Goals and level live in `S.setup.goal` / `S.setup.level`; readiness, check-ins (sleep, energy) and niggles
  (`activeHurts`) exist.

Limits (each one is something the new design must answer):
1. **Missed days are only noticed on a cold start**, and never on the phone.
2. **Pinned weeks mix two clocks**: weekday for "what today is", count for rests and cycle closing. One miss
   leaves the cycle open indefinitely and uncounted sessions pile up (case D).
3. **No way to do a missed workout on a pinned training day** unless the global "any order" setting is on.
4. **A skip has no workout attached**: `skipLog` is a date, so the app cannot say *what* was missed, count
   which workout is missed repeatedly, or which muscles went short.
5. **"Train instead" is a tombstone on the rest date**, a second meaning for a list whose job is "this date was
   not a rest". It works, but nothing records that Thursday's Legs was Wednesday's session moved.
6. **The rest card's "tomorrow" is wrong on pinned weeks** (it names the pointer, not tomorrow's weekday).
7. **The offer's dismiss is memory only**: on the phone it is component state; on the web a module `let`.
8. **No pattern detection** (same weekday missed, same workout missed, muscles short), no preview, no undo of
   a schedule change other than the plan log's layout edits.
9. **Parity gap**: the phone's `todaysWorkoutId` is a hand port (`schedule.ts`) kept equal by a spec; the
   missed-workout logic must not be ported by hand a second time.

## 4. What must not break (dependencies checked)

Records, grades, stalls, progression and achievements all key off **sessions** (`workoutId`, `startedAt`,
`date`), never off the schedule. A missed workout done a day late is an ordinary session with the date it was
actually done; nothing in records or progression needs to know it moved. The places that *do* read the
schedule: `recomputeCycle` (cycle ticks, review, calibration at cycle end), `restStatus` (rest ticks), the
History calendar's rest/skip marks, `cycleAnchorDate` (strip weekdays), the end-of-cycle review, the specs
`restdays`, `restcur`, `restpad`, `daypick`, `plancycle`, `restparity`, `dgrest`. Any new field must be
additive and merge as a union or as a newest-wins map.
