/* THE PHONE'S FIRST RUN BUILDS THE WEB'S PLAN (lane G).

   The web side is the real app in Chromium, driven by taps through its own first-run
   screens: "Pounds or kilos?" (the account's units step), Continue, the importer's opening
   screen, "Build me a plan", the eight questions (options, Next, Skip, Back, the
   bodyweight box), the preview and its choice, "Use this plan". The page clock is fixed.

   The phone side is mobile/src/ui/onboarding/flow.ts itself (the code the phone runs,
   loaded by Node with its types stripped and pointed at packages/core), from the phone's
   own empty first-run state, on the same clock, with the same taps.

   Required:
   1. for three runs (defaults; kilos and every question answered; a tight time budget
      that raises the preview's choice, answered "add a day", with Skip and Back used):
      every field the web's first run wrote is the same on the phone (the plan, the split,
      the block, the profile, the cycle start, the build record, the plan log row, units),
      and the phone wrote nothing the web did not;
   2. the words: every option the phone offers is the web's (goals, eating, training age,
      days with their split names, minutes, gear, muscles, protect areas), the preview's
      title, days, exercises and volume rows read the same as the web's screen, and the
      web's refusal of a third priority muscle is the phone's;
   3. CONTROLS: the same phone run with one answer changed builds a different plan, and with
      the clock a day later writes a different state, so 1 can fail. */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { APP_URL, appFile, chromium, REPO } from "./_e26.mjs";

process.env.TZ = "UTC";
let bad = 0;
const ck = (n, c, extra)=>{ console.log((c ? "  ok  " : "  BROKEN  ") + n + (c ? "" : " :: " + (extra || ""))); if(!c) bad++; };
function diffs(a, b, at = "", out = []){
  if(out.length >= 8) return out;
  if(JSON.stringify(a) === JSON.stringify(b)) return out;
  if(a && b && typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b)){
    for(const k of new Set([...Object.keys(a), ...Object.keys(b)])) diffs(a[k], b[k], at + "." + k, out);
    return out;
  }
  out.push(at + "  web=" + JSON.stringify(a)?.slice(0, 140) + "  phone=" + JSON.stringify(b)?.slice(0, 140));
  return out;
}
const SEED_SRC = "globalThis.seed = ()=>{ let x = 1234567; Math.random = ()=>{ x = (x * 16807) % 2147483647; return x / 2147483647; }; };";
new Function(SEED_SRC)();

/* ---- the phone's own code, loaded as it is ---- */
const tmp = path.join(REPO, "tests", ".out", "onboard");
mkdirSync(tmp, {recursive: true});
const flowSrc = readFileSync(appFile("mobile/src/ui/onboarding/flow.ts"), "utf8")
  .replace(/from "@element26\/core"/, "from " + JSON.stringify(pathToFileURL(appFile("packages/core/src/index.ts")).href))
  .replace(/import W from "\.\/words\.json";/, "import W from " + JSON.stringify(pathToFileURL(appFile("mobile/src/ui/onboarding/words.json")).href) + " with { type: \"json\" };");
writeFileSync(path.join(tmp, "flow.ts"), flowSrc);
const F = await import(pathToFileURL(path.join(tmp, "flow.ts")).href);

/* A run: units, then the taps, in order. A tap is [kind, ...]:
   ["opt", key, value] an option; ["next"]; ["skip"]; ["back"]; ["bw", "80"] type in the box;
   ["choice", "day"|"longer"|"keep"] on the preview. Ends with "Use this plan". */
const T0 = Date.parse("2026-12-07T09:30:00Z");
const RUNS = [
  {name: "defaults, Next through every question", at: T0, units: "lb",
   taps: [["next"],["next"],["next"],["next"],["next"],["next"],["next"],["next"]]},
  {name: "kilos, every question answered", at: T0 + 3600e3, units: "kg",
   taps: [["opt","goal","strength"],["next"], ["opt","eat","lose"],["next"], ["opt","trainingWeeks","110"],["next"],
     ["opt","days","3"],["next"], ["opt","minutes","45"],["next"], ["opt","gear","dumbbell"],["next"],
     ["opt","priority","chest"],["opt","priority","lats"],["opt","priority","quads"],["opt","protect","shoulder"],["opt","protect","knee"],["opt","protect","knee"],["next"],
     ["opt","sex","f"],["bw","80"],["next"]]},
  {name: "a tight budget: the choice, answered 'add a training day'; Skip and Back used", at: T0 + 7200e3, units: "lb",
   taps: [["opt","goal","lean"],["skip"], ["skip"], ["opt","trainingWeeks","300"],["next"], ["opt","days","5"],["next"],
     ["opt","minutes","30"],["next"], ["back"], ["opt","minutes","30"],["next"], ["opt","gear","home"],["next"],
     ["opt","priority","glutes"],["next"], ["bw","165"],["skip"], ["choice","day"]]},
];

/* ---- the web, by its own screens ---- */
async function webRun(run){
  const browser = await chromium.launch();
  try{
    const page = await browser.newPage({timezoneId: "UTC", viewport: {width: 390, height: 844}});
    await page.route(/^https?:/, r=> r.abort());
    await page.clock.setFixedTime(run.at);
    await page.addInitScript(()=>{ window.E26_NO_LIVE3D = true; });
    await page.goto(APP_URL);
    await page.evaluate(()=> localStorage.clear());
    await page.reload();
    await page.waitForFunction(()=> typeof S !== "undefined" && !!S && typeof render === "function", null, {timeout: 20000});
    await page.evaluate(SEED_SRC);
    const before = await page.evaluate(()=>{
      document.getElementById("splash")?.remove();
      window.__toasts = [];
      const t0 = toast; toast = (m, ...r)=>{ window.__toasts.push(String(m)); try{ return t0(m, ...r); }catch(e){} };
      seed();
      /* a local account, as the app makes when the account service is out of reach, at
         its units step: the same as after "I've saved it. Continue" */
      ACCT = {id: "E26-X", key: "k".repeat(32), name: "Sam", cloud: false};
      ACCT_UI = {step: "units", name: "", err: "", busy: false, id: "E26-X", key: "", saved: true, inId: "", inKey: ""};
      render();
      return JSON.stringify(S);
    });
    await page.click(`[data-unitpick="${run.units}"]`);
    await page.click("#acctUnitsGo");
    await page.click("#aiBuildBtn");
    const B = "#buildFullIn ";
    const seen = {heads: [], preview: null, toasts: []};
    for(const t of run.taps){
      if(t[0] === "opt") await page.click(`${B}[data-buildset="${t[1]}"][data-buildval="${t[2]}"]`);
      else if(t[0] === "next"){ seen.heads.push(await page.textContent(B + "h2")); await page.click(B + "[data-buildnext]"); }
      else if(t[0] === "skip"){ seen.heads.push(await page.textContent(B + "h2")); await page.click(B + "[data-buildskip]"); }
      else if(t[0] === "back") await page.click(B + "[data-buildback]");
      else if(t[0] === "bw") await page.fill("#bldBw", t[1]);
      else if(t[0] === "choice") await page.click(`${B}[data-buildchoice="${t[1]}"]`);
    }
    seen.preview = await page.evaluate(()=>{
      const h = document.querySelector("#buildFullIn");
      const txt = (el)=> el ? el.textContent.replace(/\s+/g, " ").trim() : "";
      return {title: txt(h.querySelector("h2")),
        days: [...h.querySelectorAll(".bld-day")].map((d)=> ({head: txt(d.querySelector(".bld-day-h")),
          ex: [...d.querySelectorAll(".bld-ex")].map(txt)})),
        vols: [...h.querySelectorAll(".bld-vol")].map(txt),
        choice: [...h.querySelectorAll("[data-buildchoice]")].map((b)=> [b.dataset.buildchoice, txt(b.querySelector("b")), b.classList.contains("on")])};
    });
    seen.toasts = await page.evaluate(()=> window.__toasts.slice());
    await page.click("#buildFullIn [data-buildadopt]");
    const after = await page.evaluate(()=> JSON.stringify(S));
    return {before: JSON.parse(before), after: JSON.parse(after), seen};
  }finally{ await browser.close(); }
}

/* ---- the phone, by flow.ts ---- */
function phoneRun(run, shift = 0, change = null){
  const at = run.at + shift;
  const committed = F.setUnits({}, run.units);           // what the phone has stored at "Build me a plan"
  const st = F.workState(committed, at);
  let a = F.freshAnswers(), step = 0, preview = null, bw = "";
  const said = [];
  const Q = F.QUESTIONS;
  seed();
  for(const t of run.taps){
    if(t[0] === "opt"){ const r = F.pick(a, t[1], t[2]); a = r.answers; if(r.said) said.push(r.said); }
    else if(t[0] === "bw") bw = t[1];
    else if(t[0] === "next" || t[0] === "skip" || t[0] === "back"){
      if(t[0] !== "skip" && Q[step] === "you") a = F.withBodyweight(a, bw);
      if(t[0] === "back"){ step = Math.max(0, step - 1); continue; }
      step++;
      if(step >= Q.length){ if(change) a = change(a); preview = F.build(preview ? preview.work : st, a, at); }
    }
    else if(t[0] === "choice") preview = F.choose(preview, a, t[1], at);
  }
  const shown = preview;
  const next = F.adoptOnto(committed, preview, at);
  return {state: next, preview: shown, said, answers: a};
}

const words = F.WORDS;
console.log("1 - THE SAME TAPS: THE PHONE'S FIRST RUN AGAINST THE WEB'S");
const webs = [];
for(const run of RUNS){
  const w = await webRun(run);
  webs.push(w);
  const p = phoneRun(run);
  /* What the web's first run wrote: every top-level field that changed. */
  const changed = Object.keys(w.after).filter((k)=> JSON.stringify(w.after[k]) !== JSON.stringify(w.before[k]));
  const mismatch = [];
  for(const k of changed){
    if(k === "savedAt" || k === "prefs") continue;                // when it was saved; prefs below
    /* Written by Today's first render, not by onboarding: since lane W1 (web first-run "Use this
       plan" now lands on Today) the web renders Today before this snapshot, which caches the
       streak and stamps the intro. Neither is part of the first run's result. */
    if(k === "streak" || k === "introSeen") continue;
    if(JSON.stringify(w.after[k]) !== JSON.stringify(p.state && p.state[k])) mismatch.push(...diffs(w.after[k], p.state && p.state[k], k));
  }
  ck(`${run.name}: the plan was adopted on both (${(p.state && p.state.builtPlan && p.state.builtPlan.report.splitId) || "none"}, ${Object.keys((p.state || {}).program || {}).length - 1} days)`,
     !!p.state && !!w.after.builtPlan && !!p.state.builtPlan);
  ck(`${run.name}: every field the web wrote is the same on the phone (${changed.filter((k)=> k !== "savedAt").join(", ")})`,
     mismatch.length === 0, "\n    " + mismatch.slice(0, 8).join("\n    "));
  ck(`${run.name}: units ${run.units} on both`, w.after.prefs.units === run.units && p.state.prefs.units === run.units);
  const extra = Object.keys(p.state || {}).filter((k)=> !changed.includes(k) && !["prefs", "sessions"].includes(k)
    && JSON.stringify(p.state[k]) !== JSON.stringify(w.before[k]));
  ck(`${run.name}: the phone wrote nothing the web did not`, extra.length === 0, extra.join(", "));

  /* the preview reads the same */
  const sum = F.summary(p.preview);
  const pv = w.seen.preview;
  ck(`${run.name}: the preview's title is the web's ("${sum.title}")`, pv.title === sum.title, pv.title);
  const phoneDays = p.preview.built.split.days.map((d)=>{
    const m = F.dayMinutesOf(p.preview, d.id);
    return {head: `${d.name}${m.sets} sets · ${m.mins} min`,
      ex: (p.preview.built.program[d.id] || []).map((e)=> `${e.name}${e.superset ? " paired" : ""}${e.sets} × ${e.reps}`)};
  });
  ck(`${run.name}: the preview's days and exercises read as the web's`, JSON.stringify(phoneDays) === JSON.stringify(pv.days),
     "\n    " + diffs(pv.days, phoneDays).join("\n    "));
  const phoneVols = F.volumeRows(p.preview).map((v)=> `${v.name}${v.priority ? " priority" : ""} ${v.now} of ${v.low}–${v.high}`);
  ck(`${run.name}: the volume rows read as the web's`, JSON.stringify(phoneVols) === JSON.stringify(pv.vols), "\n    " + diffs(pv.vols, phoneVols).join("\n    "));
  const cw = F.choiceWords(p.preview);
  const phoneChoice = cw ? cw.options.map((o)=> [o.v, o.title, o.v === p.preview.choice]) : [];
  ck(`${run.name}: the preview's choice is the web's (${phoneChoice.map((c)=> c[0] + (c[2] ? "*" : "")).join(" ") || "none"})`,
     JSON.stringify(phoneChoice) === JSON.stringify(pv.choice), JSON.stringify(pv.choice));
  const webRefusals = w.seen.toasts.filter((t)=> /Two is the limit/.test(t));
  ck(`${run.name}: the same refusals (${p.said.length})`, JSON.stringify(webRefusals) === JSON.stringify(p.said), JSON.stringify(w.seen.toasts));
  if(run === RUNS[0]){
    const qs = words.questions.length;
    ck(`the web asked ${w.seen.heads.length} questions, the phone has ${qs}`, w.seen.heads.length === qs);
    globalThis.__heads = w.seen.heads;
  }
}

console.log("\n2 - THE WORDS ARE THE WEB'S");
{
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.route(/^https?:/, r=> r.abort());
  await page.goto(APP_URL);
  await page.waitForFunction(()=> typeof S !== "undefined" && !!S && typeof render === "function", null, {timeout: 20000});
  const web = await page.evaluate(()=>{
    document.getElementById("splash")?.remove();
    const out = {};
    BUILD_UI = {step: 0, answers: Object.assign({}, BUILD_DEFAULTS, {priority: [], protect: []}), built: null, choice: "keep", choiceOf: null};
    const host = document.createElement("div");
    BUILD_QUESTIONS.forEach((q, i)=>{
      BUILD_UI.step = i;
      host.innerHTML = buildStepHTML(q);
      const txt = (el)=> el ? el.textContent.replace(/\s+/g, " ").trim() : "";
      out[q] = {head: txt(host.querySelector("h2")), sub: txt(host.querySelector(".spec-sub")),
        skip: txt(host.querySelector("[data-buildskip]")), next: txt(host.querySelector("[data-buildnext]")),
        opts: [...host.querySelectorAll("[data-buildset]")].map((b)=> [b.dataset.buildset, b.dataset.buildval, txt(b.querySelector(".ob-opt-t")), txt(b.querySelector(".ob-opt-s"))])};
    });
    out.defaults = BUILD_DEFAULTS; out.questions = BUILD_QUESTIONS;
    out.starter = defaultProgram();
    out.groups = GKEYS.filter((g)=> !(GROUPS[g] || {}).optional).map((g)=> ({id: g, name: GROUPS[g].name}));
    return out;
  });
  await browser.close();
  ck("the eight questions, in the web's order, with the web's defaults",
     JSON.stringify(web.questions) === JSON.stringify(words.questions) && JSON.stringify(web.defaults) === JSON.stringify(words.defaults));
  const phoneOpts = {
    goal: words.goals.map((g)=> ["goal", g.id, g.name, g.sub]),
    eat: words.eat.map((g)=> ["eat", g.id, g.name, g.sub]),
    age: words.age.map((g)=> ["trainingWeeks", String(g.w), g.name, g.sub]),
    days: words.days.map((g)=> ["days", String(g.n), g.name, g.sub]),
    minutes: words.minutes.map((g)=> ["minutes", String(g.n), g.name, g.sub]),
    gear: words.gear.map((g)=> ["gear", g.id, g.name, g.sub]),
    focus: words.focus.map((g)=> ["priority", g.id, g.name, ""]).concat(words.protect.map((g)=> ["protect", g.id, g.name, ""])),
    you: words.sexes.map((g)=> ["sex", g.id, g.name, ""]),
  };
  for(const q of words.questions)
    ck(`"${web[q].head}": every option the phone offers is the web's, word for word`, JSON.stringify(web[q].opts) === JSON.stringify(phoneOpts[q]),
       "\n    " + diffs(web[q].opts, phoneOpts[q]).join("\n    "));
  const starter = F.workState({}, T0).program;
  ck(`the starter programme the phone's builder works on is the web's defaultProgram() (${Object.keys(starter).join(", ")})`,
     JSON.stringify(starter) === JSON.stringify(web.starter), "\n    " + diffs(web.starter, starter).join("\n    "));
  ck("the preview's muscle list is the web's", JSON.stringify(web.groups) === JSON.stringify(words.groups));
  /* the screen's own heads and skip lines: read from the phone's source */
  const screenSrc = readFileSync(appFile("mobile/src/ui/onboarding/Builder.tsx"), "utf8");
  const missing = [];
  for(const q of words.questions){
    for(const k of ["head", "skip"]){
      const s = web[q][k];
      if(s && !screenSrc.includes(JSON.stringify(s))) missing.push(q + "." + k + ": " + s);
    }
    const sub = web[q].sub.replace(/ — /g, ". ");
    if(sub && !screenSrc.includes(JSON.stringify(sub))) missing.push(q + ".sub: " + sub);
  }
  ck("every question's title, explanation and skip line on the phone is the web's", missing.length === 0, "\n    " + missing.join("\n    "));
}

console.log("\n3 - CONTROLS");
{
  const base = phoneRun(RUNS[0]);
  const other = phoneRun(RUNS[0], 0, (a)=> Object.assign({}, a, {days: 3}));
  ck("the same run built for three days gives a different plan, so 1 can fail",
     JSON.stringify(other.state.program) !== JSON.stringify(base.state.program) && JSON.stringify(other.state.program) !== JSON.stringify(webs[0].after.program));
  const later = phoneRun(RUNS[0], 86400e3);
  const d = diffs(webs[0].after.cycleStart, later.state.cycleStart);
  ck("the same run a day later writes a different state (" + d.join("") .slice(0, 60) + ")",
     later.state.cycleStart !== webs[0].after.cycleStart && later.state.planStart !== webs[0].after.planStart);
}
console.log(bad ? ("BROKEN: " + bad) : "all good");
process.exit(bad ? 1 : 0);
