# Adaptive scheduling: the design (lane AS, phase 3)

Read AUDIT.md (what was broken) and RESEARCH.md (what the rules rest on) first.

## 1. The model in one paragraph

Three modes (Fixed, Rolling, Adaptive) is one too many. "Adaptive" is not a third way to place workouts on a
calendar; it is *help* that either of the other two can have. So Element 26 gets **two ways to schedule**
and **one switch for help**:

| | **Same days each week** (was "Fixed", the pinned week) | **In order** (was "Rolling", the default rotation) |
|---|---|---|
| What decides today | the weekday | the next workout not done yet |
| A missed workout | stays missed; you may do it on a rest day, swap it in, or let it go | is simply still next; nothing is lost |
| Rest days | on their weekdays | after N training days, as now |
| Risk | the same workout missed again and again | the week drifts around the calendar |

**Help** (on by default, one switch to turn off) adds: a missed-workout card at the right moment with a
preview and undo, a plain "Why this?" built only from the person's own data, a muscle coverage view, and
pattern suggestions. Help never changes the plan by itself.

And one personal preference covers the owner's habit and the user's habit, in their words:
**"When I miss a workout"**: *Ask me* (default) / *Let it go and carry on* / *Fit it in when I can*.

## 2. Decision rules (deterministic, in the shared engine)

Inputs: the plan (split, layout, startDow), sessions, rest/skip logs, the new `schedLog`, check-ins and
niggles that already exist, `S.setup.goal` / `level`, and the clock. No new health data is collected.

### 2.1 What counts as missed

`schedMissed(now)` is computed **live** (not only on a cold start; this is the core fix):
* Same days each week: every past day in the last 7 days whose weekday slot is a workout, with no session that
  day and no later session of the same workout in this week, that has not been resolved in `schedLog`
  (made up, let go). Each item is `{date, workoutId}`: *what* was missed, not just a date.
* In order: nothing is ever lost, so nothing is "missed" in the sense of a workout to place. Days without
  training are still written as skips for History, as today.
* Older than 7 days: let go automatically (RESEARCH 1.3: no backlog).

The old gap filler (`fillMissedRestDays`) now also runs when the app comes back from the background and when
the phone opens, so `skipLog` and the History calendar no longer depend on iOS evicting the page.

### 2.2 What to offer today (`schedOffer(now)`)

Returns `null` (nothing to say) or one offer `{kind, workoutId, fromDate, today, options[], why[]}`.
Only Same-days plans get offers; an In-order plan never needs one.

1. Nothing missed, or help is off, or a workout is in progress, or today already has a session: `null`.
2. A pain/illness niggle is active or today's energy check-in is "Empty"/"Low": the offer leads with
   **Rest today** and says why. (Safety, RESEARCH 2.)
3. **Today is a rest day** and a workout was missed earlier this week (any day since the week began; the
   first draft said "the last 2 days", and the simulation showed that let a Monday miss go every single
   week, see REPORT.md). Among the missed workouts, newest first, the first that does not overlap is offered:
   - default **Do Legs today** (make-up), unless *overlap*: Legs' main muscles were the main muscles of the
     session done yesterday (then the default is **Keep the rest**), or they are tomorrow's workout's main
     muscles and those muscles are NOT behind over the last two weeks (also **Keep the rest**). When they
     are behind, the deficit outweighs the rule of thumb and the make-up stays the default, with that reason
     shown. "Do it today" is always available.
   - other options: *Keep the rest day*, *Let it go*.
4. **Today is a training day** (Same days) and something was missed in the last 2 days:
   - default **Do today's workout** (the plan's day), with *Do Legs instead* (today's workout then becomes the
     missed one, offered on the next rest day; no session is ever doubled), and *Let Legs go*.
5. Preference *Let it go*: no card at all; the miss is resolved as let go automatically. Preference *Fit it in*:
   on a rest day the make-up is applied without asking, with an undo toast/notice ("Legs moved to today.
   Undo"), still subject to rule 2 and the overlap rule.

Never: two workouts on one day, extra sets, more than one missed workout carried, a make-up into a day that
already has a session.

### 2.3 Overlap (the only recovery rule)

"Main muscles" of a workout = muscles given at least half as many fractional sets as the workout's
most-trained muscle, and at least 2, using the app's `muscleFrac`. Two workouts overlap when they share a main muscle. Labelled as a heuristic in "Why this?".

### 2.4 Coverage (`schedCoverage(now)`)

Per muscle over the last 14 days: *planned* fractional sets (the plan's sessions that fell in that window by
the schedule) vs *done* fractional sets (sessions logged, warm-ups excluded, `muscleFrac`). Shown as bands:
**on track** (done ≥ 80% of planned), **a bit light** (50-80%), **short** (< 50% and below 6 sets in 14 days,
the app's maintenance floor of 3 a week). Muscles the plan does not train are not judged. Indirect work
counts at its fraction, so a missed arms day after heavy pulling and pressing often reads "a bit light", not
"short", and the copy says exactly that.

### 2.5 Patterns (`schedPatterns(now)`), suggestions only

Over the last 6 weeks, each needs 3+ occurrences:
* the same weekday missed ("Mondays are often missed") → *Move Monday's workout to another day* (preview the new
  week, apply writes a layout change through the existing `setSplitLayout` + `logPlanChange`, undo through the
  plan log).
* the same workout missed → *Swap its day with another*.
* a muscle short in 2 of the last 3 fortnights → *see coverage*; no automatic plan edit.
* a Same-days plan with 3+ make-ups in 6 weeks → *Switch to In order*.
Each can be dismissed; a dismissal lasts until the evidence doubles.

## 3. Data (additive, sync-safe)

| Field | Shape | Merge |
|---|---|---|
| `S.schedLog` | `[{id, at, kind: "makeup" \| "letgo" \| "swap" \| "undo", date, workoutId, from, undoes?}]` | union by `id` (append-only) |
| `S.prefs.schedHelp` | `true` / `false` (default true) | with prefs, as now |
| `S.prefs.missedHabit` | `"ask"` / `"letgo"` / `"fit"` (default ask) | with prefs |
| `S.schedDismiss` | `{patternKey: atMs}` | newest wins per key |

A make-up is applied as the existing `S.override = {date, workoutId}` (so `todaysWorkoutId` on both apps
already answers it), plus the tombstone on a rest date (the existing "train instead" mechanism), plus a
`schedLog` row that says which planned date it came from. The session itself is an ordinary session with its
real date: records, grades, progression, achievements, analytics and History read it exactly as before.
Undo appends an `undo` row and clears the override/tombstone if nothing was logged yet; once a session exists
it is history and is never rewritten.

Planned date vs actual date: planned = the `from` of the make-up row (or the weekday slot); actual = the
session's own `date`. Missed = `schedMissed`; skipped = `skipLog` (a day without training); let go = a `letgo`
row; rescheduled = `makeup`/`swap` rows; partial = a session with undone sets (already visible); extra = a
session with no slot that day (unchanged); rest = `restLog`.

## 4. Same-days cycles close with the week (fixes AUDIT case D; owner decision 22b)

A Same-days plan's cycle closes at the END OF SUNDAY (local Monday 00:00, whatever weekday the plan's layout
starts on), done or not, instead of staying open until every workout has been done. The close is written as
a `weekclose` row in `schedLog`; the end-of-cycle review then describes one week. In-order plans are
unchanged. `schedWeekReport()` gives every plan, either way of scheduling, a calendar-week "planned against
done" line with misses named (Settings > Your week, "Last week").

Existing users: a pinned cycle left open by the old rule (opened before last week) is NOT closed by itself.
`schedReconcilePreview()` and `tests/sim/as-reconcile.mjs` are the dry run (read-only; sessions are never
touched); the repair is the constant `SCHED_RECONCILE_LEGACY` in index.html, off until the lead reviews it.

## 5. Screens

Web (Editorial look, inside Today's existing rest/notice area, the hero untouched):
* **Rest-day card** (replaces the old "You missed a workout" card): "Legs didn't happen yesterday." /
  "Today is a rest day. Doing Legs today fits: nothing you trained yesterday overlaps with it." /
  one cream button *Do Legs today*, text buttons *Keep the rest day* · *Let it go* · *Why this?*.
* **Preview** (a sheet): this week as two hairline rows, *now* and *after*, with the changed day marked; apply /
  cancel. Undo after applying, from the toast and from the card ("Legs is today. Undo").
* **Training-day note**: in the existing folded notices, "Legs was missed on Wednesday. Do it instead today?"
* **Settings → Schedule**: the two ways (with a one-line explanation each), *When I miss a workout*, *Help*
  switch, coverage list, what we've noticed (patterns).

Phone: the same, in `RestDay.tsx` and Settings, with the kit (`mobile/src/ui/editorial`), every word from the
engine so the copy matches.

Copy rules: no guilt ("didn't happen", never "you failed/missed out"), no numbers without meaning, "Why this?"
lines only from facts the engine actually computed.

## 6. What was considered and rejected

* **Redistributing missed volume** into later sessions: no evidence of benefit for a short gap (RESEARCH 1.1,
  1.3), raises fatigue, and breaks progression comparisons. Rejected.
* **A recovery score per muscle**: no individual basis (RESEARCH 1.4). Rejected.
* **A weighted score over options**: replaced by ordered rules; each decision is explainable in one line.
* **Auto-applying pattern changes**: never; suggestions only.

## 7. Owner-level questions (answered 8 Dec 2026)

1. Close a Same-days cycle at the end of the week even with a miss: **yes** (decision 22b: "the training week
   closes automatically at the end of Sunday").
2. Default for "When I miss a workout": **Ask me** (decision 22a: "if you miss a workout it should ask you
   what to do").
3. Names "Same days each week" / "In order": **fine** (lead).
4. Redistributing missed volume into later sessions: **rejected**, agreeing with the brief ("never compensate
   for missed workouts by performing excessive training volume") and RESEARCH 1.1/1.3: a short gap costs
   little, cramming adds fatigue and breaks progression comparisons.
