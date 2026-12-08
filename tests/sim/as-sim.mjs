/* LANE AS, PHASE 5: SIMULATED LIFTERS, OLD SCHEDULING AGAINST NEW, ON IDENTICAL LIVES.

   SOFTWARE VALIDATION ONLY. Nothing here measures muscle growth: it checks what the scheduler
   does (sessions it lets happen, how evenly workouts and muscles are covered, overlap, backlog,
   whether the cycle keeps counting, whether history is ever rewritten). A better number here
   is not evidence of better gains.

   Each profile is one deterministic "life": a random seed decides, per day, whether the person
   can train and, after a miss, whether they want to make it up. Both systems live the SAME
   life (the same random draws in the same order).

   OLD = the engine as it was at 7ca435d (git show 7ca435d:packages/core/src/engine.generated.js):
     on a pinned rest day training is possible only when the old "you missed a workout" card
     shows, which needs a cold start that day (modelled as 50%, drawn from the same seed).
   NEW = the current engine: missed days recorded live, schedOffer/schedApply, the week close,
     the person's habit ("ask": accepts the engine's best option; "letgo"; "fit").

   Run: node tests/sim/as-sim.mjs            (prints the table, writes docs/native/scheduling/sim-results.json)
   Needs the old engine at tests/sim/.cache/old-engine.generated.js; it is extracted from git on first run. */
process.env.TZ = "UTC";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { createEngine as createNew } from "../../packages/core/src/engine.generated.js";

const HERE = new URL(".", import.meta.url).pathname;
const CACHE = HERE + ".cache/";
if(!existsSync(CACHE + "old-engine.generated.js")){
  mkdirSync(CACHE, {recursive: true});
  writeFileSync(CACHE + "old-engine.generated.js", execFileSync("git", ["show", "7ca435d:packages/core/src/engine.generated.js"], {cwd: HERE + "../.."}));
}
const { createEngine: createOld } = await import(CACHE + "old-engine.generated.js");

const DAY = 864e5;
const START = Date.parse("2026-09-07T00:00:00Z");      // a Monday
const WEEKS = 16;
function rng(seed){ let a = seed >>> 0; return ()=>{ a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const EX = {
  push: [["Barbell Bench Press", 4], ["Overhead Press", 3], ["Triceps Pushdown", 3]],
  pull: [["Barbell Row", 4], ["Lat Pulldown", 3], ["Dumbbell Curl", 3]],
  legs: [["Back Squat", 4], ["Leg Press", 3], ["Standing Calf Raise", 3]],
  upper: [["Incline Dumbbell Press", 3], ["Cable Row", 3], ["Lateral Raise", 3], ["Hammer Curl", 2]],
  lower: [["Romanian Deadlift", 3], ["Leg Curl", 3], ["Leg Extension", 3]],
  arms: [["Dumbbell Curl", 4], ["Triceps Pushdown", 4], ["Lateral Raise", 3]],
  fullA: [["Back Squat", 3], ["Barbell Bench Press", 3], ["Barbell Row", 3]],
  fullB: [["Romanian Deadlift", 3], ["Overhead Press", 3], ["Lat Pulldown", 3]],
  fullC: [["Leg Press", 3], ["Incline Dumbbell Press", 3], ["Cable Row", 3]],
};
const day = (id)=> ({id, name: id[0].toUpperCase() + id.slice(1), short: id.slice(0, 2).toUpperCase()});
const prog = (ids)=> Object.fromEntries(ids.map((w)=> [w, (EX[w.replace(/2$/, "")] || EX.push).map(([name, sets])=> ({name, sets, reps: "8-12", weight: 50}))]));
const PLANS = {
  ppl_ul: {days: ["push", "pull", "legs", "upper", "lower"], layout: ["push", "pull", "legs", "rest", "upper", "lower", "rest"]},
  full3: {days: ["fullA", "fullB", "fullC"], layout: ["fullA", "rest", "fullB", "rest", "fullC", "rest", "rest"]},
  ul4: {days: ["upper", "lower", "upper2", "lower2"], layout: ["upper", "lower", "rest", "upper2", "lower2", "rest", "rest"]},
  ppl6: {days: ["push", "pull", "legs", "push2", "pull2", "legs2"], layout: ["push", "pull", "legs", "push2", "pull2", "legs2", "rest"]},
  bro5: {days: ["push", "pull", "legs", "upper", "arms"], layout: ["push", "pull", "legs", "rest", "upper", "arms", "rest"]},
};
/* attend[dow] = chance the person can train that weekday (0 Sunday). makeup = chance they want to
   make up a miss on a rest day. habit = the new app's "when I miss a workout". */
const P = (name, plan, level, goal, attend, makeup, habit, seed, pinned = true)=> ({name, plan, level, goal, attend, makeup, habit, seed, pinned});
const all = (x)=> [x, x, x, x, x, x, x];
const PROFILES = [
  P("the reported user (PPL+UL, makes misses up)", "ppl_ul", "intermediate", "muscle", all(0.85), 0.8, "ask", 11),
  P("owner's habit (PPL+UL, lets misses go)", "ppl_ul", "intermediate", "muscle", all(0.85), 0, "letgo", 11),
  P("beginner, full body x3", "full3", "beginner", "general", all(0.8), 0.6, "ask", 21),
  P("intermediate, upper/lower, hypertrophy", "ul4", "intermediate", "muscle", all(0.85), 0.6, "ask", 31),
  P("strength-focused, upper/lower, 'fit it in'", "ul4", "intermediate", "strength", all(0.85), 0.7, "fit", 41),
  P("advanced, PPL x2 (six days)", "ppl6", "advanced", "muscle", all(0.9), 0.5, "ask", 51),
  P("strict weekly schedule", "ppl_ul", "intermediate", "muscle", all(0.97), 0.8, "ask", 61),
  P("unpredictable schedule", "ppl_ul", "intermediate", "muscle", all(0.6), 0.7, "ask", 71),
  P("frequent misser", "bro5", "beginner", "muscle", all(0.5), 0.6, "ask", 81),
  P("always misses Mondays", "bro5", "intermediate", "muscle", [0.9, 0.15, 0.95, 0.95, 0.95, 0.95, 0.9], 0.8, "ask", 91),
  P("limited days, consecutive training", "ppl6", "intermediate", "muscle", [0.3, 0.9, 0.9, 0.9, 0.3, 0.3, 0.3], 0.5, "ask", 101),
  P("in order (rolling), frequent misser", "ul4", "intermediate", "muscle", all(0.6), 0.6, "ask", 111, false),
];

function stateFor(pr){
  const pl = PLANS[pr.plan];
  const split = {name: pr.plan, custom: true, days: pl.days.map(day), layout: pl.layout.slice()};
  if(pr.pinned) split.startDow = 1;
  return {setup: {name: "Sim", goal: pr.goal, level: pr.level, gear: "full", at: START},
    customSplit: split, program: prog(pl.days), sessions: [], pointer: 0, cycleStart: START, cycleV2: true,
    cycleDone: [], restDays: [], restLog: [], skipLog: [], restDeleted: [], override: null, schedLog: [],
    prefs: {units: "kg", missedHabit: pr.habit, warmups: "off"}, checkins: {}, hurts: [], planLog: []};
}
function makeSession(st, wid, ms, id){
  const ex = (st.program[wid] || []);
  const d = new Date(ms).toISOString().slice(0, 10);
  return {id, workoutId: wid, date: d, startedAt: ms, finishedAt: ms + 3600e3,
    entries: ex.map((e)=> ({name: e.name, sets: Array.from({length: e.sets}, ()=> ({reps: "10", weight: String(e.weight), done: true}))}))};
}

function live(pr, kind){
  const r = rng(pr.seed);
  const st = stateFor(pr);
  let now = START + 9 * 3600e3;
  const E = (kind === "new" ? createNew : createOld)({}, {nowMs: ()=> now});
  const FILL = createNew({}, {nowMs: ()=> now});
  E.setState(st);
  const frozen = new Map();      // session id -> its JSON right after it was settled
  const out = {sessions: 0, restDayMakeups: 0, missedDays: 0, backlogMax: 0, dupDays: 0, cyclesClosed: 0, stuckDays: 0};
  let lastCycleEnd = null, lastDoneLen = -1, sameDone = 0, n = 0;
  for(let i = 0; i < WEEKS * 7; i++){
    now = START + i * DAY + 9 * 3600e3;
    E.setClock(()=> now);
    const today = new Date(now).toISOString().slice(0, 10);
    /* the same draws for both systems, in the same order, every day */
    const canTrain = r() < pr.attend[new Date(now).getUTCDay()];
    const wantsMakeup = r() < pr.makeup;
    const coldStart = r() < 0.5;
    let wid = null;
    if(kind === "new"){
      E.fillMissedRestDays(now);
      if(E.schedMode() === "days" && E.schedCloseWeek()) E.recomputeCycle(false);
      E.schedAuto();
      out.backlogMax = Math.max(out.backlogMax, E.schedMissed().length);
      const off = E.schedOffer();
      if(canTrain){
        if(E.isRestToday()){
          if(off && off.restDay && wantsMakeup && off.best === "makeup"){ E.schedApply("makeup"); wid = E.todaysWorkoutId(); out.restDayMakeups++; }
        } else wid = E.todaysWorkoutId();
      }
    } else {
      /* old WEB: the gap filler ran only on a cold start (the old phone never ran it, which is
         worse still); the offer card needed a recorded skip. fillMissedRestDays is unchanged by
         this lane, so the new engine's copy runs it on the shared state. */
      if(coldStart){ FILL.setClock(()=> now); FILL.setState(st); FILL.fillMissedRestDays(now); E.setState(st); }
      if(canTrain){
        if(E.isRestToday()){
          const missedThisCycle = pr.pinned && pinnedMissedSinceCycle(st, today);
          if(coldStart && missedThisCycle && wantsMakeup){
            st.restDeleted.push(today); wid = E.todaysWorkoutId(); out.restDayMakeups++;
          }
        } else wid = E.todaysWorkoutId();
      }
    }
    if(wid){
      n++;
      const s = makeSession(st, wid, now + 8 * 3600e3, "s" + n);
      st.sessions.push(s);
      E.setState(st);
      try{ E.settleSession(s); }catch(e){}
      frozen.set(s.id, JSON.stringify(s));
      out.sessions++;
    } else if(!E.isRestToday()) out.missedDays++;
    if(st.sessions.filter((x)=> x.date === today).length > 1) out.dupDays++;
    const end = st.lastCycle && st.lastCycle.end;
    if(end && end !== lastCycleEnd){ out.cyclesClosed++; lastCycleEnd = end; }
    const dl = (st.cycleDone || []).length;
    if(dl === lastDoneLen && wid){ sameDone++; } else sameDone = 0;
    if(sameDone >= 2) out.stuckDays++;           // trained, yet the cycle counted nothing new, twice running
    lastDoneLen = dl;
  }
  /* history integrity: nothing rewrote a session after it was settled */
  out.rewritten = st.sessions.filter((s)=> frozen.get(s.id) !== JSON.stringify(s)).length;
  /* every make-up the new app wrote, including the ones "fit it in" made by itself */
  if(kind === "new") out.restDayMakeups = (st.schedLog || []).filter((x)=> x.kind === "makeup").length;
  out.state = st;
  return out;
}
/* the old card's condition, emulated: a pinned training day this cycle with no session on it */
function pinnedMissedSinceCycle(st, today){
  const from = new Date(st.cycleStart).toISOString().slice(0, 10);
  const lay = st.customSplit.layout, dow0 = st.customSplit.startDow;
  for(let ms = Date.parse(from + "T12:00:00Z"); ; ms += DAY){
    const d = new Date(ms).toISOString().slice(0, 10);
    if(d >= today) return false;
    const w = lay[(new Date(ms).getUTCDay() - dow0 + 7) % 7];
    if(w !== "rest" && !st.sessions.some((s)=> s.date === d)) return true;
  }
}
/* Measuring both histories the same way, with the new engine's own tools (fractional sets,
   main muscles), at the end of the 16 weeks. */
function measure(pr, st){
  const M = createNew({}, {nowMs: ()=> START + WEEKS * 7 * DAY});
  const copy = JSON.parse(JSON.stringify(st));
  M.setState(copy);
  const ids = PLANS[pr.plan].days;
  const per = Object.fromEntries(ids.map((w)=> [w, st.sessions.filter((s)=> s.workoutId === w).length]));
  const counts = Object.values(per);
  /* weekly fractional sets per muscle, planned (the plan once a week) vs done (logged) */
  const main = {};
  ids.forEach((w)=> M.schedMainMuscles(w).forEach((g)=> { main[g] = 1; }));
  const planned = {}, done = {};
  const frac = (name, g)=> { const m = M.musclesFor ? M.musclesFor(name) : null; return m && m[g] || 0; };
  /* musclesFor is not an engine root; schedMainMuscles is, so per-muscle sets are read from
     schedCoverage over the whole window instead */
  void frac;
  let short = 0, light = 0, total = 0;
  for(let w = 2; w <= WEEKS; w += 2){
    M.setClock(()=> START + w * 7 * DAY);
    const cov = M.schedCoverage();
    Object.keys(cov).forEach((g)=> { total++; if(cov[g].band === "short") short++; else if(cov[g].band === "light") light++; });
  }
  /* overlap: sessions on consecutive days sharing a main muscle */
  const byDate = st.sessions.slice().sort((a, b)=> a.startedAt - b.startedAt);
  let overlap = 0;
  for(let i = 1; i < byDate.length; i++){
    const a = byDate[i - 1], b = byDate[i];
    if((b.startedAt - a.startedAt) < 1.5 * DAY){
      const ma = M.schedMainMuscles(a.workoutId), mb = M.schedMainMuscles(b.workoutId);
      if(ma.some((g)=> mb.indexOf(g) > -1)) overlap++;
    }
  }
  void planned; void done; void main;
  return {perWorkout: per, balance: counts.length ? +(Math.min(...counts) / Math.max(1, ...counts)).toFixed(2) : 0,
    shortShare: +(short / Math.max(1, total)).toFixed(2), lightShare: +(light / Math.max(1, total)).toFixed(2), overlap};
}

const rows = [];
for(const pr of PROFILES){
  const o = live(pr, "old"), n = live(pr, "new");
  const mo = measure(pr, o.state), mn = measure(pr, n.state);
  delete o.state; delete n.state;
  rows.push({profile: pr.name, plan: pr.plan, pinned: pr.pinned, habit: pr.habit, old: {...o, ...mo}, new: {...n, ...mn}});
}
const pad = (s, w)=> String(s).padEnd(w);
console.log("SOFTWARE VALIDATION ONLY: scheduling behaviour on identical simulated lives, " + WEEKS + " weeks each. Not a measure of muscle growth.\n");
console.log(pad("profile", 46) + pad("sessions", 12) + pad("rest-day make-ups", 19) + pad("workout balance", 17) + pad("muscle-windows short", 22) + pad("overlap days", 14) + pad("stuck", 9) + pad("dups", 7) + pad("rewritten", 10) + "backlog max");
for(const r of rows){
  const f = (k)=> r.old[k] + " -> " + r.new[k];
  console.log(pad(r.profile, 46) + pad(f("sessions"), 12) + pad(f("restDayMakeups"), 19) + pad(f("balance"), 17) + pad(f("shortShare"), 22)
    + pad(f("overlap"), 14) + pad(f("stuckDays"), 9) + pad(f("dupDays"), 7) + pad(f("rewritten"), 10) + "- / " + r.new.backlogMax);
}
writeFileSync(HERE + "../../docs/native/scheduling/sim-results.json", JSON.stringify({weeks: WEEKS, note: "software validation only", rows}, null, 1));
/* the invariants the brief asks for, checked: a non-zero exit if any breaks */
let bad = 0;
for(const r of rows){
  if(r.new.dupDays) { console.log("BROKEN: two sessions on one day in " + r.profile); bad++; }
  if(r.new.rewritten) { console.log("BROKEN: a settled session was rewritten in " + r.profile); bad++; }
  if(r.new.backlogMax > 7) { console.log("BROKEN: backlog over a week in " + r.profile); bad++; }
  if(r.pinned && r.new.stuckDays > r.old.stuckDays) { console.log("BROKEN: the cycle got stuck more often in " + r.profile); bad++; }
  /* in order: never an offer, never a schedule row (more sessions is expected: missed days are now
     recorded live instead of only on a cold start, so a due rest no longer lingers) */
  if(!r.pinned && (r.new.restDayMakeups || r.new.backlogMax)) { console.log("BROKEN: an in-order plan got schedule offers in " + r.profile); bad++; }
}
console.log(bad ? "\nBROKEN: " + bad : "\nall invariants hold");
process.exit(bad ? 1 : 0);
