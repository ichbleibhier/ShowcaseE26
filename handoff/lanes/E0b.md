# E0b: engine families 4 (Body) and 5 (share snapshot)

Branch `claude/native-engine2`, based on `claude/native-staging` at e30be06. Opus session.

## What I did
* **index.html, three pure refactors** (each read twice; the web's behaviour and words are unchanged):
  * `computeBodyAnalysisAt(now)` split out of `computeBodyAnalysis()`. The old function is now
    `return computeBodyAnalysisAt(analysisTime());`. The per-draw `TAB_ANALYSIS` cache stays in
    `bodyAnalysis()` (the web wrapper); the engine never sets it, so it computes uncached.
  * `bodyFactRows(A)` split out of `viewBodyBody()`: the seven fact rows the Body tab links to and
    `bodyKnowRows` picks the "things to know" from. Called at the same point in the draw.
  * `buildShareSnapshot(opts, at, displayName, analysis)` split out of `shareSnapshot(opts)`, which
    is now `return buildShareSnapshot(opts, Date.now(), accountName(), bodyAnalysis);`.
    `analysis` may be an analysis, a function returning one (the web passes `bodyAnalysis`, so the
    order of reads is the same as before), or null (then `computeBodyAnalysisAt(at)`).
    `displayName` is used only when `S.setup.name` is empty, as `accountName()` was.
    Only difference: `accountName()` is now read every time rather than only when the setup has no
    name. It reads `ACCT` (a top-level `let`) and has no side effects.
* **New roots** (tools/native/extract-engine.mjs), typed in packages/core/src/engine.ts:
  * Family 4: `computeBodyAnalysisAt`, `landmarkCalibration`, `landmarkConfidence`, `bodyStatus`,
    `bodyStatusNow`, `bodyTiles`, `bodyRecoveryTiles`, `bodyFactRows`, `bodyKnowRows`,
    `bodyWeightNow`, `bodyLogList`, `weightTrend`, `checkinsOver`, `recoveryModifier`,
    `readinessToday`, `activeHurts`, `hurtLog`, `planWeekNow`, `unitWord`.
  * Family 5: `buildShareSnapshot`, `shareOpts`, `setShareOpt` (save/queueSync are the existing cuts).
  * New exported types: `BodyAnalysis`, `BodyFactRow`, `ShareOpts`, `ShareSnapshot`.
* **Closure audit** (the UNSURE items in ENGINE-API.md 4-5): the generator reached no browser global.
  Only 537 lines were added to the generated file; most of the Body closure was already in it
  (settleSession). Clock reads in the new code (`checkinsOver`, `readinessToday`, `activeHurts`,
  `deloadDayIn`, `streakNow`, `planWeekNow`) all go through the engine clock; the poisoned-Date
  parity runs prove no wall clock is read. `TAB_ANALYSIS` is copied as `let TAB_ANALYSIS = null`
  and stays null in the engine. No fetch, localStorage or account global (`ACCT`) is reached.
* **Not rooted**: `SHARE_EXTRAS` (a constant; packages/core/test/engine.test.ts requires every root
  to be a function). Its labels are in index.html `SHARE_EXTRAS`; the keys are `shareOpts()`'s.
  If the share screen needs the web's labels, a later E0 change can add a tiny
  `shareExtras()` accessor in index.html.

## Files
index.html, tools/native/extract-engine.mjs, packages/core/src/engine.generated.js (generated),
packages/core/src/engine.ts, packages/core/src/index.ts (type exports), new
packages/core/test/bodyshare.test.ts, new tests/specs/bodyparity.mjs, new tests/specs/shareparity.mjs.
`_e0parity.mjs` needed no change.

## Checks (real numbers, this container)
* `node tools/native/extract-engine.mjs --check`: current (1004 names, 15270 lines).
* bodyparity: 24 ok, 0 broken. 4 steps (morning; a weigh-in, 7 check-ins and an open niggle;
  chest uncalibrated; calibration off and kg). Full analysis and every Body read deep-compared,
  whole state compared, Date poisoned in Node. On the web, `computeBodyAnalysis()`, the draw cache
  `bodyAnalysis()` and its cache hit all equal `computeBodyAnalysisAt(now)`. Control (+2 days) differs.
* shareparity: 112 ok, 0 broken. 3 steps, 7 option sets each (all off, each extra alone, all on with
  7 days, the stored options), a planted sync key, account id, token and endpoint, long notes.
  Allowlist of top-level parts, `of` flags, the web's SHARE_FORBIDDEN patterns, notes empty when
  off and cut to 180/200 when on, 60 exercise notes, display name only without a setup name,
  stored options clamped (days 400 -> 90), `setShareOpt` asks save then queueSync. On the web,
  `shareSnapshot(o)` equals `buildShareSnapshot(o, now, accountName(), bodyAnalysis)` for all 7.
  The analysis argument (absent, object, function) gives one snapshot. Control differs.
* On the final engine: engineparity 12, finishparity 7, finish2parity 17, sessionparity 16,
  restparity 18, planparity 19 checks, all ok.
* packages/core: `npm test` 17/17 (15 before + 2 new), typecheck clean.
* mobile: jest 27 suites, 242/242; `npx tsc --noEmit` clean.
* Full suite `node tests/run.js`: 370/370 specs passed, 0 failures (run on the first commit, the only later change is the setShareOpt root, whose parity specs are listed above and pass).

## What the lead must wire
* Add `bodyparity` and `shareparity` to REQUIRED in tests/run.js (not my file).
* No routes or Stack/Tabs entries from this lane.

## Engine calls for the Body screen (lane E, Sonnet)
Set the engine clock to the device time and pass the same instant:
```ts
const now = Date.now();
engine.setClock(() => now);              // or createEngine(host, { nowMs: () => now })
engine.setState(state);
if (!state.sessions.length) /* empty state, as the web: "Nothing to show yet" */;
const A = engine.computeBodyAnalysisAt(now);         // once per screen draw; memoize per state+now
const status = engine.bodyStatusNow(A);              // verdict: title, line, dot, level, advice
const facts = engine.bodyFactRows(A);                // 7 rows {label, section, value}
const know = engine.bodyKnowRows(facts, "");         // at most 3 things to know (pass a string
                                                     // with data-n="N" when N reminders wait)
const tiles = engine.bodyTiles(A);                   // hard sets, 7-day weight, est. bench, sessions
const recTiles = engine.bodyRecoveryTiles(A);        // recovery, tiredness, load
// per muscle g of Object.keys(A.lm):
A.vol[g], A.lm[g] /* mev/mav/mrv */, A.state[g], A.fat[g], A.rec[g], A.grow[g], A.inj[g];
engine.landmarkCalibration(g); engine.landmarkConfidence(g); engine.readinessToday(A, g);
A.weak;                                              // weak points (act/why/...)
A.totals, A.win.short, A.cyc;                        // whole-body numbers, window, cycle
engine.bodyWeightNow(); engine.bodyLogList(); engine.weightTrend();
engine.checkinsOver(14); engine.recoveryModifier();
engine.activeHurts(); engine.hurtLog(); engine.planWeekNow(); engine.unitWord();
```
Writes (a weigh-in into `S.bodyLog[day] = {w, t}`, a niggle, check-ins) are not rules in this
family: the web's write paths are UI functions (`openBodyLog`, `openHurt`). A later E0 split is
needed if the phone must match their exact fields; until then follow the shapes in the fixture.
Not covered yet: the muscle detail (`openMuscleDetail`, HTML), `runCycleCalibration` (writes
calibration), `quietClean`/quiet findings, the map's METRICS list and colours (constants).

## Engine calls for sharing (lane I)
`engine.shareOpts()`, `engine.setShareOpt(k, v)`, and
`engine.buildShareSnapshot(null, Date.now(), displayName, A)` where `displayName` is the account
name (never the id) and `A` is the Body analysis for the same instant (or null). The web also runs
the forbidden-pattern and 1 MB checks (`shareSnapshotSafe`) before sending; the phone should do the
same before calling the Worker's `/share`.

## Left
* `shareExtras()` labels accessor (see above), Body write rules (weigh-in, niggle), muscle
  detail data, cycle calibration.
* Body tab timing: the web reads the check-ins of the last 14 days by local day. The engine uses
  the device's time zone; parity ran in UTC only.

## On-iPhone checks for docs/native/DEVICE-CHECKS.md
* E0b-a: Body tab numbers (hard sets this week, recovery %, verdict title) match the web app on the
  same account at the same time.
* E0b-b: after midnight local time, the check-ins and "sessions this week" roll over on the same
  day as the web (time zone).
* E0b-c: a coach link made on the phone shows the same plan, volume and records in the web reader,
  and no weight/sleep/niggles/notes unless switched on.
