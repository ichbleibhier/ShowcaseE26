/* LANE AS, PHASE 1: THE REAL USER'S MISSED WORKOUT, REPRODUCED ON THE OLD CODE.

   A plan pinned to weekdays (what an imported plan that names its days gets):
     Mon Push, Tue Pull, Wed Legs, Thu rest, Fri Upper, Sat Lower, Sun rest.
   He trains Monday and Tuesday, misses Wednesday, and on Thursday (a rest day) wants to
   do Legs. Three ways the app can meet him on Thursday:

     A. the web app opened fresh on Thursday (a cold start runs migrate());
     B. the web app left open in the background since Wednesday evening and brought back
        on Thursday (what an iPhone home-screen app usually does);
     C. the phone app (packages/core engine, the way mobile/src/ui/today/rest.ts asks).

   Prints what each one offers. Run: node tests/sim/as-repro.mjs
   This is a probe, not a spec: it reports the behaviour of whatever index.html it is run
   against. tests/specs/asmissed.mjs holds the assertions the fix must meet. */
import { chromium, APP_URL } from "../specs/_e26.mjs";
import { createEngine } from "../../packages/core/src/engine.ts";

const T = (s)=> Date.parse(s);
const MON = "2026-11-30", TUE = "2026-12-01", WED = "2026-12-02", THU = "2026-12-03";
const PLAN = {
  name: "Pinned PPL+UL", custom: true, startDow: 1,
  days: [{id:"push",name:"Push",short:"PU"},{id:"pull",name:"Pull",short:"PL"},{id:"legs",name:"Legs",short:"LG"},
         {id:"upper",name:"Upper",short:"UP"},{id:"lower",name:"Lower",short:"LO"}],
  layout: ["push","pull","legs","rest","upper","lower","rest"],
};
const sess = (id, wid, day)=> ({id, workoutId: wid, date: day, startedAt: T(day + "T17:00:00"),
  finishedAt: T(day + "T18:00:00"), entries: [{name: "Bench Press", sets: [{reps: "8", weight: "60", done: true}]}]});

const browser = await chromium.launch();
const page = await browser.newPage({timezoneId: "Europe/Berlin", viewport: {width: 390, height: 900}});
await page.route(/^https?:/, (r)=> r.abort());
await page.clock.install({time: T("2026-12-02T20:00:00+01:00")});
await page.addInitScript(()=>{
  localStorage.setItem("e26.account", JSON.stringify({id: "E26-X", key: "k".repeat(32), name: "T", createdAt: 1, cloud: false, ns: ""}));
  localStorage.setItem("e26.ns0", "E26-X"); window.E26_NO_LIVE3D = true;
});
await page.goto(APP_URL);
await page.waitForFunction(()=> typeof S !== "undefined" && !!S && typeof migrate === "function");
/* Wednesday evening: the plan, Monday's and Tuesday's sessions, the cycle opened on Monday. */
const seeded = await page.evaluate(([plan, s1, s2, mon])=>{
  document.getElementById("splash")?.remove(); try{ OB = null; PF = null; hideModal(); }catch(e){}
  document.body.classList.remove("ai-open", "onboarding");
  S.setup = {name: "T", goal: "muscle", level: "intermediate", gear: "full", at: 1};
  S.tourDone = true; S.geo = "off"; S.sleepAsked = todayStr();
  S.prefs = Object.assign({}, S.prefs, {sleepPrompt: false});
  S.customSplit = plan; applySplit();
  ROTATION.forEach((w)=>{ S.program[w] = [{name: "Bench Press", sets: 3, reps: "8-12", weight: 60}]; });
  S.sessions = [s1, s2]; S.cycleStart = new Date(mon + "T06:00:00").getTime(); S.cycleV2 = true;
  S.lastCycle = {start: S.cycleStart - 7 * 864e5, end: S.cycleStart};
  S.cycleManual = false; S.restDays = []; S.skipLog = []; S.restLog = []; S.restDeleted = []; S.override = null;
  recomputeCycle(false); save(); TAB = "today"; render();
  return JSON.parse(JSON.stringify(S));
}, [PLAN, sess("s1", "push", MON), sess("s2", "pull", TUE), MON]);

const look = ()=> page.evaluate(()=>({
  today: todayStr(), rest: isRestToday(), wid: todaysWorkoutId(), pointer: ROTATION[S.pointer],
  skips: (S.skipLog || []).slice(), rests: (S.restDays || []).slice(),
  offer: !!document.getElementById("restSkipTrain"),
  offerText: document.getElementById("restSkipTrain")?.textContent.trim() || null,
  startable: !!document.querySelector("[data-start], #startBtn, .dg-start, [data-dg-start]"),
  restCard: !!document.querySelector(".dg-restcard"),
  locked: ROTATION.map((w, i)=> w + ":" + (slotIsLocked(i) ? "locked" : slotIsPast(i) ? "past" : "open")).join(" "),
}));

console.log("WEDNESDAY 20:00 (Legs not done):", JSON.stringify(await look()));

/* B. Background resume: the clock moves to Thursday morning, no reload. */
await page.clock.setFixedTime(T("2026-12-03T09:00:00+01:00"));
await page.evaluate(()=>{ document.dispatchEvent(new Event("visibilitychange")); render(); });
const b = await look();
console.log("\nB. THURSDAY 09:00, RESUMED FROM THE BACKGROUND:", JSON.stringify(b, null, 1));

/* A. Cold start on Thursday. */
await page.reload();
await page.waitForFunction(()=> typeof S !== "undefined" && !!S && typeof migrate === "function");
await page.evaluate(()=>{ document.getElementById("splash")?.remove(); try{ OB = null; PF = null; hideModal(); }catch(e){}
  document.body.classList.remove("ai-open", "onboarding"); TAB = "today"; render(); });
const a = await look();
console.log("\nA. THURSDAY 09:00, OPENED FRESH:", JSON.stringify(a, null, 1));
/* D. He never gets to Legs: Friday Upper, Saturday Lower, then next Monday and Tuesday. */
const d = await page.evaluate(([seed])=>{
  Object.keys(S).forEach((k)=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(seed))); applySplit();
  const mkS = (id, w, day)=> ({id, workoutId: w, date: day, startedAt: new Date(day + "T17:00:00").getTime(),
    finishedAt: new Date(day + "T18:00:00").getTime(), entries: []});
  S.sessions.push(mkS("s3", "upper", "2026-12-04"), mkS("s4", "lower", "2026-12-05"),
                  mkS("s5", "push", "2026-12-07"), mkS("s6", "pull", "2026-12-08"));
  recomputeCycle(false);
  return {cycleDone: S.cycleDone.map((i)=> ROTATION[i]), pointer: ROTATION[S.pointer],
    cycleStart: new Date(S.cycleStart).toISOString().slice(0, 10), sessionsCounted: S.cycleDone.length, sessionsSince: S.sessions.length};
}, [seeded]);
console.log("\nD. A WEEK LATER, LEGS STILL NOT DONE:", JSON.stringify(d));
await browser.close();

/* C. The phone: the same Wednesday state, the engine asked on Thursday as rest.ts asks it. */
process.env.TZ = "Europe/Berlin";
const st = JSON.parse(JSON.stringify(seeded));
const E = createEngine({}, {nowMs: ()=> T("2026-12-03T09:00:00+01:00")});
E.setState(st);
const skip = (st.skipLog || []).slice();
const rest = E.isRestToday();
console.log("\nC. THE PHONE ON THURSDAY:", JSON.stringify({rest, skipLog: skip,
  offerTrain: skip.length > 0 && rest, fillMissedRestDaysInEngine: typeof E.fillMissedRestDays === "function"}));
