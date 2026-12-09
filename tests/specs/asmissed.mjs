/* LANE AS: A MISSED WORKOUT CAN BE DONE, MOVED OR LET GO, ON THE WEB AND THE PHONE ALIKE.

   The reported case (docs/native/scheduling/AUDIT.md): a plan pinned to weekdays, Mon Push,
   Tue Pull, Wed Legs, Thu rest, Fri Upper, Sat Lower, Sun rest. Push and Pull done, Legs
   missed, and on Thursday the app was brought back from the background. It used to show a
   rest day with no way to train (no skip recorded, every plate locked). Required now:
   1. resumed from the background, the missed workout is found and offered by name;
   2. "Do Legs today" previews, applies, makes today Legs, and undoes cleanly;
   3. a session done after a make-up is an ordinary session: nothing rewritten, no doubles,
      no further offer, no undo;
   4. overlap with tomorrow turns the advice to "keep the rest", with the reason;
   5. a training day offers a swap, and the displaced workout becomes the missed one;
   6. "let it go", the "let it go" and "fit it in" habits, help off, and in-order mode;
   7. the week closes a same-days cycle even with a workout missed (audit case D);
   8. coverage bands and a weekday pattern with a move that undoes;
   9. the phone's engine gives the same offer as the web from the same state. */
import { chromium, APP_URL } from "./_e26.mjs";
import { createEngine } from "../../packages/core/src/engine.ts";

let bad = 0;
const ck = (n, c, extra)=>{ console.log((c ? "  ok  " : "  BROKEN  ") + n + (c ? "" : " :: " + (extra || ""))); if(!c) bad++; };
const T = (s)=> Date.parse(s);
const TZ = "Europe/Berlin";
const at = (d, hm = "09:00")=> T(d + "T" + hm + ":00+01:00");
const PLAN = {
  name: "Pinned week", custom: true, startDow: 1,
  days: [{id:"push",name:"Push",short:"PU"},{id:"pull",name:"Pull",short:"PL"},{id:"legs",name:"Legs",short:"LG"},
         {id:"upper",name:"Upper",short:"UP"},{id:"lower",name:"Lower",short:"LO"}],
  layout: ["push","pull","legs","rest","upper","lower","rest"],
};
const PROGRAM = {
  push: [{name:"Barbell Bench Press", sets:4, reps:"6-8", weight:80}, {name:"Overhead Press", sets:3, reps:"8", weight:40}],
  pull: [{name:"Barbell Row", sets:4, reps:"8", weight:70}, {name:"Lat Pulldown", sets:3, reps:"10", weight:60}],
  legs: [{name:"Back Squat", sets:4, reps:"6", weight:100}, {name:"Leg Press", sets:3, reps:"10", weight:150}],
  upper: [{name:"Incline Dumbbell Press", sets:3, reps:"10", weight:30}, {name:"Cable Row", sets:3, reps:"10", weight:60}],
  lower: [{name:"Romanian Deadlift", sets:3, reps:"8", weight:90}, {name:"Leg Curl", sets:3, reps:"12", weight:40}],
};
const sess = (id, wid, day)=> ({id, workoutId: wid, date: day, startedAt: at(day, "17:00"), finishedAt: at(day, "18:00"),
  entries: (PROGRAM[wid] || []).map((e)=> ({name: e.name, sets: [1, 2, 3].map(()=> ({reps: "8", weight: String(e.weight), done: true}))}))});

const b = await chromium.launch();
const p = await b.newPage({timezoneId: TZ, viewport: {width: 390, height: 900}});
const errs = []; p.on("pageerror", (e)=> errs.push(e.message));
await p.route(/^https?:/, (r)=> r.abort());
await p.clock.install({time: at("2026-12-02", "20:00")});
await p.addInitScript(()=>{
  localStorage.setItem("e26.account", JSON.stringify({id: "E26-X", key: "k".repeat(32), name: "T", createdAt: 1, cloud: false, ns: ""}));
  localStorage.setItem("e26.ns0", "E26-X"); window.E26_NO_LIVE3D = true;
});
await p.goto(APP_URL);
await p.waitForFunction(()=> typeof S !== "undefined" && !!S && typeof migrate === "function");
const SEED = await p.evaluate(([plan, program, sessions])=>{
  document.getElementById("splash")?.remove(); try{ OB = null; PF = null; hideModal(); }catch(e){}
  document.body.classList.remove("ai-open", "onboarding");
  S.setup = {name: "T", goal: "muscle", level: "intermediate", gear: "full", at: 1};
  S.tourDone = true; S.geo = "off"; S.sleepAsked = todayStr();
  S.prefs = Object.assign({}, S.prefs, {sleepPrompt: false});
  S.customSplit = plan; applySplit();
  Object.assign(S.program, JSON.parse(JSON.stringify(program)));
  S.sessions = sessions; S.cycleStart = new Date("2026-11-30T06:00:00").getTime(); S.cycleV2 = true;
  S.lastCycle = {start: S.cycleStart - 7 * 864e5, end: S.cycleStart};
  S.cycleManual = false; S.restDays = []; S.skipLog = []; S.restLog = []; S.restDeleted = []; S.override = null; S.schedLog = [];
  S.checkins = {}; S.hurts = [];
  recomputeCycle(false); save(); TAB = "today"; render();
  return JSON.stringify(S);
}, [PLAN, PROGRAM, [sess("s1", "push", "2026-11-30"), sess("s2", "pull", "2026-12-01")]]);
/* A fresh copy of the seeded state at a given time, without a reload. */
const reset = (when, extra)=> p.evaluate(([seed, extra])=>{
  hideModal(); Object.keys(S).forEach((k)=> delete S[k]); Object.assign(S, JSON.parse(seed)); applySplit();
  SCHED_HIDDEN = null;
  if(extra) (0, eval)("(" + extra + ")")(S);
  recomputeCycle(false); TAB = "today"; render();
}, [SEED, extra ? String(extra) : null]).then(()=> null);
/* The move notice opens over the page by itself after boot; the taps go to the element. */
const tap = (sel)=> p.evaluate((sel)=> document.querySelector(sel).click(), sel);
const go = async (when, extra)=>{ await p.clock.setFixedTime(when); await reset(when, extra); };

console.log("1 - BROUGHT BACK FROM THE BACKGROUND ON THE REST DAY, THE MISSED WORKOUT IS OFFERED");
await p.clock.setFixedTime(at("2026-12-03"));
await p.evaluate(()=>{ document.dispatchEvent(new Event("visibilitychange")); });
let r = await p.evaluate(()=>({
  rest: isRestToday(), missed: schedMissed(), skip: (S.skipLog || []).slice(),
  card: !!document.querySelector(".sch"), title: document.querySelector(".sch-t")?.textContent,
  best: document.querySelector(".sch-go")?.dataset.schedopt, label: document.querySelector(".sch-go")?.textContent,
  why: [...document.querySelectorAll(".sch-why li")].map((l)=> l.textContent)}));
ck("CONTROL: Thursday is the plan's rest day", r.rest === true);
ck("the missed day is recorded without a cold start", r.skip.indexOf("2026-12-02") > -1, JSON.stringify(r.skip));
ck("what was missed is a workout, by name", r.missed.length === 1 && r.missed[0].workoutId === "legs" && r.missed[0].date === "2026-12-02", JSON.stringify(r.missed));
ck("the card is on the rest day", r.card && /Legs didn't happen yesterday/.test(r.title || ""), r.title);
ck("and its one main button is to do it today", r.best === "makeup" && r.label === "Do Legs today", r.best + " " + r.label);
ck("\"Why this?\" names only real facts", r.why.length >= 3 && r.why.some((w)=> /planned for Wednesday/.test(w)) && r.why.some((w)=> /rest day/.test(w)), r.why.join(" | "));

console.log("\n2 - PREVIEW, APPLY, UNDO");
const before = await p.evaluate(()=> JSON.stringify(S.sessions));
await tap(".sch-go");
r = await p.evaluate(()=>({modal: !!document.querySelector(".sch-pv"), rows: [...document.querySelectorAll(".sch-pv-r")].map((x)=> x.textContent),
  on: [...document.querySelectorAll(".sch-pv-r.on")].map((x)=> x.textContent)}));
ck("a preview opens before anything changes", r.modal && r.rows.length === 7, JSON.stringify(r.rows));
ck("and it shows only today changing, rest to Legs", r.on.length === 1 && /Thursday.*Rest.*Legs/.test(r.on[0]), JSON.stringify(r.on));
ck("nothing has been written yet", await p.evaluate(()=> (S.schedLog || []).length === 0 && !S.override));
await tap("[data-schedyes]");
r = await p.evaluate(()=>({wid: todaysWorkoutId(), rest: isRestToday(), log: S.schedLog.slice(), ov: S.override,
  undo: !!document.querySelector("[data-schedundo]"), sessions: JSON.stringify(S.sessions)}));
ck("today is Legs", r.wid === "legs" && r.rest === false, r.wid + " " + r.rest);
ck("one row says it came from Wednesday", r.log.length === 1 && r.log[0].kind === "makeup" && r.log[0].from === "2026-12-02", JSON.stringify(r.log));
ck("the sessions are untouched", r.sessions === before);
ck("and an undo is offered", r.undo);
await tap("[data-schedundo]");
r = await p.evaluate(()=>({wid: todaysWorkoutId(), rest: isRestToday(), ov: S.override, tomb: S.restDeleted.slice(),
  rows: schedRows().length, log: S.schedLog.length, card: !!document.querySelector(".sch-go")}));
ck("undo puts the rest day back", r.rest === true && !r.ov && r.tomb.indexOf("2026-12-03") < 0, JSON.stringify(r));
ck("as an appended row, not a deletion", r.log === 2 && r.rows === 0);
ck("and the offer is back", r.card);

console.log("\n3 - DONE AFTER A MAKE-UP, IT IS AN ORDINARY SESSION");
r = await p.evaluate(()=>{
  const row = schedApply("makeup");
  const n = S.sessions.length;
  S.sessions.push({id: "s3", workoutId: "legs", date: todayStr(), startedAt: Date.now(), finishedAt: Date.now() + 3e6, entries: []});
  recomputeCycle(false); render();
  return {n, after: S.sessions.length, missed: schedMissed(), offer: schedOffer(), undo: schedCanUndo(row),
    done: S.cycleDone.map((i)=> ROTATION[i]), legs: S.sessions.filter((s)=> s.workoutId === "legs").length};
});
ck("exactly one session was added, by the person", r.after === r.n + 1 && r.legs === 1);
ck("nothing is missed and nothing is offered", r.missed.length === 0 && r.offer === null, JSON.stringify(r.missed));
ck("a change with a session logged cannot be undone", r.undo === false);
ck("the cycle counts Legs once", r.done.join() === "push,pull,legs", r.done.join());

console.log("\n4 - OVERLAP: WITH YESTERDAY IT ADVISES REST; WITH TOMORROW, A DEFICIT WINS");
await go(at("2026-12-03"), (S)=>{ S.program.upper = [{name: "Back Squat", sets: 4, reps: "6", weight: 100}, {name: "Leg Press", sets: 3, reps: "10", weight: 150}];
  S.sessions.push({id: "sy", workoutId: "upper", date: "2026-12-02", startedAt: new Date("2026-12-02T18:00:00").getTime(),
    entries: [{name: "Back Squat", sets: [{reps: "6", weight: "100", done: true}]}]}); S.skipLog = []; });
r = await p.evaluate(()=>{ const o = schedOffer(); return o && {best: o.best, body: o.body, why: o.why, opts: o.options.map((x)=> x.k)}; });
ck("still offered", !!r, "null");
ck("yesterday worked the same muscles, so keeping the rest is advised", r && r.best === "rest" && /yesterday's session worked the same muscles/.test(r.body), r && r.body);
ck("labelled a rule of thumb, not a measurement", r && r.why.some((w)=> /rule of thumb/.test(w)));
ck("and doing it today is still an option", r && r.opts.indexOf("makeup") > -1);
await go(at("2026-12-03"), (S)=>{ S.program.upper = [{name: "Back Squat", sets: 4, reps: "6", weight: 100}, {name: "Leg Press", sets: 3, reps: "10", weight: 150}]; S.skipLog = ["2026-12-02"]; });
r = await p.evaluate(()=>{ const o = schedOffer(); return o && {best: o.best, body: o.body}; });
ck("tomorrow overlaps, but the muscles are behind: making it up is still advised, and it says why",
   r && r.best === "makeup" && /less work than planned lately/.test(r.body), JSON.stringify(r));
await go(at("2026-12-03"), (S)=>{ S.hurts = [{id: "h1", at: Date.now() - 864e5, exKey: "back squat", level: "sharp", area: "knee"}]; });
r = await p.evaluate(()=>{ const o = schedOffer(); return o && {best: o.best, body: o.body}; });
ck("a niggle makes rest the advice", r && r.best === "rest" && /niggle/.test(r.body), JSON.stringify(r));

console.log("\n5 - A TRAINING DAY OFFERS A SWAP; THE DISPLACED WORKOUT BECOMES THE MISSED ONE");
await go(at("2026-12-04"), (S)=>{ S.skipLog = ["2026-12-02"]; });
r = await p.evaluate(()=>{ const o = schedOffer(); return o && {kind: o.kind, best: o.best, opts: o.options.map((x)=> x.label), today: todaysWorkoutId()}; });
ck("Friday offers Upper as planned, with Legs instead as an option", r && r.kind === "train" && r.best === "today" && r.opts.join("|") === "Do Upper|Do Legs instead|Let Legs go", JSON.stringify(r));
ck("CONTROL: today is Upper before anything is chosen", r && r.today === "upper");
r = await p.evaluate(()=>{ schedApply("swap"); const today = todaysWorkoutId();
  S.sessions.push({id: "s4", workoutId: "legs", date: todayStr(), startedAt: Date.now(), finishedAt: Date.now() + 3e6, entries: []});
  return {today}; });
await p.clock.setFixedTime(at("2026-12-05"));
r = Object.assign(r, await p.evaluate(()=> ({missed: schedMissed(), sat: todaysWorkoutId()})));
ck("Friday became Legs", r.today === "legs");
ck("on Saturday Upper is the missed one and Legs is not", r.missed.length === 1 && r.missed[0].workoutId === "upper", JSON.stringify(r.missed));
ck("and Saturday is still Lower, nothing doubled", r.sat === "lower");

console.log("\n5b - DECISION 22 FOLLOW-UP: THE MISSED CARD IS SHOWN ON REST DAYS ONLY");
await go(at("2026-12-04"), (S)=>{ S.skipLog = ["2026-12-02"]; });
r = await p.evaluate(()=>({today: todaysWorkoutId(), rest: isRestToday(), card: !!document.querySelector("#app .sch"),
  missed: schedMissed().map((m)=> m.workoutId), text: document.getElementById("app").textContent}));
ck("CONTROL: Friday is a training day with Legs missed on Wednesday", r.today === "upper" && !r.rest && r.missed.indexOf("legs") > -1, JSON.stringify({today: r.today, rest: r.rest, missed: r.missed}));
ck("on a training day Today shows just the planned workout: no missed-workout card", r.card === false && !/didn't happen/.test(r.text));
await go(at("2026-12-06"), (S)=>{ S.skipLog = ["2026-12-02"];
  [["fri", "upper", "2026-12-04"], ["sat", "lower", "2026-12-05"]].forEach(([id, w, d])=> S.sessions.push({id, workoutId: w, date: d,
    startedAt: new Date(d + "T17:00:00").getTime(), finishedAt: new Date(d + "T18:00:00").getTime(), entries: []})); });
r = await p.evaluate(()=>({rest: isRestToday(), card: !!document.querySelector("#app .sch"), title: document.querySelector("#app .sch-t")?.textContent,
  off: (schedOffer() || {}).kind}));
ck("the next rest day this week still offers the missed workout", r.rest && r.card && /Legs/.test(r.title || "") && r.off === "rest", JSON.stringify(r));
r = await p.evaluate(()=> schedWeekReport("2026-11-30"));
ck("left alone, it is counted as missed in the week's review", r.missed.some((m)=> m.workoutId === "legs"), JSON.stringify(r.missed));

console.log("\n6 - LET IT GO, THE TWO HABITS, HELP OFF, IN ORDER");
await go(at("2026-12-03"));
r = await p.evaluate(()=>{ const row = schedApply("letgo"); return {row: row && row.kind, missed: schedMissed().length, offer: schedOffer(), rest: isRestToday()}; });
ck("let go: nothing missed, nothing offered, the rest stays", r.row === "letgo" && r.missed === 0 && r.offer === null && r.rest === true, JSON.stringify(r));
await go(at("2026-12-03"), (S)=>{ S.prefs.missedHabit = "letgo"; });
r = await p.evaluate(()=>{ const row = schedAuto(); return {row: row && row.kind, rest: isRestToday()}; });
ck("the \"let it go\" habit lets it go by itself", r.row === "letgo" && r.rest === true, JSON.stringify(r));
await go(at("2026-12-03"), (S)=>{ S.prefs.missedHabit = "fit"; });
r = await p.evaluate(()=>{ const row = schedAuto(); render(); return {row: row && row.kind, wid: todaysWorkoutId(), undo: !!document.querySelector("[data-schedundo]")}; });
ck("the \"fit it in\" habit puts Legs on the rest day, with an undo", r.row === "makeup" && r.wid === "legs" && r.undo, JSON.stringify(r));
await go(at("2026-12-03"), (S)=>{ S.prefs.schedHelp = false; });
r = await p.evaluate(()=>({offer: schedOffer(), card: !!document.querySelector(".sch")}));
ck("help off: no offer and no card", r.offer === null && !r.card);
await go(at("2026-12-03"), (S)=>{ S.prefs.schedMode = "order"; });
r = await p.evaluate(()=>({mode: schedMode(), offer: schedOffer(), wid: todaysWorkoutId(), rest: isRestToday()}));
ck("in order: the missed workout is simply next", r.mode === "order" && r.offer === null && r.wid === "legs" && r.rest === false, JSON.stringify(r));

console.log("\n7 - A SAME-DAYS CYCLE CLOSES WITH ITS WEEK");
await go(at("2026-12-09"), (S)=>{ S.sessions.push(
  {id: "s5", workoutId: "upper", date: "2026-12-04", startedAt: new Date("2026-12-04T17:00:00").getTime(), entries: []},
  {id: "s6", workoutId: "lower", date: "2026-12-05", startedAt: new Date("2026-12-05T17:00:00").getTime(), entries: []},
  {id: "s7", workoutId: "push", date: "2026-12-07", startedAt: new Date("2026-12-07T17:00:00").getTime(), entries: []},
  {id: "s8", workoutId: "pull", date: "2026-12-08", startedAt: new Date("2026-12-08T17:00:00").getTime(), entries: []}); });
r = await p.evaluate(()=>({start: dayKey(S.cycleStart), done: S.cycleDone.map((i)=> ROTATION[i]), end: S.lastCycle && dayKey(S.lastCycle.end),
  review: !!S.lastReview, today: todaysWorkoutId(), n: S.sessions.length}));
ck("the new cycle starts on this week's Monday", r.start === "2026-12-07", r.start);
ck("and counts this week's Push and Pull", r.done.join() === "push,pull", r.done.join());
ck("last week closed with a review", r.end === "2026-12-07" && r.review, JSON.stringify(r));
ck("no session was touched", r.n === 6);

console.log("\n7b - DECISION 22b: THE WEEK ENDS ON SUNDAY; OLD STUCK CYCLES WAIT FOR THE DRY RUN");
await go(at("2026-12-09"), (S)=>{ S.customSplit = Object.assign({}, S.customSplit, {startDow: 3,
  layout: ["legs", "rest", "upper", "lower", "rest", "push", "pull"]}); });
r = await p.evaluate(()=>({start: dayKey(S.cycleStart), row: (S.schedLog || []).find((x)=> x.kind === "weekclose")}));
ck("a plan whose week starts on Wednesday still closes at the end of Sunday", r.start === "2026-12-07", r.start);
ck("and the close is written down, not hidden", !!r.row && r.row.from === "2026-11-30" && r.row.to === "2026-12-07", JSON.stringify(r.row));
/* old data: a state the new rule has never seen (no schedWeekV), its cycle open for weeks */
await go(at("2026-12-23"), (S)=>{ delete S.schedWeekV; });
r = await p.evaluate(()=>({start: dayKey(S.cycleStart), dry: schedReconcilePreview(), n: S.sessions.length}));
ck("a cycle left open since before last week is NOT closed by itself", r.start === "2026-11-30", r.start);
ck("the dry run says what a repair would do", r.dry.stuck && r.dry.legacy && r.dry.weeksOpen === 3 && r.dry.sessionsChanged === 0
   && r.dry.wouldSet.cycleStart === "2026-12-21", JSON.stringify(r.dry));
r.since = await p.evaluate(()=> S.sessions.filter(s=> s.startedAt >= S.cycleStart).length);
ck("and how many sessions fall in the open stretch", r.dry.sessionsSince === r.since
   && r.dry.sessionsSince >= r.dry.sessionsNotCounted, JSON.stringify(r.dry));
/* the repair, run on purpose, then put back: every cycle field exactly as before, sessions untouched */
r = await p.evaluate(()=>{
  const keys = ["cycleStart", "cycleDone", "pointer", "cycleManual", "restDays", "lastCycle", "lastReview", "reviewPending"];
  const snap = ()=> JSON.stringify(keys.map(k=> [k, k in S ? S[k] : "(absent)"]));
  const before = snap(), sess = JSON.stringify(S.sessions);
  const did = schedRepairNow();
  const row = (S.schedLog || []).find(x=> x.kind === "weekclose" && x.legacy);
  const mid = {start: dayKey(S.cycleStart), sameSessions: JSON.stringify(S.sessions) === sess};
  const back = row ? schedRevertRepair(row.id) : false;
  const undo = (S.schedLog || []).find(x=> x.kind === "undo" && row && x.undoes === row.id);
  return {did, hasPrev: !!(row && row.prev), mid, back, same: snap() === before, sessSame: JSON.stringify(S.sessions) === sess, undo: !!undo};
});
ck("the repair closes the stretch and keeps what it changed on its row", r.did && r.hasPrev && r.mid.start === "2026-12-21" && r.mid.sameSessions, JSON.stringify(r));
ck("and reverting it puts every cycle field back exactly, with an undo row", r.back && r.same && r.sessSame && r.undo, JSON.stringify(r));
r = await p.evaluate(()=>{
  const cal = JSON.stringify(S.lmCalRun || null), climb = JSON.stringify(S.volClimb || null);
  let calls = 0; const real = window.runCycleCalibration;
  window.runCycleCalibration = (...a)=>{ calls++; return real(...a); };
  schedRepairNow();
  window.runCycleCalibration = real;
  const row = (S.schedLog || []).filter(x=> x.kind === "weekclose" && x.legacy).pop();
  const out = {calls, said: row && row.calibration, sameCal: JSON.stringify(S.lmCalRun || null) === cal,
               sameClimb: JSON.stringify(S.volClimb || null) === climb, back: schedRevertRepair(row.id)};
  return out;
});
ck("a repair of old data does not run the cycle-end calibration, and says so on its row (lead's rule, RECONCILE.md)",
   r.calls === 0 && r.said === "skipped" && r.sameCal && r.sameClimb && r.back, JSON.stringify(r));
r = await p.evaluate(()=>{
  schedRepairNow();
  const row = (S.schedLog || []).filter(x=> x.kind === "weekclose" && x.legacy).pop();
  S.sessions.push({id: "after", workoutId: "push", date: todayStr(), startedAt: Date.now() + 1000, entries: []});
  return {back: schedRevertRepair(row.id), start: dayKey(S.cycleStart)};
});
ck("a repair is not reverted once a session was logged after it", r.back === false && r.start === "2026-12-21", JSON.stringify(r));
await go(at("2026-12-23"), (S)=>{ S.schedWeekV = 1; });
r = await p.evaluate(()=>({start: dayKey(S.cycleStart), row: (S.schedLog || []).find((x)=> x.kind === "weekclose")}));
ck("but someone back after three weeks away, on a state the new rule has seen, rolls over normally",
   r.start === "2026-12-21" && !!r.row && !r.row.legacy, JSON.stringify(r));
await go(at("2026-12-09"), (S)=>{ S.sessions.push({id: "w1", workoutId: "upper", date: "2026-12-04", startedAt: new Date("2026-12-04T17:00:00").getTime(), entries: []});
  S.schedLog.push({id: "lg", at: 1, kind: "letgo", date: "2026-12-03", workoutId: "legs", from: "2026-12-02"}); });
r = await p.evaluate(()=> schedWeekReport("2026-11-30"));
ck("last week's review counts planned against done and names the miss", r.planned === 5 && r.done === 3
   && r.missed.length === 2 && r.missed.some((m)=> m.workoutId === "legs" && m.how === "letgo"), JSON.stringify(r));
ck("in plain words", /^3 of 5 workouts\. Legs was let go, Lower was not done\.$/.test(r.say), r.say);

console.log("\n8 - COVERAGE AND A WEEKDAY PATTERN");
await go(at("2026-12-03"));
r = await p.evaluate(()=> schedCoverage());
ck("muscles the plan trains have a band", r.quads && r.chest && ["ok", "light", "short"].indexOf(r.quads.band) > -1, JSON.stringify(r).slice(0, 200));
ck("legs missed reads as less than planned", r.quads.band !== "ok", JSON.stringify(r.quads));
await go(at("2026-12-03"), (S)=>{ S.skipLog = ["2026-11-02", "2026-11-09", "2026-11-23"]; });
r = await p.evaluate(()=>{ const pt = schedPatterns().find((x)=> x.kind === "weekday"); return {pt, layout: CYCLE_LAYOUT.slice()}; });
ck("three missed Mondays are a pattern", r.pt && r.pt.dow === 1 && /Mondays are often missed/.test(r.pt.title), JSON.stringify(r.pt));
ck("with a move to a rest day", r.pt && r.pt.action && r.pt.action.k === "move", JSON.stringify(r.pt && r.pt.action));
r = await p.evaluate(()=>{ const row = schedApplyMove(1); const after = CYCLE_LAYOUT.slice(); const u = schedUndo(row.id);
  return {after, u, back: CYCLE_LAYOUT.slice(), plan: (S.planLog || []).length}; });
ck("moving it changes the layout and logs a plan change", r.after[0] === "rest" && r.after.indexOf("push") > 0 && r.plan > 0, JSON.stringify(r.after));
ck("and undo puts the week back", r.u && r.back.join() === PLAN.layout.join(), r.back.join());
await p.evaluate(()=> schedDismiss("dow:1", 3));
ck("a dismissed pattern stays away until the evidence doubles", await p.evaluate(()=> !schedPatterns().some((x)=> x.key === "dow:1")));

console.log("\n9 - THE PHONE'S ENGINE SAYS THE SAME THING FROM THE SAME STATE");
await go(at("2026-12-03"), (S)=>{ S.skipLog = ["2026-12-02"]; });
const webOffer = await p.evaluate(()=> JSON.stringify(schedOffer()));
const state = JSON.parse(await p.evaluate(()=> JSON.stringify(S)));
process.env.TZ = TZ;
const E = createEngine({}, {nowMs: ()=> at("2026-12-03")});
E.setState(state);
const engOffer = JSON.stringify(E.schedOffer());
ck("the same offer, word for word", engOffer === webOffer, engOffer.slice(0, 160) + " vs " + webOffer.slice(0, 160));
const fresh = JSON.parse(SEED);
const E2 = createEngine({}, {nowMs: ()=> at("2026-12-03")});
E2.setState(fresh);
const added = E2.fillMissedRestDays(at("2026-12-03"));
ck("and the phone can now record the missed day itself", added > 0 && fresh.skipLog.indexOf("2026-12-02") > -1, JSON.stringify(fresh.skipLog));

ck("no page errors", errs.length === 0, errs.join(" | "));
await b.close();
console.log(bad ? ("BROKEN: " + bad) : "all good");
process.exit(bad ? 1 : 0);
