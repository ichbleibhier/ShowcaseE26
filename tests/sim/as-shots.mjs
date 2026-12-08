/* LANE AS: screenshots of the scheduling flows on the web, for REPORT.md.
   Run: node tests/sim/as-shots.mjs   (writes docs/native/scheduling/shots/web-*.png) */
import { chromium, APP_URL, REPO } from "../specs/_e26.mjs";
const OUT = REPO + "/docs/native/scheduling/shots/";
const T = (s)=> Date.parse(s);
const at = (d, hm = "09:00")=> T(d + "T" + hm + ":00+01:00");
const PLAN = { name: "Pinned week", custom: true, startDow: 1,
  days: [{id:"push",name:"Push",short:"PU"},{id:"pull",name:"Pull",short:"PL"},{id:"legs",name:"Legs",short:"LG"},
         {id:"upper",name:"Upper",short:"UP"},{id:"lower",name:"Lower",short:"LO"}],
  layout: ["push","pull","legs","rest","upper","lower","rest"] };
const PROGRAM = {
  push: [{name:"Barbell Bench Press", sets:4, reps:"6-8", weight:80}, {name:"Overhead Press", sets:3, reps:"8", weight:40}, {name:"Triceps Pushdown", sets:3, reps:"12", weight:25}],
  pull: [{name:"Barbell Row", sets:4, reps:"8", weight:70}, {name:"Lat Pulldown", sets:3, reps:"10", weight:60}, {name:"Dumbbell Curl", sets:3, reps:"12", weight:12}],
  legs: [{name:"Back Squat", sets:4, reps:"6", weight:100}, {name:"Leg Press", sets:3, reps:"10", weight:150}, {name:"Standing Calf Raise", sets:3, reps:"12", weight:60}],
  upper: [{name:"Incline Dumbbell Press", sets:3, reps:"10", weight:30}, {name:"Cable Row", sets:3, reps:"10", weight:60}],
  lower: [{name:"Romanian Deadlift", sets:3, reps:"8", weight:90}, {name:"Leg Curl", sets:3, reps:"12", weight:40}] };
const sess = (id, wid, day)=> ({id, workoutId: wid, date: day, startedAt: at(day, "17:00"), finishedAt: at(day, "18:00"),
  entries: (PROGRAM[wid] || []).map((e)=> ({name: e.name, sets: [1, 2, 3].map(()=> ({reps: "8", weight: String(e.weight), done: true}))}))});
const b = await chromium.launch();
const p = await b.newPage({timezoneId: "Europe/Berlin", viewport: {width: 393, height: 852}, deviceScaleFactor: 2});
await p.route(/^https?:/, (r)=> r.abort());
await p.clock.install({time: at("2026-12-03")});
await p.addInitScript(()=>{
  localStorage.setItem("e26.account", JSON.stringify({id: "E26-X", key: "k".repeat(32), name: "T", createdAt: 1, cloud: false, ns: ""}));
  localStorage.setItem("e26.ns0", "E26-X"); window.E26_NO_LIVE3D = true; });
await p.goto(APP_URL);
await p.waitForFunction(()=> typeof S !== "undefined" && !!S && typeof migrate === "function");
await p.evaluate(([plan, program, sessions])=>{
  document.getElementById("splash")?.remove(); try{ OB = null; PF = null; hideModal(); }catch(e){}
  document.body.classList.remove("ai-open", "onboarding", "pfl-open");
  ["preflight", "aiFull"].forEach((id)=> document.getElementById(id)?.remove());
  S.introSeen = (typeof INTRO_GEN === "number") ? INTRO_GEN : 1;
  S.setup = {name: "T", goal: "muscle", level: "intermediate", gear: "full", at: 1};
  S.tourDone = true; S.tourGen = TOUR_GEN; S.priorAsked = Date.now(); S.geo = "off"; S.sleepAsked = todayStr();
  S.prefs = Object.assign({}, S.prefs, {sleepPrompt: false});
  S.customSplit = plan; applySplit(); Object.assign(S.program, program);
  S.sessions = sessions; S.cycleStart = new Date("2026-11-30T06:00:00").getTime(); S.cycleV2 = true;
  S.lastCycle = {start: S.cycleStart - 7 * 864e5, end: S.cycleStart}; S.cycleManual = false;
  S.restDays = []; S.skipLog = ["2026-11-09", "2026-11-16", "2026-11-23"]; S.restLog = []; S.restDeleted = []; S.override = null; S.schedLog = [];
  fillMissedRestDays(Date.now()); recomputeCycle(false); save(); TAB = "today"; render(); try{ glassSync(); }catch(e){}
}, [PLAN, PROGRAM, [sess("s1", "push", "2026-11-30"), sess("s2", "pull", "2026-12-01")]]);
const clean = ()=> p.evaluate(()=>{ try{ endTour && document.querySelector(".tr-layer, .tour") && endTour(false); }catch(e){} document.querySelectorAll(".intro-legacy, #moveNotice").forEach((e)=> e.remove()); });
const shot = async (name, sel)=>{ await clean(); await p.waitForTimeout(1500);
  if(sel) await p.evaluate((sel)=> document.querySelector(sel)?.scrollIntoView({block: "center"}), sel);
  await p.waitForTimeout(300); await p.screenshot({path: OUT + name}); console.log("wrote", name); };
await shot("web-1-rest-day-offer.png", ".sch");
await p.evaluate(()=>{ const d = document.querySelector(".sch-why"); if(d) d.open = true; });
await shot("web-2-why-this.png", ".sch-why");
await p.evaluate(()=> openSchedPreview("makeup"));
await shot("web-3-preview.png");
await p.evaluate(()=> document.querySelector("[data-schedyes]").click());
await shot("web-4-applied-with-undo.png", ".sch-done");
await p.evaluate(()=>{ schedUndo(schedUndoable().id); TAB = "sync"; SET_PAGE = "week"; render(); window.scrollTo(0, 0); });
await shot("web-5-settings-week.png");
await p.evaluate(()=> window.scrollTo(0, 99999));
await shot("web-6-settings-coverage-patterns.png");
await b.close();
