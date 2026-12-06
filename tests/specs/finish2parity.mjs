/* A WORKOUT LOGGED ON THE PHONE IS GRADED AS THE SAME WORKOUT LOGGED ON THE WEB (lane L5).

   The phone builds its rows at Start with the web's own code (index.html planSlotList +
   activeEntriesFor + planEntry, through the generated engine) and copies every frozen plan
   field into the session at Finish. packages/core/test/native-waved-session.json is that
   session for Push A with a 5/3/1 wave, a plan warm-up ramp, a side mode and a superset
   (mobile/__tests__/finish2golden.test.tsx keeps it current).

   Here the REAL web app, in Chromium at the same moment, starts the same day with its own
   startWorkout(), the same numbers are typed into its rows, and its own finishWorkout()
   grades it. Then the native session is settled by the web app (as a sync would bring it)
   from the same state. Required:
   1. every frozen plan field on every row is the same (setReps, setLoads, setPcts,
      amrapLast, waves, warm, warmups, pct, pctOf, planWeight, rest, superset, sideMode,
      bwOn...). A left/right pair is not in this workout: the phone cannot log one yet
      (handoff/lanes/L5.md), and it leaves the pair fields off (finish2.test.tsx);
   2. the grade, its sections, the progression verdicts and the records are the same;
   3. CONTROL: the same native session with its first set left unticked is graded
      differently, so 2 can fail. (Found while writing this: the web's scoreWorkout()
      grades against the plan as it stands, resolvedProgram(), not the frozen fields on the
      session, so the shape the phone wrote before L5 gets the same grade here. It is
      printed, not required. The frozen fields still matter to everything else that reads
      a session row: History, the warm-up flags, bwOn, the wave's per-set targets.)
   4. the yes/no sheet: the web's applyProgression asks the same question the phone shows
      (mobile/__tests__/finish2.test.tsx), and yes writes the same load. */
import { readFileSync } from "node:fs";
import { APP_URL, appFile, chromium } from "./_e26.mjs";

let bad = 0;
const ck = (n, c, extra)=>{ console.log((c ? "  ok  " : "  BROKEN  ") + n + (c ? "" : " :: " + (extra || ""))); if(!c) bad++; };
process.env.TZ = "UTC";
const FX = JSON.parse(readFileSync(appFile("tests/fixtures/state-2026-11-17.json"), "utf8"));
const G = JSON.parse(readFileSync(appFile("packages/core/test/native-waved-session.json"), "utf8"));
const NOW = G.now;
const PAIR = ["perSide", "sideRest", "startSide", "altStyle"];
const OLD = ["name", "reps", "rpe", "rpes", "note", "planWeight", "rest", "planKey", "sets"];

const browser = await chromium.launch();
let out;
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
  await page.waitForFunction(()=> typeof S !== "undefined" && !!S && typeof startWorkout === "function");
  out = await page.evaluate(([fx, g, PAIR, OLD])=>{
    document.getElementById("splash")?.remove(); try{ OB = null; PF = null; hideModal(); }catch(e){}
    const fresh = ()=>{
      Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
      S.tourDone = true; S.active = null;
      for(const p of g.patch) Object.assign(S.program[p.day][p.i], p.set);
      migrate(); applySplit();
    };
    const r = {};
    /* the web logs it: its own Start, the native numbers typed into its rows, its own Finish */
    fresh();
    startWorkout("pushA");
    try{ hideModal(); }catch(e){}
    const a = S.active;
    r.webRows = JSON.parse(JSON.stringify(a.entries.map(e=>{ const o = Object.assign({}, e); delete o.sets; return o; })));
    r.webSetCounts = a.entries.map(e=> e.sets.length);
    a.entries.forEach((e, ei)=>{
      const n = g.session.entries[ei];
      e.sets.forEach((st, si)=>{
        const x = n && n.sets[si];
        if(x && !st.oneSide) Object.assign(st, {weight: x.weight, reps: x.reps, rpe: x.rpe, done: x.done, at: x.at});
      });
    });
    a.startedAt = g.session.startedAt;
    finishWorkout();
    const ws = S.sessions[S.sessions.length - 1];
    r.web = JSON.parse(JSON.stringify(ws));
    /* the native session, settled by the web app from the same state */
    const settleIt = (sess)=>{
      fresh();
      const s = JSON.parse(JSON.stringify(sess));
      S.sessions.push(s); S.sessions.sort((x, y)=> x.startedAt - y.startedAt);
      settleSession(s);
      return JSON.parse(JSON.stringify(s));
    };
    r.native = settleIt(g.session);
    const old = JSON.parse(JSON.stringify(g.session));
    old.entries = old.entries.map(e=>{ const o = {}; OLD.forEach(k=>{ if(e[k] !== undefined) o[k] = e[k]; }); return o; });
    r.old = settleIt(old);
    const short = JSON.parse(JSON.stringify(g.session));
    short.entries[0].sets[0].done = false; short.entries[0].sets[0].reps = "";
    r.short = settleIt(short);
    /* the sheet */
    fresh();
    const name = S.program.pushA[0].name;
    const declined = applyProgression(name, 2000, null, null, {wid: "pushA"});
    r.ask = {declined, title: document.querySelector("#modal h3")?.textContent || "",
      body: (document.querySelector("#modal p")?.textContent || "").replace(/\s+/g, " ").trim(),
      yes: document.getElementById("askYes")?.textContent || "", no: document.getElementById("askNo")?.textContent || ""};
    document.getElementById("askYes")?.click();
    return new Promise(res=> setTimeout(()=>{ r.ask.after = S.program.pushA[0].weight; res(r); }, 30));
  }, [FX, G, PAIR, OLD]);
}finally{ await browser.close(); }

const strip = (e)=>{ const o = Object.assign({}, e); delete o.sets; if(o.perSide) PAIR.forEach(k=> delete o[k]); return o; };
const stable = (x)=> JSON.stringify(x, Object.keys(x).sort());
const same = (a, b)=> JSON.stringify(sortDeep(a)) === JSON.stringify(sortDeep(b));
function sortDeep(x){ if(Array.isArray(x)) return x.map(sortDeep); if(x && typeof x === "object"){ const o = {}; Object.keys(x).sort().forEach(k=> o[k] = sortDeep(x[k])); return o; } return x; }

console.log("1 - THE ROWS: EVERY FROZEN PLAN FIELD");
const n = G.session.entries;
ck(`the web's Start made ${out.webRows.length} rows, the phone ${n.length}`, out.webRows.length === n.length);
ck("the wave is real (setReps, setLoads, setPcts, an as-many-as-you-can last set)",
   Array.isArray(out.webRows[0].setReps) && Array.isArray(out.webRows[0].setLoads) && Array.isArray(out.webRows[0].setPcts) && out.webRows[0].amrapLast === true);
out.webRows.forEach((w, i)=>{
  const a = strip(w), b = strip(n[i]);
  if(w.perSide) delete a.perSide;
  ck(`row ${i} (${w.name}): ${Object.keys(a).length} fields the same`, same(a, b),
     "\n    web=" + stable(sortDeep(a)).slice(0, 400) + "\n    phone=" + stable(sortDeep(b)).slice(0, 400));
});
ck("only the pair row has a set the phone leaves off (the weaker side's extra set)",
   out.webSetCounts.every((c, i)=> c === n[i].sets.length || out.webRows[i].perSide));

console.log("\n2 - THE GRADE");
const pick = (s)=> ({quality: s.quality, progression: s.progression, prs: s.entries.map(e=> e.sets.map(x=> x.pr || null))});
const w = pick(out.web), p = pick(out.native);
ck(`it did real work (web grade ${w.quality && w.quality.grade}, ${w.quality && w.quality.total} of ${w.quality && w.quality.max})`, !!w.quality && w.quality.total > 0);
ck(`the native session gets the same grade (${p.quality && p.quality.grade}, ${p.quality && p.quality.total})`,
   same(w.quality, p.quality), JSON.stringify(w.quality).slice(0, 300) + "\n    vs " + JSON.stringify(p.quality).slice(0, 300));
if(!same(w.quality, p.quality)) (w.quality.sections || []).forEach((x, i)=>{ const y = (p.quality.sections || [])[i] || {};
  if(!same(x, y)) console.log("    section " + x.key + ": web " + x.pts + "/" + x.max + (x.skipped ? " skipped" : "") + "  phone " + y.pts + "/" + y.max + (y.skipped ? " skipped" : "")); });
ck("the same progression verdicts", same(w.progression, p.progression), JSON.stringify(w.progression).slice(0, 300) + "\n    vs " + JSON.stringify(p.progression).slice(0, 300));
ck("the same records", same(w.prs, p.prs));

console.log("\n3 - CONTROL");
const c = pick(out.short);
ck(`one set fewer is graded differently (${c.quality && c.quality.grade} ${c.quality && c.quality.total} vs ${w.quality.grade} ${w.quality.total}), so 2 can fail`,
   !same(w.quality, c.quality));
const o = pick(out.old);
console.log("  (finding, not a check: the pre-L5 native shape grades " + (same(w.quality, o.quality) && same(w.progression, o.progression)
  ? "the SAME, because the grade reads the plan, not the session's frozen fields)" : "DIFFERENTLY: " + o.quality.grade + " " + o.quality.total + ")"));

console.log("\n4 - THE YES/NO SHEET FOR A LOAD THAT LOOKS WRONG");
ck("the web declines at once and asks", out.ask.declined === false && !!out.ask.title);
ck(`the web's words are the phone's: "${out.ask.title}" / ${out.ask.yes} / ${out.ask.no}`,
   out.ask.title === "Write 2000 lb into your plan?" && out.ask.yes === "Write it anyway" && out.ask.no === "Leave the plan"
   && out.ask.body === "2000 lb is a long way past anything on record for " + FX.program.pushA[0].name + ". The most you have logged is 125 lb.",
   JSON.stringify(out.ask));
ck("yes writes it into the plan, as the phone's yes does", out.ask.after === 2000, String(out.ask.after));

console.log(bad ? ("BROKEN: " + bad) : "all good");
process.exit(bad ? 1 : 0);
