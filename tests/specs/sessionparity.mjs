/* THE SESSION RULES ON THE PHONE ARE THE WEB APP'S OWN (lane E0, family 1).

   packages/core now exports the web's session rules (planEntry, setPrescription, the
   left/right pair rules and the after-the-fact pair conversion, applySwap, the superset
   helpers, planOrderFix and the session editor's lookup). This spec runs ONE scenario,
   the same source text, twice from the same migrated state of
   tests/fixtures/state-2026-11-17.json:
     * in the real web app in Chromium, against its own functions, clock fixed to NOW;
     * in the generated engine in plain Node, clock given by engine.setClock(NOW), with the
       global Date POISONED (Date.now() and new Date() throw), so any read of the wall
       clock the injected clock does not cover fails the run instead of passing by luck.
   Required:
   1. every return value is identical, and the whole state after the scenario is identical;
   2. the scenario did real work (targets, a swap in place, a swap that split a row, both
      refusals with the web's words, a pair conversion and its undo, a reorder, a superset
      repair, the editor lookup);
   3. CONTROL: the same engine run with the clock 45 days later gives a different answer
      (the pair conversion's undo stamp, at least), so 1 can fail and the clock is real. */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { APP_URL, appFile, chromium } from "./_e26.mjs";

let bad = 0;
const ck = (n, c, extra)=>{ console.log((c ? "  ok  " : "  BROKEN  ") + n + (c ? "" : " :: " + (extra || ""))); if(!c) bad++; };
function diffs(a, b, at = "", out = []){
  if(out.length >= 10) return out;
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
const NAMES = ["planSlotList", "startSideFor", "activeEntriesFor", "planEntry", "setPrescription",
  "entryPerSide", "pairSidesOf", "pairsConvertDue", "convertPairsPlan", "applyPairsPlan",
  "undoPairsPlan", "applySwap", "supersetInfo", "supersetPair", "supersetRounds", "planSnapOf",
  "planOrderFix", "sessionForEditor"];

/* THE SCENARIO. Plain source, run as-is on both sides: E holds the functions by name, S is
   the state (the web's own S, or the engine's), out collects every answer. */
const SCENARIO = String((E, S, out)=>{
  const J = (x)=> JSON.parse(JSON.stringify(x === undefined ? null : x));
  const log = (en, si)=>{ const st = en.sets[si]; st.weight = "50"; st.reps = "8"; st.rpe = "8"; st.done = true; };
  /* 1. every day's rows, built slot by slot by planEntry, and what each set asks for */
  out.days = {};
  for(const wid of ["pushA", "pullA", "legsA", "pushB", "pullB", "legsB"]){
    const slots = E.planSlotList(wid), side = E.startSideFor(wid), chosen = slots.map((x)=> x.src);
    const rows = slots.map((sl)=> E.planEntry(sl.src, sl.fin, sl.wi, chosen, side));
    out.days[wid] = {
      side, rows: J(rows),
      rx: rows.map((en)=> (en.sets || []).map((_, si)=> J(E.setPrescription(en, si)))),
      perSide: rows.map((en)=> E.entryPerSide(en)),
      sides: rows.map((en)=> (en.sets || []).map((_, si)=> E.pairSidesOf(en, si))),
      ss: rows.map((_, i)=> [E.supersetInfo(rows, i), E.supersetPair(rows, i), E.supersetRounds({entries: rows}, i)]),
      snap: J(E.planSnapOf(slots)),
    };
  }
  /* 2. swaps on a live pullB */
  S.active = {id: "e0-live", workoutId: "pullB", date: "2026-11-18", startedAt: 1, focusIdx: 0,
    entries: E.activeEntriesFor(E.planSlotList("pullB"), E.startSideFor("pullB"))};
  const a = S.active, plain = (i)=> !E.entryPerSide(a.entries[i]);
  const orig0 = a.entries[0].name;
  out.swap = [];
  out.swap.push(["in place", E.applySwap(0, "Machine Row", "chest on the pad", "bench taken"), J(a.entries[0])]);
  const i1 = a.entries.findIndex((en, i)=> i > 0 && plain(i) && !en.superset && !(a.entries[i - 1] || {}).superset && en.sets.length > 1);
  log(a.entries[i1], 0);
  out.swap.push(["split", i1, E.applySwap(i1, "Assisted Pull-up", null, "busy"), a.focusIdx, J(a.entries.slice(i1, i1 + 2))]);
  const ss = a.entries.findIndex((en)=> en.superset);
  log(a.entries[ss], 0);
  out.swap.push(["superset half refused", ss, E.applySwap(ss, "Band Pull-apart", null, null)]);
  const last = a.entries.length - 1;
  a.entries[last].sets.forEach((_, si)=> log(a.entries[last], si));
  out.swap.push(["all logged refused", last, E.applySwap(last, "Hanging Leg Raise", null, null)]);
  out.swap.push(["back to the original", E.applySwap(0, orig0, null, null), J(a.entries[0])]);
  out.swap.push(["no row", E.applySwap(99, "x", null, null)]);
  /* 3. the plan's order on a live pushA: shuffled, then a superset pulled apart */
  const now = E.planSnapOf(E.planSlotList("pushA"));
  const b = {id: "e0-order", workoutId: "pushA", focusIdx: 0, restTimer: {e: 1},
    entries: E.activeEntriesFor(E.planSlotList("pushA"), E.startSideFor("pushA"))};
  b.entries.reverse();
  const news1 = [];
  out.order = [E.planOrderFix(b, now, news1, false), b.entries.map((en)=> en.name), J(news1), b.focusIdx, J(b.restTimer)];
  const first = b.entries.findIndex((en)=> en.superset);
  const partner = b.entries.splice(first + 1, 1)[0];
  b.entries.unshift(partner);          // its partner moved to the top, nothing logged yet
  b.orderOwn = true;                   // your own order: only the pair is repaired
  const news2 = [];
  out.repair = [E.planOrderFix(b, now, news2, false), b.entries.map((en)=> en.name), J(news2), b.focusIdx, J(b.restTimer)];
  out.unchanged = [E.planOrderFix(b, now, [], false)];
  /* 4. plain sets turned into pairs in the stored log, then one undone */
  const hits = [];
  S.sessions.forEach((s, si)=> s.entries.forEach((en, ei)=>{ if(E.pairsConvertDue(en, s)) hits.push([si, ei]); }));
  out.pairs = {hits: hits.length};
  if(hits.length){
    const [si, ei] = hits[0], en = S.sessions[si].entries[ei];
    const alt = E.convertPairsPlan(en, "alt", "L"), both = E.convertPairsPlan(en, "both", "R");
    out.pairs.plans = J([alt, both]);
    out.pairs.applied = E.applyPairsPlan(en, alt);
    out.pairs.after = [E.entryPerSide(en), en.sets.map((_, k)=> E.pairSidesOf(en, k)), E.pairsConvertDue(en, S.sessions[si])];
    const [sj, ej] = hits[hits.length - 1], en2 = S.sessions[sj].entries[ej];
    out.pairs.both = E.applyPairsPlan(en2, E.convertPairsPlan(en2, "both", "R"));
    out.pairs.undo = [E.undoPairsPlan(en2), E.undoPairsPlan(en2)];
  }
  /* 5. the editor's lookup */
  const id = S.sessions[5].id;
  out.editor = [E.sessionForEditor(id) === S.sessions[5], E.sessionForEditor("no such session")];
});

const SEED_SRC = "globalThis.seed = ()=>{ let x = 1234567; Math.random = ()=>{ x = (x * 16807) % 2147483647; return x / 2147483647; }; };";
new Function(SEED_SRC)();

const browser = await chromium.launch();
let migrated, web;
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
  await page.waitForFunction(()=> typeof S !== "undefined" && !!S && typeof sessionForEditor === "function");
  await page.evaluate(SEED_SRC);
  migrated = await page.evaluate(fx=>{
    document.getElementById("splash")?.remove(); try{ OB = null; PF = null; hideModal(); }catch(e){}
    Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
    S.tourDone = true; S.active = null; migrate(); applySplit();
    return JSON.stringify(S);
  }, FX);
  web = await page.evaluate(([state, src, names])=>{
    Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(state)); applySplit();
    const toasts = [];
    toast = (m)=>{ toasts.push(String(m)); };
    const E = {}; names.forEach((n)=>{ E[n] = window[n]; });
    seed();
    const out = {};
    (0, eval)("(" + src + ")")(E, S, out);
    out.toasts = toasts;
    return JSON.stringify({out, S});
  }, [migrated, SCENARIO, NAMES]);
}finally{ await browser.close(); }

const { createEngine } = await import(pathToFileURL(appFile("packages/core/src/engine.generated.js")).href);
const RealDate = Date;
class Poisoned extends RealDate {
  constructor(...a){ if(!a.length) throw new Error("the engine read the wall clock (new Date())"); super(...a); }
  static now(){ throw new Error("the engine read the wall clock (Date.now())"); }
}
function runEngine(at){
  const toasts = [], called = [];
  const E = createEngine({toast: (m)=>{ toasts.push(String(m)); }, save: ()=> called.push("save"),
    saveQuiet: ()=> called.push("saveQuiet"), render: ()=> called.push("render"), queueSync: ()=> called.push("queueSync")},
    {nowMs: ()=> at});
  const st = JSON.parse(migrated);
  globalThis.Date = Poisoned;
  try{
    E.setState(st);
    seed();
    const out = {};
    (0, eval)("(" + SCENARIO + ")")(E, st, out);
    out.toasts = toasts;
    return {json: JSON.stringify({out, S: st}), called};
  }catch(e){ return {error: String(e && e.stack || e), json: "{}", called}; }
  finally{ globalThis.Date = RealDate; }
}

console.log("1 - THE SAME SCENARIO: THE ENGINE IN NODE AGAINST THE WEB APP");
const mine = runEngine(NOW);
ck("the engine took its time only from the injected clock (the poisoned Date never threw)", !mine.error, mine.error);
const A = JSON.parse(web), B = JSON.parse(mine.json);
ck("every return value is identical", JSON.stringify(A.out) === JSON.stringify(B.out), "\n    " + diffs(A.out, B.out).join("\n    "));
ck("the whole state afterwards is identical", JSON.stringify(A.S) === JSON.stringify(B.S), "\n    " + diffs(A.S, B.S).join("\n    "));
console.log(`  (the host was asked to save, render or sync: ${[...new Set(mine.called)].join(", ") || "never"})`);

console.log("\n2 - IT DID REAL WORK");
const o = A.out;
const rxCount = Object.values(o.days).reduce((n, d)=> n + d.rx.flat().filter((x)=> x && (x.reps != null || x.rpe != null || x.match != null)).length, 0);
ck(`setPrescription gave ${rxCount} sets a target of their own (a rebuild's restart, a wave, the weaker side's match)`, rxCount >= 20);
ck("a day has a superset pair and a per-side row", Object.values(o.days).some((d)=> d.ss.some((x)=> x[1])) && Object.values(o.days).some((d)=> d.perSide.some(Boolean)));
ck(`a swap in place renamed the row and kept where it came from (${o.swap[0][2].name} instead of ${o.swap[0][2].swapFrom})`, o.swap[0][1] === true && o.swap[0][2].swapFrom && o.swap[0][2].name === "Machine Row");
ck(`a swap after a logged set split the row (focus ${o.swap[1][3]})`, o.swap[1][2] === true && o.swap[1][4].length === 2 && o.swap[1][4][0].sets.length === 1 && o.swap[1][4][1].name === "Assisted Pull-up");
ck("half a superset with a logged set and a fully logged row are refused, in the web's words",
   o.swap[2][2] === false && o.swap[3][2] === false && o.toasts.length === 2 && /superset/.test(o.toasts[0]) && /already logged/.test(o.toasts[1]), JSON.stringify(o.toasts));
ck("swapping back to the original clears the swap", o.swap[4][1] === true && o.swap[4][2].swapFrom == null);
ck(`the reversed session was put back in the plan's order (${o.order[2].map((x)=> x.k).join(",")})`, o.order[0] === true && o.order[1].join() === o.days.pushA.rows.map((r)=> r.name).join());
ck(`a pulled-apart superset was repaired in your own order (${o.repair[2].map((x)=> x.how || x.k).join("; ")})`, o.repair[0] === true && o.repair[2].length === 1 && o.repair[2][0].k === "edit"
   && o.repair[1].indexOf(o.repair[2][0].how.replace("paired with ", "")) === o.repair[1].indexOf(o.repair[2][0].name) + 1);
ck("a second pass changes nothing", o.unchanged[0] === false);
ck(`plain sets became left/right pairs in the stored log (${o.pairs.hits} candidates)`, o.pairs.hits > 0 && o.pairs.applied === true && o.pairs.after[0] === true && o.pairs.after[2] === false);
ck("and the undo put one back, once", o.pairs.both === true && o.pairs.undo[0] === true && o.pairs.undo[1] === false);
ck("the editor's lookup is the stored session itself, null for an unknown id", o.editor[0] === true && o.editor[1] === null);

console.log("\n3 - CONTROL");
const later = runEngine(NOW + 45 * 86400e3);
ck("the same engine with the clock 45 days later answers differently, so 1 can fail", later.json !== mine.json,
   "the clock changed nothing");
console.log("  (where, now vs 45 days later: " + diffs(B, JSON.parse(later.json)).slice(0, 3).join(" | ") + ")");

console.log(bad ? ("BROKEN: " + bad) : "all good");
process.exit(bad ? 1 : 0);
