/* THE NATIVE ENGINE GIVES THE WEB APP'S ANSWERS (native brief, parts 2 and 6).

   packages/core/src/engine.generated.js is the web app's own code, cut out of index.html
   by tools/native/extract-engine.mjs. This spec proves three things about it:

   1. It is current: regenerating from today's index.html gives the same file.
   2. It is the same code: the real app in Chromium and the engine in plain Node (no DOM,
      no window, no localStorage, strict ES module, as on a phone) are given the same state
      and the same frozen clock, asked the same questions about every session, exercise and
      set in the 74-session fixture, and must give identical answers. That covers today's
      workout, the cycle, load targets, RPE targets, warm-ups, rest windows, records,
      personal records, grades, stalls and deloads.
   3. It does nothing behind the host's back: none of the cut side effects (save, toast,
      render, sync) is called while answering, and the state handed in is not changed.

   The same PROBE text runs in both places. */
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { APP_URL, appFile, chromium } from "./_e26.mjs";

let bad = 0;
/* The first few places two JSON values differ, as paths. */
function diffs(a, b, at = "", out = []){
  if(out.length >= 6) return out;
  if(JSON.stringify(a) === JSON.stringify(b)) return out;
  if(a && b && typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b)){
    for(const k of new Set([...Object.keys(a), ...Object.keys(b)])) diffs(a[k], b[k], at + "." + k, out);
    return out;
  }
  out.push(at + "  web=" + JSON.stringify(a)?.slice(0, 160) + "  engine=" + JSON.stringify(b)?.slice(0, 160));
  return out;
}
const ck = (n, c, extra)=>{ console.log((c ? "  ok  " : "  BROKEN  ") + n + (c ? "" : " :: " + (extra || ""))); if(!c) bad++; };

const { generate, ROOTS } = await import(pathToFileURL(appFile("tools/native/extract-engine.mjs")).href);
const html = readFileSync(appFile("index.html"), "utf8");
const fresh = generate(html).code;
const saved = readFileSync(appFile("packages/core/src/engine.generated.js"), "utf8");
console.log("1 - THE ENGINE IS CURRENT");
ck("engine.generated.js matches index.html (else run node tools/native/extract-engine.mjs)", fresh === saved);

const { PROBE, MOMENTS } = await import(pathToFileURL(appFile("tools/native/engine-probe.mjs")).href);
process.env.TZ = "UTC";
const FX = JSON.parse(readFileSync(appFile("tests/fixtures/state-2026-11-17.json"), "utf8"));

const browser = await chromium.launch();
const web = {};
let migrated;
try{
  const page = await browser.newPage({timezoneId: "UTC"});
  await page.route(/^https?:/, r=> r.abort());
  await page.clock.setFixedTime(MOMENTS[0]);
  await page.addInitScript(()=>{
    localStorage.setItem("e26.account", JSON.stringify({id: "E26-X", key: "k".repeat(32), name: "T", createdAt: 1, cloud: false, ns: ""}));
    localStorage.setItem("e26.ns0", "E26-X");
    window.E26_NO_LIVE3D = true;
  });
  await page.goto(APP_URL);
  await page.waitForFunction(()=> typeof S !== "undefined" && !!S);
  /* The fixture as the web app holds it after load: replaced into S, migrated, split
     applied. The engine gets exactly this, because it is what the web saves and syncs,
     and so what the phone receives. */
  migrated = await page.evaluate(fx=>{
    Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
    S.active = null; migrate(); applySplit();
    return JSON.stringify(S);
  }, FX);
  for(const t of MOMENTS){
    await page.clock.setFixedTime(t);
    web[t] = await page.evaluate(([probe, state])=>{
      Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(state)); applySplit();
      const answers = new Function("E", probe)(window);
      return {answers, after: JSON.stringify(S)};
    }, [PROBE, migrated]);
  }
}finally{ await browser.close(); }

/* Node: a fixed clock, then the engine. */
const RealDate = Date;
let NOW = MOMENTS[0];
class FixedDate extends RealDate {
  constructor(...a){ if(a.length) super(...a); else super(NOW); }
  static now(){ return NOW; }
}
globalThis.Date = FixedDate;
const cutsCalled = [];
const host = new Proxy({}, {get: (t, k)=> (...a)=>{ cutsCalled.push(String(k)); }});
const { createEngine, ENGINE_ROOTS } = await import(pathToFileURL(appFile("packages/core/src/engine.generated.js")).href);

console.log("\n2 - THE ENGINE, IN NODE WITH NO BROWSER, ANSWERS EXACTLY AS THE WEB APP");
ck("the engine exports every root", JSON.stringify(ENGINE_ROOTS) === JSON.stringify(ROOTS));
const handed = JSON.parse(migrated);
for(const t of MOMENTS){
  NOW = t;
  const E = createEngine(host);
  E.setState(JSON.parse(migrated));
  const mine = new Function("E", PROBE)(E);
  const theirs = web[t].answers;
  const a = JSON.parse(theirs), b = JSON.parse(mine);
  const label = new RealDate(t).toISOString().slice(0, 16);
  ck(label + ": the probe asked real questions (" + a.sessions.length + " sessions, "
     + a.sessions.reduce((n, s)=> n + s.entries.reduce((m, e)=> m + e.sets.length, 0), 0) + " sets, "
     + a.book.length + " records)", a.sessions.length >= 70 && a.book.length > 20);
  ck(label + ": some answers are not empty (targets, PRs, warm-up kinds)",
     a.sessions.some(s=> s.entries.some(e=> e.overload)) && a.sessions.some(s=> s.prs.length) && a.sessions.some(s=> s.entries.some(e=> e.warmKind)));
  if(mine === theirs){ ck(label + ": identical answers", true); }
  else{
    ck(label + ": identical answers", false, "\n    " + diffs(a, b).join("\n    "));
  }
}
globalThis.Date = RealDate;

console.log("\n3 - NO SIDE EFFECTS");
ck("no save, toast, render or sync was called while answering", cutsCalled.length === 0, [...new Set(cutsCalled)].join(", "));
{
  /* Answering can tidy the state, as it does on the web (an empty S.quiet is created, for
     one), and the web then saves it. The engine must change it in exactly the same way, and
     the host saves it when it saves the rest. */
  NOW = MOMENTS[0]; globalThis.Date = FixedDate;
  const E = createEngine(host);
  const st = JSON.parse(migrated);
  E.setState(st);
  new Function("E", PROBE)(E);
  globalThis.Date = RealDate;
  const webAfter = JSON.parse(web[MOMENTS[0]].after);
  ck("answering changes the state exactly as the web app's answering does",
     JSON.stringify(st) === JSON.stringify(webAfter), "\n    " + diffs(webAfter, st).join("\n    "));
  ck("and those changes are small (" + diffs(handed, st).length + " fields)", diffs(handed, st).length <= 5, diffs(handed, st).join("\n    "));
}

console.log("\n4 - FINGERPRINTS FOR THE PHONE'S OWN BUILD");
/* mobile/__tests__/engine.test.ts runs the engine as Expo's toolchain compiles it, on the
   fixture as stored, and must reproduce these. The engine here is the one proven equal to
   the web above, so a match there ties the phone's build back to the web app's code. */
{
  const GOLD = appFile("packages/core/test/engine-answers.json");
  const prints = MOMENTS.map((t)=>{
    NOW = t; globalThis.Date = FixedDate;
    const E = createEngine({});
    E.setState(JSON.parse(JSON.stringify(FX)));
    const ans = new Function("E", PROBE)(E);
    globalThis.Date = RealDate;
    const j = JSON.parse(ans);
    return {at: new RealDate(t).toISOString(), sha256: createHash("sha256").update(ans).digest("hex"),
      today: j.today ?? null, records: j.book.length, sessions: j.sessions.length};
  });
  const want = JSON.stringify({note: "Written by tests/specs/engineparity.mjs with E26_WRITE_GOLDEN=1. Do not edit.", prints}, null, 1) + "\n";
  if(process.env.E26_WRITE_GOLDEN) writeFileSync(GOLD, want);
  let have = ""; try{ have = readFileSync(GOLD, "utf8"); }catch(e){}
  ck("packages/core/test/engine-answers.json is current (else rerun with E26_WRITE_GOLDEN=1)", have === want);
}

console.log(bad ? ("BROKEN: " + bad) : "all good");
process.exit(bad ? 1 : 0);
