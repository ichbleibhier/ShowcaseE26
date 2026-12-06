/* THE PHONE'S WORKOUT CARDS SAY WHAT THE WEB APP'S WOULD (native brief, parts 2 and 6).

   The engine is the web's code (engineparity proves it). What is left to prove is the
   bridge: the phone keeps its own workout in progress and hands the engine a web-shaped
   copy of it (mobile/src/lib/coach.ts, toWebActive). If that copy differed from the S.active
   the web builds at Start, the same engine would answer differently.

   So the web app, in Chromium at a fixed time and with the standard fixture, starts each
   SCRIPT workout through its own startWorkout(), logs the same sets, and records what it
   would show on every card: the Beat line, the warm-up ramp, the PR on each ticked set and
   the rest window after the last one. Those answers are written to
   packages/core/test/coach-answers.json, and mobile/__tests__/coach.test.ts must reproduce
   every one of them from the phone's own workout. This spec fails if the file is stale. */
import { readFileSync, writeFileSync } from "node:fs";
import { APP_URL, appFile, chromium } from "./_e26.mjs";

let bad = 0;
const ck = (n, c, extra)=>{ console.log((c ? "  ok  " : "  BROKEN  ") + n + (c ? "" : " :: " + (extra || ""))); if(!c) bad++; };

export const AT = Date.parse("2026-11-17T09:30:00Z");
/* What gets logged: [entry, set, weight, reps, rpe]. Chosen to cross every branch the
   cards draw: a weight PR, a rep PR at the top load, a set that is no record, a load moved
   up at the top of the range, and a weighted bodyweight movement. */
export const SCRIPT = {
  pushA: [[0, 0, "200", "8", "8"], [0, 1, "200", "9", "9"], [0, 2, "105", "10", "8"], [4, 0, "20", "8", "8"], [2, 0, "15", "7", "8"]],
  pullA: [[0, 0, "", "", ""]],
  legsA: [[0, 0, "1000", "1", "10"], [1, 0, "10", "30", "6"]],
};
const FX = JSON.parse(readFileSync(appFile("tests/fixtures/state-2026-11-17.json"), "utf8"));
const browser = await chromium.launch();
const answers = {};
try{
  const page = await browser.newPage({timezoneId: "UTC"});
  await page.route(/^https?:/, r=> r.abort());
  await page.clock.setFixedTime(AT);
  await page.addInitScript(()=>{
    localStorage.setItem("e26.account", JSON.stringify({id: "E26-X", key: "k".repeat(32), name: "T", createdAt: 1, cloud: false, ns: ""}));
    localStorage.setItem("e26.ns0", "E26-X");
    window.E26_NO_LIVE3D = true;
  });
  await page.goto(APP_URL);
  await page.waitForFunction(()=> typeof S !== "undefined" && !!S);
  for(const [wid, sets] of Object.entries(SCRIPT)){
    answers[wid] = await page.evaluate(([fx, wid, sets, at])=>{
      Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
      S.active = null; S.tourDone = true; migrate(); applySplit();
      startWorkout(wid);
      document.getElementById("preflight")?.remove(); PF = null; try{ hideModal(); }catch(e){}
      sets.forEach(([ei, si, w, r, p], n)=>{
        const st = S.active.entries[ei].sets[si];
        Object.assign(st, {weight: w, reps: r, rpe: p, done: !!(w || r), at: at + (n + 1) * 60000});
      });
      const seen = {};
      const canonName = n=> String(n || "").toLowerCase().replace(/\s+/g, " ").trim();
      return S.active.entries.map((en, ei)=>{
        const k = canonName(en.name); const occ = seen[k] = (seen[k] ?? -1) + 1;
        const warm = en.warm ? warmupPlan(en, en.warm, {workoutId: wid, anyDay: false, occ})
          .map(r=> ({label: String(r.label || ""), reps: r.reps != null ? String(r.reps) : "", placeholder: !!r.placeholder})) : [];
        const prs = en.sets.map((st, si)=> st.done ? (detectPR(en.name, st, ei, si) || null) : null);
        let last = -1;
        en.sets.forEach((st, si)=>{ if(st.done && (last < 0 || (st.at || 0) >= (en.sets[last].at || 0))) last = si; });
        const t = last >= 0 ? restTargetFor(en, en.sets[last]) : null;
        const rest = t && Array.isArray(t.ideal) ? {lo: t.ideal[0], hi: t.ideal[1], why: String(t.why || ""), band: String(t.band || "")} : null;
        return {name: en.name, tipHTML: overloadTipHTML(wid, en, false, occ) || "", warmKind: en.warm || null, warm, prs, rest};
      });
    }, [FX, wid, sets, AT]);
  }
}finally{ await browser.close(); }

console.log("THE WEB APP'S CARDS FOR THE SCRIPTED WORKOUTS");
const all = Object.values(answers).flat();
ck("three workouts, " + all.length + " cards", all.length >= 15, all.length);
ck("the cards carry tips", all.filter(c=> c.tipHTML).length >= 8);
ck("a warm-up ramp is drawn somewhere", all.some(c=> c.warm.length >= 2));
ck("a WEIGHT PR and a non-record tick both occur", all.some(c=> c.prs.includes("WEIGHT PR")) && all.some(c=> c.prs.some((p, i)=> p === null)));
ck("a rest window follows a ticked set", all.some(c=> c.rest && c.rest.lo > 0));

const GOLD = appFile("packages/core/test/coach-answers.json");
const want = JSON.stringify({note: "Written by tests/specs/nativecoach.mjs with E26_WRITE_GOLDEN=1. Do not edit.",
  at: new Date(AT).toISOString(), script: SCRIPT, answers}, null, 1) + "\n";
if(process.env.E26_WRITE_GOLDEN) writeFileSync(GOLD, want);
let have = ""; try{ have = readFileSync(GOLD, "utf8"); }catch(e){}
ck("packages/core/test/coach-answers.json is current (else rerun with E26_WRITE_GOLDEN=1)", have === want);

console.log(bad ? ("BROKEN: " + bad) : "all good");
process.exit(bad ? 1 : 0);
