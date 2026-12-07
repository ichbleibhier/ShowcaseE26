/* THE PLAN READER ON THE PHONE IS THE WEB'S (lane PI, owner decision 8).

   The same plan (pasted text, a CSV file and a PDF) is read by the real web app in Chromium
   and by the phone's own code (mobile/src/lib/planimport.ts, loaded as it is, with the
   engine from packages/core) in Node. The model is a stub on both sides: the same three
   answers (screening, the reading, the name matching), so nothing leaves this machine and
   no key is used. Clocks are fixed to the same moment; on the phone side the global Date is
   POISONED, so a read of the wall clock fails the run.

   Required:
   1. the three requests are byte for byte the web's (same proxy, same body, same parts);
   2. the programme read from the answer is the same before and after "Choose for me",
      the same questions are asked, the same names are matched;
   3. adopting it ("Add the plan") leaves the whole state identical to the web's aiUsePlan;
   4. every refusal the proxy can give reads the same (the web's "Program tab" is the
      phone's "Plan tab", the one word changed);
   5. screening: a rejected and a doubtful document stop where the web stops;
   6. CONTROL: the same phone run 3 days later gives a different state, so 3 can fail. */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { APP_URL, REPO, appFile, chromium } from "./_e26.mjs";

process.env.TZ = "UTC";
let bad = 0;
const ck = (n, c, extra)=>{ console.log((c ? "  ok  " : "  BROKEN  ") + n + (c ? "" : " :: " + (extra || ""))); if(!c) bad++; };
function diffs(a, b, at = "", out = []){
  if(out.length >= 10) return out;
  if(JSON.stringify(a) === JSON.stringify(b)) return out;
  if(a && b && typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b)){
    for(const k of new Set([...Object.keys(a), ...Object.keys(b)])) diffs(a[k], b[k], at + "." + k, out);
    return out;
  }
  out.push(at + "  web=" + JSON.stringify(a)?.slice(0, 160) + "  phone=" + JSON.stringify(b)?.slice(0, 160));
  return out;
}
const FX = JSON.parse(readFileSync(appFile("tests/fixtures/state-2026-11-17.json"), "utf8"));
const AT = Date.parse("2026-12-07T11:00:00Z");

/* ---- the phone's own code ---- */
const tmp = path.join(REPO, "tests", ".out", "importparity");
mkdirSync(tmp, {recursive: true});
const coreUrl = pathToFileURL(appFile("packages/core/src/index.ts")).href;
writeFileSync(path.join(tmp, "planimport.ts"), readFileSync(appFile("mobile/src/lib/planimport.ts"), "utf8")
  .replace(/from "@element26\/core"/, "from " + JSON.stringify(coreUrl)));
const P = await import(pathToFileURL(path.join(tmp, "planimport.ts")).href);
const { createEngine } = await import(coreUrl);

/* ---- the model's answers (synthetic; no real person's plan) ---- */
const PLAN_TEXT = "Upper/Lower, 4 days.\nMon Upper A: Bench 4x6-8 RPE 8, Flat Barbell Thing 3x10, DB row 3x10 each arm\nTue Lower A: Squat 5x5 @75%, RDL 3x8, Leg curl 3x12\nThu Upper B: OHP 4x6, Lat pulldown 3x10, Curls 3x12 (superset with pushdowns)\nFri Lower B: Deadlift 3x5, Split squat 3x10 each leg\nRest 2-3 min on compounds, 90s on the rest. Deload week 6.";
const CSV = "day,exercise,sets,reps\nUpper A,Bench Press,4,6-8\nLower A,Back Squat,5,5\n";
const PDF = Buffer.from("%PDF-1.4\n% a tiny stand-in, never parsed: the model is a stub\n%%EOF\n");
const CHECK = {verdict: "ok", readable: true, isTrainingPlan: true, hasExercises: true, hasSetsOrReps: true,
  hasStructure: true, workoutsSeen: 4, documentType: "training plan", exerciseSamples: ["Bench", "Squat"],
  summary: "A four-day upper/lower programme.", problems: [], needed: ""};
const X = (o)=> Object.assign({sets: 3, reps: "10", kind: "iso", rpe: [], rir: [], warmupSets: [], techniques: [], weeks: []}, o);
const DOC = {understood: true, planName: "Upper / Lower", goal: "unstated", weeks: 8, unit: "lb", defaultRestSeconds: 90,
  restDaysPerCycle: null, restWeekdays: ["Wednesday", "Saturday", "Sunday"], restDaysFlexible: false, daysAnyOrder: false,
  planKind: {family: "upper_lower", named: "", style: "hypertrophy", progression: "double", stated: false, evidence: "sessions named Upper and Lower"},
  stated: {warmups: false, rest: true, effort: true, progression: false, schedule: true, deload: true, sideHandling: true, tempo: false},
  deloadWeeks: [{week: 6, instruction: "half the sets"}], phases: [], testingWeeks: [], weeklyChanges: [], progressionRules: [],
  specialInstructions: [], planNotes: [], warnings: ["week 3 column was cut off"],
  days: [
    {name: "Upper A", weekday: "Monday", exercises: [
      X({name: "Bench Press", sets: 4, reps: "6-8", rpe: [8, 8, 8, 8], kind: "heavy", restSeconds: 120, restNote: "2-3 min"}),
      X({name: "Flat Barbell Thing", sets: 3, reps: "10", kind: "second", restSeconds: 120}),
      X({name: "DB row", sets: 3, reps: "10", setsArePerSide: true, unilateral: true, alternating: "perSet", sideInstruction: "each arm", kind: "second", restSeconds: 90})]},
    {name: "Lower A", weekday: "Tuesday", exercises: [
      X({name: "Squat", sets: 5, reps: "5", percent: 0.75, percentOf: "1rm", kind: "heavy", restSeconds: 150}),
      X({name: "RDL", sets: 3, reps: "8", kind: "second", restSeconds: 120}),
      X({name: "leg curl", sets: 3, reps: "12", restSeconds: 90})]},
    {name: "Upper B", weekday: "Thursday", exercises: [
      X({name: "OHP", sets: 4, reps: "6", kind: "heavy", restSeconds: 120}),
      X({name: "Lat Pulldown", reps: "10", kind: "second", restSeconds: 90}),
      X({name: "Curls", reps: "12", supersetGroup: "A", restSeconds: 90}),
      X({name: "Triceps Pushdown", reps: "12", supersetGroup: "A", restSeconds: 90})]},
    {name: "Lower B", weekday: "Friday", exercises: [
      X({name: "Deadlift", sets: 3, reps: "5", kind: "heavy", restSeconds: 180}),
      X({name: "Split squat", reps: "10 each leg", unilateral: true, alternating: "none", kind: "second", restSeconds: 90})]}],
};
const MATCH = {matches: [
  {given: "Flat Barbell Thing", match: "Bench Press", sure: true},
  {given: "OHP", match: "Overhead Press", sure: true},
  {given: "RDL", match: "Romanian Deadlift", sure: false},
  {given: "Split squat", match: "A Made Up Movement", sure: true}]};
const wrap = (obj)=> JSON.stringify({candidates: [{content: {parts: [{text: JSON.stringify(obj)}]}, finishReason: "STOP"}]});
/* Which call is which, from the system prompt the request carries. */
const answerFor = (body, answers)=>{
  const sys = JSON.parse(body).systemInstruction.parts[0].text;
  if(/^You are screening/.test(sys)) return answers.check;
  if(/^You transcribe/.test(sys)) return answers.doc;
  if(/^You are matching/.test(sys)) return answers.match;
  return {};
};

/* ---- the web ---- */
async function web(answers, files, refusals){
  const browser = await chromium.launch();
  try{
    const page = await browser.newPage({timezoneId: "UTC"});
    const seen = [];
    let refusal = null;
    await page.route(/^https?:/, async (r)=>{
      const u = r.request().url();
      if(!/element26-gemini/.test(u)) return r.abort();
      const body = r.request().postData() || "";
      seen.push({url: u, body, headers: r.request().headers()});
      if(refusal) return r.fulfill({status: refusal.status, contentType: refusal.html ? "text/html" : "application/json",
        headers: {"X-E26-Model": "gemini-3.6-flash", "Access-Control-Expose-Headers": "X-E26-Model", "Access-Control-Allow-Origin": "*"},
        body: refusal.html ? "<html>not here</html>" : JSON.stringify(refusal.body)});
      return r.fulfill({status: 200, contentType: "application/json", headers: {"Access-Control-Allow-Origin": "*"}, body: wrap(answerFor(body, answers))});
    });
    await page.clock.setFixedTime(AT);
    await page.addInitScript(()=>{
      localStorage.setItem("e26.account", JSON.stringify({id: "E26-X", key: "k".repeat(32), name: "T", createdAt: 1, cloud: false, ns: ""}));
      localStorage.setItem("e26.ns0", "E26-X");
      window.E26_NO_LIVE3D = true;
    });
    await page.goto(APP_URL);
    await page.waitForFunction(()=> typeof S !== "undefined" && !!S && typeof migrate === "function");
    const migrated = await page.evaluate((fx)=>{
      document.getElementById("splash")?.remove(); try{ OB = null; PF = null; hideModal(); }catch(e){}
      Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
      S.tourDone = true; S.active = null;
      migrate(); applySplit();
      window.__fx = [];
      toast = (m)=>{ window.__fx.push("toast:" + m); }; save = ()=>{ window.__fx.push("save"); };
      saveQuiet = ()=>{}; persist = ()=>{}; queueSync = ()=>{ window.__fx.push("queueSync"); };
      /* the web's redraw writes its display caches into S (streak, quiet): recorded, not run,
         as in _e0parity.mjs. The importer's own screen is drawn by renderAIImport, untouched. */
      render = ()=>{ window.__fx.push("render"); };
      return JSON.stringify(S);
    }, FX);
    const run = await page.evaluate(async ([text, files])=>{
      openAIImport(false);
      AI_IMP.text = text;
      AI_IMP.files = files.map((f)=> new File([Uint8Array.from(atob(f.b64), (c)=> c.charCodeAt(0))], f.name, {type: f.type}));
      await aiRun();
      const a = AI_IMP;
      const at = a.stage;
      if(at !== "processing" && at !== "questions" && at !== "review") return {stage: at, check: a.check, err: a.err};
      for(let i = 0; i < 100 && a.stage === "processing"; i++) await new Promise((r)=> setTimeout(r, 50));
      const J = (x)=> JSON.parse(JSON.stringify(x === undefined ? null : x));
      const first = J(a.result);
      const qs = aiVisibleQuestions().map((q)=> q.id);
      const nameFix = J(a.nameFix || {});
      const filled = aiUseAllRecommended();
      aiBuildResult();
      const second = J(a.result);
      const answersGiven = J(a.answers);
      askConfirm = async ()=> true;
      await aiUsePlan();
      return {stage: "adopted", first, qs, nameFix, filled, second, answersGiven, S: J(S), fx: window.__fx.slice()};
    }, [answers.text, files]);
    /* the refusals, one aiCall each, the web's own sentence */
    const said = [];
    for(const rf of refusals || []){
      refusal = rf;
      said.push(await page.evaluate(async ()=>{ try{ await aiCall([{text: "x"}], {system: "s", schema: {type: "OBJECT"}}); return "(no error)"; }catch(e){ return e.message; } }));
    }
    return {migrated, seen, run, said};
  }finally{ await browser.close(); }
}

/* ---- the phone ---- */
const RealDate = Date;
class Poisoned extends RealDate {
  constructor(...a){ if(!a.length) throw new Error("the phone read the wall clock (new Date())"); super(...a); }
  static now(){ throw new Error("the phone read the wall clock (Date.now())"); }
}
async function phone(migrated, answers, files, at){
  const seen = [];
  const fetch = async (url, init)=>{
    seen.push({url, body: init.body, headers: init.headers});
    return {ok: true, status: 200, headers: {get: ()=> null}, json: async ()=> JSON.parse(wrap(answerFor(init.body, answers)))};
  };
  const opts = {fetch, now: ()=> at, sleep: async ()=>{}, random: ()=> 0};
  globalThis.Date = Poisoned;
  try{
    const state = JSON.parse(migrated);
    const parts = P.buildParts(answers.text, files.map((f)=> ({name: f.name, mimeType: f.type, base64: f.b64})));
    const sc = await P.screen(parts, opts);
    if(sc.verdict !== "ok") return {seen, stage: sc.verdict === "blocked" ? "blocked" : "caution", check: sc.check};
    const reader = P.readerFor(state, at);
    const read = await P.extract(parts, reader, opts);
    if(read.blocked) return {seen, stage: "blocked", summary: read.summary};
    const J = (x)=> JSON.parse(JSON.stringify(x === undefined ? null : x));
    const nameFix = await P.resolveNames(reader, read.result, opts);
    const first = J(read.result);
    const answersGiven = {};
    const qs = P.visibleQuestions(read.questions, answersGiven).map((q)=> q.id);
    const filled = P.applyAllRecommended(reader, read.questions, answersGiven);
    const second = P.buildResult(reader, read.doc, answersGiven, nameFix);
    const adopted = P.adoptImport(state, second, answersGiven.goal, at);
    return {seen, run: {stage: "adopted", first, qs, nameFix, filled, second: J(second), answersGiven: J(answersGiven), S: J(adopted.state)}, lines: adopted.lines};
  }catch(e){ return {seen, error: String(e && e.stack || e)}; }
  finally{ globalThis.Date = RealDate; }
}

const FILES = [{name: "plan.csv", type: "text/csv", b64: Buffer.from(CSV).toString("base64")},
               {name: "plan.pdf", type: "application/pdf", b64: PDF.toString("base64")}];
const ANS = {text: PLAN_TEXT, check: CHECK, doc: DOC, match: MATCH};
const REFUSALS = [
  {status: 401, body: {error: {message: "Request is missing required authentication credential."}}},
  {status: 403, body: {error: {message: "Origin not allowed."}}},
  {status: 400, body: {error: {message: "API key not valid. Please pass a valid API key."}}},
  {status: 404, html: true},
  {status: 404, body: {error: {message: "models/gemini-3.6-flash is not found for API version v1beta"}}},
  {status: 429, body: {error: {message: "Too many plan reads from this connection. Give it a minute."}}},
  {status: 429, body: {error: {message: "Quota exceeded for metric: GenerateRequestsPerDayPerProjectPerModel-FreeTier"}}},
  {status: 429, body: {error: {message: "Resource has been exhausted (e.g. check quota)."}}},
  {status: 400, body: {error: {message: "Model \"x\" is not allowed by this proxy."}}},
];

const W = await web(ANS, FILES, REFUSALS);
const Ph = await phone(W.migrated, ANS, FILES, AT);

console.log("1 - THE SAME REQUESTS");
ck("the phone ran without reading the wall clock (the poisoned Date never threw)", !Ph.error, Ph.error);
ck(`the web made ${W.seen.length - REFUSALS.length} reading calls and the phone ${Ph.seen.length}: screening, reading, matching`,
   W.seen.length - REFUSALS.length === 3 && Ph.seen.length === 3, W.seen.length + " / " + Ph.seen.length);
const E0 = createEngine({});
ck("to the same proxy, the web's AI_PROXY", Ph.seen.every((s)=> s.url === E0.AI_PROXY) && W.seen.every((s)=> s.url.replace(/\/$/, "") === E0.AI_PROXY), Ph.seen.map((s)=> s.url).join(" "));
for(let i = 0; i < 3; i++){
  const a = W.seen[i] && W.seen[i].body, b = Ph.seen[i] && Ph.seen[i].body;
  ck(`request ${i + 1} (${["screening", "reading", "matching"][i]}): the body is byte for byte the web's (${(b || "").length} characters)`, a === b,
     a && b ? diffs(JSON.parse(a), JSON.parse(b)).join(" | ") : "missing");
}
const parts = Ph.seen[0] ? JSON.parse(Ph.seen[0].body).contents[0].parts : [];
ck("its parts: the pasted text, the CSV as text, the PDF as inline data", parts.length === 3 && /^Here is the plan:/.test(parts[0].text)
   && /^File "plan.csv"/.test(parts[1].text) && parts[2].inlineData && parts[2].inlineData.mimeType === "application/pdf", JSON.stringify(parts).slice(0, 200));
ck("no request from the phone carries an Origin or a key", Ph.seen.every((s)=> !Object.keys(s.headers).some((h)=> /origin|key|authorization/i.test(h))), JSON.stringify(Ph.seen[0] && Ph.seen[0].headers));

console.log("\n2 - THE SAME PROGRAMME, THE SAME QUESTIONS");
const A = W.run, B = Ph.run || {};
ck("the web got to the end of the flow", A.stage === "adopted", JSON.stringify(A).slice(0, 300));
const fixedTo = Object.values(B.nameFix || {});
ck(`the same names were matched (${fixedTo.join(", ")}); the unsure one and the made-up one were not`,
   JSON.stringify(A.nameFix) === JSON.stringify(B.nameFix) && fixedTo.length >= 1
   && !fixedTo.includes("Romanian Deadlift") && !fixedTo.includes("A Made Up Movement"), diffs(A.nameFix, B.nameFix).join(" | ") + " " + JSON.stringify(B.nameFix));
ck("the programme as first read is identical", JSON.stringify(A.first) === JSON.stringify(B.first), diffs(A.first, B.first).join("\n    "));
ck(`the same ${(B.qs || []).length} questions were asked (${(B.qs || []).join(", ")})`, JSON.stringify(A.qs) === JSON.stringify(B.qs), A.qs + " / " + B.qs);
ck(`"Choose for me" filled the same ${B.filled} answers`, A.filled === B.filled && JSON.stringify(A.answersGiven) === JSON.stringify(B.answersGiven), diffs(A.answersGiven, B.answersGiven).join(" | "));
ck("the programme with those answers is identical", JSON.stringify(A.second) === JSON.stringify(B.second), diffs(A.second, B.second).join("\n    "));
ck(`real work: ${B.second && B.second.customSplit.days.length} days, ${B.second && Object.values(B.second.program).flat().length} exercises, a superset, a percentage, a deload kept`,
   B.second && B.second.customSplit.days.length === 4 && Object.values(B.second.program).flat().some((e)=> e.superset)
   && Object.values(B.second.program).flat().some((e)=> e.pct > 0) && (B.second.meta.deloadWeeks || []).length === 1, "");

console.log("\n3 - ADOPTING IT");
ck("the whole state after \"Add the plan\" is identical to the web's", JSON.stringify(A.S) === JSON.stringify(B.S), diffs(A.S, B.S).join("\n    "));
const last = B.S && B.S.planLog[B.S.planLog.length - 1];
ck(`one plan history row, "programme" at the clock: ${last && last.changes.join(" / ")}`, !!last && last.kind === "programme" && last.at === AT && /Plan imported/.test(last.changes[0]), JSON.stringify(last));
ck("the cycle restarted, the document kept, the old finisher kept", B.S && B.S.pointer === 0 && B.S.cycleStart === AT && B.S.importSrc && B.S.importSrc.at === AT
   && JSON.stringify(B.S.program.finisher) === JSON.stringify(JSON.parse(W.migrated).program.finisher || []), "");
ck("the web saved and synced once (the phone does it through AppState.replaceState)", A.fx.includes("save") && A.fx.includes("queueSync"), A.fx.join(","));

console.log("\n4 - EVERY REFUSAL READS THE SAME");
const back = (s)=> String(s).replace(/the Plan tab/g, "the Program tab");
for(let i = 0; i < REFUSALS.length; i++){
  const rf = REFUSALS[i];
  const res = {ok: false, status: rf.status, headers: {get: (h)=> /x-e26-model/i.test(h) ? "gemini-3.6-flash" : null},
    json: async ()=>{ if(rf.html) throw new Error("not json"); return rf.body; }};
  let mine;
  try{ await P.callModel([{text: "x"}], {system: "s", schema: {type: "OBJECT"}}, {fetch: async ()=> res, sleep: async ()=>{}, now: ()=> AT}); mine = "(no error)"; }
  catch(e){ mine = e.message; }
  ck(`${rf.status} ${rf.html ? "(no JSON)" : (rf.body.error.message || "").slice(0, 40)}: "${mine.slice(0, 60)}…"`, back(mine) === W.said[i], "\n     web:   " + W.said[i] + "\n     phone: " + mine);
}

console.log("\n5 - SCREENING STOPS WHERE THE WEB STOPS");
for(const [label, check, want] of [
  ["a bank statement (reject)", {verdict: "reject", readable: true, isTrainingPlan: false, summary: "A bank statement."}, "blocked"],
  ["no exercises and no sets, whatever the verdict says", {verdict: "ok", readable: true, isTrainingPlan: true, hasExercises: false, hasSetsOrReps: false, summary: "x"}, "blocked"],
  ["a fragment (questionable)", {verdict: "questionable", readable: true, isTrainingPlan: true, summary: "Only page 2."}, "caution"],
]){
  const a2 = Object.assign({}, ANS, {check});
  const w2 = await web(a2, [], []);
  const p2 = await phone(w2.migrated, a2, [], AT);
  ck(`${label}: web "${w2.run.stage}", phone "${p2.stage}", and neither read the plan`, w2.run.stage === want && p2.stage === want && w2.seen.length === 1 && p2.seen.length === 1,
     w2.run.stage + " " + p2.stage + " " + w2.seen.length + " " + p2.seen.length);
}
{
  const a3 = Object.assign({}, ANS, {doc: {understood: false, problem: "This is a nutrition sheet, not a training plan.", days: []}});
  const w3 = await web(a3, [], []);
  const p3 = await phone(w3.migrated, a3, [], AT);
  ck(`the reading says it is not a plan after all: both stop ("${p3.summary}")`, w3.run.stage === "blocked" && p3.stage === "blocked" && p3.summary === "This is a nutrition sheet, not a training plan.", w3.run.stage + " " + p3.stage);
}

console.log("\n6 - CONTROL");
const later = await phone(W.migrated, ANS, FILES, AT + 3 * 86400e3);
ck("the same phone run 3 days later leaves a different state, so 3 can fail", !later.error && JSON.stringify(later.run.S) !== JSON.stringify(B.S), later.error || "no difference");
console.log("  (where: " + diffs(B.S, later.run && later.run.S).slice(0, 3).join(" | ") + ")");
console.log(bad ? ("BROKEN: " + bad) : "all good");
process.exit(bad ? 1 : 0);
