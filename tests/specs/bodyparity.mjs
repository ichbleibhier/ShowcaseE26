/* THE BODY TAB ON THE PHONE IS THE WEB APP'S OWN READING (lane E0b, family 4).

   computeBodyAnalysisAt (the whole Body analysis at a named time, split out of the web's
   computeBodyAnalysis, no draw cache), landmarkCalibration, landmarkConfidence, the
   verdict (bodyStatus, bodyStatusNow), the tiles, the fact rows and the three to know,
   weigh-ins, the weight trend, check-ins, the recovery modifier, readiness per muscle, the
   niggle log and the plan week, through packages/core's generated engine. The same steps
   run in the real web app (Chromium, page clock fixed at each step) and in the engine in
   Node (engine.setClock, wall clock poisoned), from the same migrated fixture. Required:
   1. every answer (the full analysis, deep) and the whole state identical after every step;
   2. on the web, the old entry points still give exactly this: computeBodyAnalysis() and
      the per-draw cache bodyAnalysis() (inside a TAB_ANALYSIS draw, and the cache hit);
   3. real work: calibrated and uncalibrated muscles, calibration switched off, a fresh
      weigh-in and trend, enough check-ins for a recovery modifier, an open niggle, kg;
   4. CONTROL: the same engine with every step's clock 2 days later answers differently. */
import { ck, finish, diffs, runWeb, runEngine, compareAll } from "./_e0parity.mjs";

const NAMES = ["computeBodyAnalysisAt", "landmarkCalibration", "landmarkConfidence", "bodyStatus",
  "bodyStatusNow", "bodyTiles", "bodyRecoveryTiles", "bodyFactRows", "bodyKnowRows", "bodyWeightNow",
  "bodyLogList", "weightTrend", "checkinsOver", "recoveryModifier", "readinessToday", "activeHurts",
  "hurtLog", "planWeekNow", "unitWord"];

/* Everything the Body tab reads, at this step's clock. The `wrap` part runs only in the
   web page (computeBodyAnalysis, bodyAnalysis and TAB_ANALYSIS exist there and not in
   Node), where it must come out {plain:true, cached:true, hit:true} like the engine's. */
const LOOK = `(E, S, out, at)=>{
  const A = E.computeBodyAnalysisAt(at);
  out.A = A;
  const gs = Object.keys(A.lm);
  out.groups = gs;
  out.cal = {}; out.conf = {}; out.ready = {};
  gs.forEach((g)=>{ out.cal[g] = E.landmarkCalibration(g); out.conf[g] = E.landmarkConfidence(g); out.ready[g] = E.readinessToday(A, g); });
  out.cal.nobody = E.landmarkCalibration("nobody");
  out.status = E.bodyStatus(A); out.statusNow = E.bodyStatusNow(A);
  out.tiles = E.bodyTiles(A); out.recTiles = E.bodyRecoveryTiles(A);
  const rows = E.bodyFactRows(A);
  out.rows = rows;
  out.know = E.bodyKnowRows(rows, ""); out.know2 = E.bodyKnowRows(rows, '<div data-n="2">');
  out.weight = E.bodyWeightNow(); out.log = E.bodyLogList(); out.trend = E.weightTrend();
  out.checkins = E.checkinsOver(14); out.mod = E.recoveryModifier();
  out.hurts = E.activeHurts(); out.hurtCount = E.hurtLog().length;
  out.week = E.planWeekNow(); out.unit = E.unitWord();
  out.wrap = {plain: true, cached: true, hit: true};
  if(typeof window !== "undefined" && typeof computeBodyAnalysis === "function"){
    const j = JSON.stringify(A);
    out.wrap.plain = JSON.stringify(computeBodyAnalysis()) === j;
    const prev = TAB_ANALYSIS;
    TAB_ANALYSIS = {now: at, muscles: new Map(), windows: new Map()};
    try{ const c = bodyAnalysis(); out.wrap.cached = JSON.stringify(c) === j; out.wrap.hit = bodyAnalysis() === c; }
    finally{ TAB_ANALYSIS = prev; }
  }
}`;
const step = (body)=> `(E, S, out, at)=>{ ${body}; (${LOOK})(E, S, out, at); }`;

const T = (iso)=> Date.parse(iso);
const STEPS = [
  {at: T("2026-11-18T07:00:00Z"), src: step(``)},
  {at: T("2026-11-18T19:30:00Z"), src: step(`
    const day = new Date(at).toISOString().slice(0, 10);
    S.bodyLog = S.bodyLog || {};
    S.bodyLog["2026-11-10"] = {w: 141.2, t: "07:10"};
    S.bodyLog[day] = {w: 142.4, t: "19:20", waist: 31};
    for(let i = 0; i < 7; i++){
      const d = new Date(at - i * 86400000).toISOString().slice(0, 10);
      S.checkins[d] = Object.assign({}, S.checkins[d], {sleep: String(5 + (i % 3) * 0.5), energy: String(3 + (i % 2))});
    }
    S.hurts.push({id: "bp1", ex: "Barbell Bench Press", exKey: "barbell bench press", where: "shoulder",
      level: "sore", note: "", at: at - 3600e3, date: day, first: day, times: 1});
  `)},
  {at: T("2026-11-21T10:00:00Z"), src: step(`
    delete S.lmCal.chest;
  `)},
  {at: T("2026-11-25T12:00:00Z"), src: step(`
    S.prefs.lmNoCal = true; S.prefs.units = "kg";
  `)},
];
const LABELS = ["morning after", "weigh-in, check-ins, a niggle", "chest uncalibrated", "calibration off, kg"];

const web = await runWeb(NAMES, STEPS);
const eng = runEngine(web.migrated, STEPS);
console.log("1 - THE SAME STEPS: THE ENGINE IN NODE AGAINST THE WEB APP");
const outs = compareAll(web, eng, null, LABELS);

console.log("\n2 - THE WEB'S OWN ENTRY POINTS GIVE THE SAME READING");
const webOuts = web.res.map((r)=> JSON.parse(r).out);
webOuts.forEach((o, i)=> ck(LABELS[i] + ": computeBodyAnalysis(), the draw cache and its hit all equal computeBodyAnalysisAt(now)",
  o.wrap.plain && o.wrap.cached && o.wrap.hit, JSON.stringify(o.wrap)));

console.log("\n3 - IT DID REAL WORK");
const [a, b, c, d] = outs;
const keys = ["now", "win", "lm", "wk", "prevWk", "fat", "rec", "grow", "inj", "vol", "projected", "midCycle", "planDays", "state", "totals", "modInfo", "rwk", "cyc", "weak"];
ck("the analysis has every part the Body tab reads", keys.every((k)=> k in a.A), keys.filter((k)=> !(k in a.A)).join(","));
ck(`it is the step's time (${a.A.now}) and has sets in it (${a.A.totals.setsWk} this window)`, a.A.now === STEPS[0].at && a.A.totals.setsWk > 0 && a.groups.length >= 10);
ck(`chest is calibrated (${a.cal.chest.blocks} blocks, ${a.conf.chest.k}), an unknown group is not`,
   a.cal.chest.blocks > 0 && a.conf.chest.k !== "population" && a.cal.nobody.mev === 1 && a.cal.nobody.blocks === 0);
ck("the verdict, tiles and fact rows are filled", a.status && a.status.title && a.tiles.length === 4 && a.recTiles.length >= 3 && a.rows.length === 7);
ck(`a weigh-in today is the weight now (${b.weight}) and in the log first`, b.weight === 142.4 && b.log[0].w === 142.4);
ck(`seven check-ins give a recovery modifier (${b.mod.mod}, ${b.mod.days} days)`, !b.mod.thin && b.mod.days >= 7 && b.checkins.length >= 7);
ck(`the niggle is open and leads the things to know ("${b.know[0] && b.know[0].value}")`, b.hurts.length === 1 && b.know[0].section === "niggles" && b.know2.some((r)=> r.section === "notices"));
ck("chest with no calibration reads the population figure", c.cal.chest.blocks === 0 && c.conf.chest.k === "population");
ck("calibration switched off is off, and kg is kg", d.cal.chest.off === true && d.unit === "kg" && d.tiles[1].label.startsWith("kg"));
ck("the niggle is still open a week on (stale after four)", d.hurts.length === 1);

console.log("\n4 - CONTROL");
const later = runEngine(web.migrated, STEPS, 2 * 86400e3);
const differ = later.res.some((r, i)=> r !== eng.res[i]);
ck("the same engine with every clock 2 days later answers differently, so 1 can fail", !later.error && differ, later.error || "no difference");
console.log("  (where: " + diffs(JSON.parse(eng.res[0]).out, JSON.parse(later.res[0]).out).slice(0, 3).join(" | ") + ")");
finish();
