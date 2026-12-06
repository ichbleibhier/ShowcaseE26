/* FINISHING A WORKOUT ON THE PHONE DOES WHAT THE WEB APP DOES (native N4).

   Everything index.html's finishWorkout() does once the session is in the log (records,
   stalls, the next loads, on "auto" the raises, cuts and plan sync written into the
   programme, the standing flags, the grade, the cycle) is one function, settleSession().
   The phone runs that same code through the generated engine (packages/core). This spec
   settles the same new session from the same state, in the real web app in Chromium and
   in the engine in plain Node with no browser, and requires the whole resulting state to
   be identical, with progression on "ask" and on "auto". It also checks the settling did
   real work (a grade, progression verdicts, a PR) so equal can't mean "both did nothing",
   and that the web's own Finish button still produces the same settled session. */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { APP_URL, appFile, chromium } from "./_e26.mjs";

let bad = 0;
const ck = (n, c, extra)=>{ console.log((c ? "  ok  " : "  BROKEN  ") + n + (c ? "" : " :: " + (extra || ""))); if(!c) bad++; };
function diffs(a, b, at = "", out = []){
  if(out.length >= 8) return out;
  if(JSON.stringify(a) === JSON.stringify(b)) return out;
  if(a && b && typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b)){
    for(const k of new Set([...Object.keys(a), ...Object.keys(b)])) diffs(a[k], b[k], at + "." + k, out);
    return out;
  }
  out.push(at + "  web=" + JSON.stringify(a)?.slice(0, 160) + "  engine=" + JSON.stringify(b)?.slice(0, 160));
  return out;
}

process.env.TZ = "UTC";
const NOW = Date.parse("2026-11-18T19:30:00Z");
const FX = JSON.parse(readFileSync(appFile("tests/fixtures/state-2026-11-17.json"), "utf8"));

/* The new session: the last pushB again two days later, the first exercise 25 lb heavier
   and one rep more on every set, so there is a record to find and loads to judge. */
function newSession(fx){
  const last = fx.sessions.filter((s)=> s.workoutId === "pushB").slice(-1)[0];
  const s = JSON.parse(JSON.stringify(last));
  Object.assign(s, {id: "finishparity1", date: "2026-11-18", startedAt: NOW - 3600e3, finishedAt: NOW, note: "felt strong"});
  delete s.quality; delete s.progression; delete s.loadCuts; delete s.planSync;
  s.entries.forEach((e, i)=> (e.sets || []).forEach((st)=>{
    const w = parseFloat(st.weight); if(!isNaN(w) && i === 0) st.weight = String(w + 25);
    const r = parseInt(st.reps); if(!isNaN(r) && i === 0) st.reps = String(r + 1);
  }));
  return s;
}
const SESSION = newSession(FX);
/* New notes and flags get random ids (uid()); both sides draw them from the same seeded
   sequence, so a difference is a real one. */
const SEED_SRC = "globalThis.seed = ()=>{ let x = 1234567; Math.random = ()=>{ x = (x * 16807) % 2147483647; return x / 2147483647; }; };";
new Function(SEED_SRC)();

const browser = await chromium.launch();
const web = {};
let migrated, viaButton;
try{
  const page = await browser.newPage({timezoneId: "UTC"});
  await page.route(/^https?:/, r=> r.abort());
  await page.clock.setFixedTime(NOW);
  await page.addInitScript(()=>{
    localStorage.setItem("e26.account", JSON.stringify({id: "E26-X", key: "k".repeat(32), name: "T", createdAt: 1, cloud: false, ns: ""}));
    localStorage.setItem("e26.ns0", "E26-X");
    window.E26_NO_LIVE3D = true;
  });
  await page.goto(APP_URL);
  await page.waitForFunction(()=> typeof S !== "undefined" && !!S && typeof settleSession === "function");
  await page.evaluate(SEED_SRC);
  migrated = await page.evaluate(fx=>{
    Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
    S.active = null; migrate(); applySplit();
    return JSON.stringify(S);
  }, FX);
  for(const mode of ["ask", "auto"]){
    web[mode] = await page.evaluate(([state, sess, mode])=>{
      Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(state)); applySplit();
      S.prefs.progression = mode;
      seed(); const s = JSON.parse(sess);
      S.sessions.push(s); S.sessions.sort((x, y)=> x.startedAt - y.startedAt); S.active = null;
      const cycle = settleSession(s);
      return JSON.stringify({cycle, S});
    }, [migrated, JSON.stringify(SESSION), mode]);
  }
  /* The web's own path: the same session as the active workout, then finishWorkout(). */
  viaButton = await page.evaluate(([state, sess])=>{
    Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(state)); applySplit();
    S.prefs.progression = "auto";
    seed(); const s = JSON.parse(sess);
    S.active = {id: s.id, workoutId: s.workoutId, date: s.date, startedAt: s.startedAt, entries: s.entries, note: s.note, feel: s.feel};
    finishWorkout();
    return JSON.stringify(S.sessions.find((x)=> x.id === s.id));
  }, [migrated, JSON.stringify(SESSION)]);
}finally{ await browser.close(); }

const RealDate = Date;
class FixedDate extends RealDate {
  constructor(...a){ if(a.length) super(...a); else super(NOW); }
  static now(){ return NOW; }
}
const { createEngine } = await import(pathToFileURL(appFile("packages/core/src/engine.generated.js")).href);

console.log("1 - SETTLING A SESSION: THE ENGINE IN NODE AGAINST THE WEB APP");
for(const mode of ["ask", "auto"]){
  globalThis.Date = FixedDate;
  const called = [];
  const E = createEngine(new Proxy({}, {get: (t, k)=> (...a)=>{ called.push(String(k)); return k === "askConfirm" ? Promise.resolve(false) : undefined; }}));
  const st = JSON.parse(migrated);
  E.setState(st);
  st.prefs.progression = mode;
  const s = JSON.parse(JSON.stringify(SESSION));
  seed(); st.sessions.push(s); st.sessions.sort((x, y)=> x.startedAt - y.startedAt); st.active = null;
  const cycle = E.settleSession(s);
  globalThis.Date = RealDate;
  const mine = JSON.stringify({cycle, S: st});
  const a = JSON.parse(web[mode]), b = JSON.parse(mine);
  const ws = a.S.sessions.find((x)=> x.id === SESSION.id);
  ck(`${mode}: it did real work (grade ${ws.quality && ws.quality.grade}, ${(ws.progression || []).length} progression verdicts, ${ws.entries.reduce((n, e)=> n + (e.sets || []).filter((x)=> x.pr).length, 0)} sets marked as records)`,
     !!ws.quality && (ws.progression || []).length > 0 && ws.entries.some((e)=> (e.sets || []).some((x)=> x.pr)));
  ck(`${mode}: the whole state after settling is identical`, mine === web[mode], "\n    " + diffs(a, b).join("\n    "));
  ck(`${mode}: the engine asked the host only to save, toast, render, sync or show the cycle review (${[...new Set(called)].join(", ") || "nothing"})`,
     called.every((c)=> ["save", "saveQuiet", "persist", "toast", "render", "queueSync", "flushHeldCycleReview"].includes(c)));
}
if(JSON.parse(web.ask).S.planLog?.length === JSON.parse(web.auto).S.planLog?.length)
  console.log("  (note: auto wrote nothing extra to the plan for this session)");

console.log("\n2 - THE WEB'S FINISH BUTTON SETTLES THE SAME WAY");
{
  const a = JSON.parse(viaButton), b = JSON.parse(web.auto).S.sessions.find((x)=> x.id === SESSION.id);
  /* finishWorkout() fills a few fields of its own before settling (feel, the session note
     from the screen); the settled parts must be the same. */
  const pick = (s)=> JSON.stringify({q: s.quality, p: s.progression, c: s.loadCuts, y: s.planSync, e: s.entries});
  ck("finishWorkout() gives the same grade, progression, cuts, plan sync and sets", pick(a) === pick(b), "\n    " + diffs(JSON.parse(pick(b)), JSON.parse(pick(a))).join("\n    "));
}
console.log(bad ? ("BROKEN: " + bad) : "all good");
process.exit(bad ? 1 : 0);
