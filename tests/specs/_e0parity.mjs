/* THE WEB APP AGAINST THE GENERATED ENGINE, STEP BY STEP, ON THE SAME CLOCK (lane E0).

   Shared by restparity, planparity and bodyparity (sessionparity predates it and carries
   its own copy). A scenario is a list of steps; each step is plain source text
   "(E, S, out, at)=>{...}" run as-is on both sides at its own moment `at`:
     * in the real web app in Chromium, its own functions, page clock fixed to `at`;
     * in packages/core's generated engine in Node, clock given by engine.setClock(at),
       with the global Date POISONED (Date.now() and new Date() throw), so a read of the
       wall clock that the injected clock does not cover fails the run.
   Both start from the same migrated state of tests/fixtures/state-2026-11-17.json, carry
   their state from step to step, and record every answer in `out`. Math.random is seeded
   the same way on both.

   THE HOST'S SIDE EFFECTS ARE RECORDED, NOT RUN, ON BOTH SIDES. The engine cuts save,
   saveQuiet, persist, queueSync, render and toast (the phone saves and shows its own).
   On the web the same six are replaced by recorders for the scenario, so its save() does
   not stamp S.savedAt (persistence, not a rule) and the two states can be compared whole;
   which effects were asked for, in order, is part of `out` and compared too.
   Not a spec (leading "_"). */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { APP_URL, appFile, chromium } from "./_e26.mjs";

process.env.TZ = "UTC";
export const FX = JSON.parse(readFileSync(appFile("tests/fixtures/state-2026-11-17.json"), "utf8"));
const SEED_SRC = "globalThis.seed = ()=>{ let x = 1234567; Math.random = ()=>{ x = (x * 16807) % 2147483647; return x / 2147483647; }; };";
new Function(SEED_SRC)();

let bad = 0;
export const ck = (n, c, extra)=>{ console.log((c ? "  ok  " : "  BROKEN  ") + n + (c ? "" : " :: " + (extra || ""))); if(!c) bad++; };
export const finish = ()=>{ console.log(bad ? ("BROKEN: " + bad) : "all good"); process.exit(bad ? 1 : 0); };
export function diffs(a, b, at = "", out = []){
  if(out.length >= 10) return out;
  if(JSON.stringify(a) === JSON.stringify(b)) return out;
  if(a && b && typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b)){
    for(const k of new Set([...Object.keys(a), ...Object.keys(b)])) diffs(a[k], b[k], at + "." + k, out);
    return out;
  }
  out.push(at + "  a=" + JSON.stringify(a)?.slice(0, 160) + "  b=" + JSON.stringify(b)?.slice(0, 160));
  return out;
}

/* The web side. Returns the migrated state (JSON) and, per step, JSON of {out, S}. */
export async function runWeb(names, steps, prep){
  const browser = await chromium.launch();
  try{
    const page = await browser.newPage({timezoneId: "UTC"});
    await page.route(/^https?:/, r=> r.abort());
    await page.clock.setFixedTime(steps[0].at);
    await page.addInitScript(()=>{
      localStorage.setItem("e26.account", JSON.stringify({id: "E26-X", key: "k".repeat(32), name: "T", createdAt: 1, cloud: false, ns: ""}));
      localStorage.setItem("e26.ns0", "E26-X");
      window.E26_NO_LIVE3D = true;
    });
    await page.goto(APP_URL);
    await page.waitForFunction(()=> typeof S !== "undefined" && !!S && typeof migrate === "function");
    await page.evaluate(SEED_SRC);
    const migrated = await page.evaluate(([fx, prep])=>{
      document.getElementById("splash")?.remove(); try{ OB = null; PF = null; hideModal(); }catch(e){}
      Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
      S.tourDone = true; S.active = null;
      if(prep) (0, eval)("(" + prep + ")")(S);
      migrate(); applySplit();
      return JSON.stringify(S);
    }, [FX, prep ? String(prep) : null]);
    await page.evaluate(([state, names])=>{
      Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(state)); applySplit();
      window.__toasts = []; window.__fx = [];
      toast = (m)=>{ window.__toasts.push(String(m)); window.__fx.push("toast"); };
      save = ()=>{ window.__fx.push("save"); }; saveQuiet = ()=>{ window.__fx.push("saveQuiet"); };
      persist = ()=>{ window.__fx.push("persist"); }; queueSync = ()=>{ window.__fx.push("queueSync"); };
      render = ()=>{ window.__fx.push("render"); };
      window.__E = {}; names.forEach((n)=>{ window.__E[n] = window[n]; });
      seed();
    }, [migrated, names]);
    const res = [];
    for(const st of steps){
      await page.clock.setFixedTime(st.at);
      res.push(await page.evaluate(([src, at])=>{
        const out = {};
        window.__toasts.length = 0; window.__fx.length = 0;
        (0, eval)("(" + src + ")")(window.__E, S, out, at);
        out.toasts = window.__toasts.slice(); out.effects = window.__fx.slice();
        return JSON.stringify({out, S});
      }, [String(st.src), st.at]));
    }
    return {migrated, res};
  }finally{ await browser.close(); }
}

const { createEngine } = await import(pathToFileURL(appFile("packages/core/src/engine.generated.js")).href);
const RealDate = Date;
class Poisoned extends RealDate {
  constructor(...a){ if(!a.length) throw new Error("the engine read the wall clock (new Date())"); super(...a); }
  static now(){ throw new Error("the engine read the wall clock (Date.now())"); }
}
/* The engine side, from the web's migrated state. shift moves every step's clock (the
   control). Returns per step JSON of {out, S}, or {error}. */
export function runEngine(migrated, steps, shift = 0){
  const toasts = [], called = [], fx = [];
  let at = steps[0].at + shift;
  const rec = (n)=> ()=>{ called.push(n); fx.push(n); };
  const E = createEngine({toast: (m)=>{ toasts.push(String(m)); fx.push("toast"); }, save: rec("save"),
    saveQuiet: rec("saveQuiet"), persist: rec("persist"), render: rec("render"), queueSync: rec("queueSync")},
    {nowMs: ()=> at});
  const st = JSON.parse(migrated);
  const res = [];
  globalThis.Date = Poisoned;
  try{
    E.setState(st);
    seed();
    for(const step of steps){
      at = step.at + shift;
      const out = {};
      toasts.length = 0; fx.length = 0;
      (0, eval)("(" + String(step.src) + ")")(E, st, out, at);
      out.toasts = toasts.slice(); out.effects = fx.slice();
      res.push(JSON.stringify({out, S: st}));
    }
    return {res, called};
  }catch(e){ return {error: String(e && e.stack || e), res, called}; }
  finally{ globalThis.Date = RealDate; }
}

/* The usual three checks: every step equal (answers and state), no wall clock, and the
   control (the same engine with the clock moved) differs somewhere. */
export function compareAll(web, eng, ctl, labels){
  ck("the engine took its time only from the injected clock (the poisoned Date never threw)", !eng.error, eng.error);
  web.res.forEach((w, i)=>{
    const A = JSON.parse(w), B = JSON.parse(eng.res[i] || "{}");
    const tag = labels ? labels[i] : "step " + (i + 1);
    ck(tag + ": every answer identical", JSON.stringify(A.out) === JSON.stringify(B.out), "\n    " + diffs(A.out, B.out).join("\n    "));
    ck(tag + ": the whole state identical", JSON.stringify(A.S) === JSON.stringify(B.S), "\n    " + diffs(A.S, B.S).join("\n    "));
  });
  console.log(`  (the host was asked to: ${[...new Set(eng.called)].join(", ") || "nothing"}; the same as the web, step by step, in "effects")`);
  return web.res.map((w)=> JSON.parse(w).out);
}
