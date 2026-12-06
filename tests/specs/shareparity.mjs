/* WHAT A COACH LINK CARRIES, BUILT ON THE PHONE, IS THE WEB APP'S OWN SNAPSHOT (lane E0b,
   family 5).

   buildShareSnapshot(opts, at, displayName, analysis), split out of the web's
   shareSnapshot(), and shareOpts(), through packages/core's generated engine. The same
   steps run in the real web app (Chromium, page clock fixed) and in the engine in Node
   (engine.setClock, wall clock poisoned), from the same migrated fixture, with private
   things planted in the state (a sync key, an account id, long notes). Required:
   1. every snapshot and the whole state identical, for every option off and on (each
      extra alone, all off, all on, the stored options, a share window);
   2. on the web, shareSnapshot(opts) is still exactly buildShareSnapshot(opts, now,
      accountName(), bodyAnalysis); the analysis argument (absent, an object, a function)
      gives the same snapshot;
   3. the allowlist: only the named top-level parts, each extra present only when on,
      notes empty when notes are off, the truncation limits, the display name only without
      a setup name, and nothing that looks like a credential (the web's SHARE_FORBIDDEN);
   4. CONTROL: the same engine with every step's clock 2 days later answers differently.
   Making, listing and revoking a link (network) are not in the engine and not here. */
import { ck, finish, diffs, runWeb, runEngine, compareAll } from "./_e0parity.mjs";

const NAMES = ["buildShareSnapshot", "shareOpts", "setShareOpt", "computeBodyAnalysisAt"];
const EXTRAS = ["body", "sleep", "injuries", "notes"];
const OPTS = [
  ["all off", {body: false, sleep: false, injuries: false, notes: false}],
  ["body only", {body: true}], ["sleep only", {sleep: true}], ["injuries only", {injuries: true}],
  ["notes only", {notes: true}],
  ["all on, 7 days", {body: true, sleep: true, injuries: true, notes: true, days: 7}],
  ["stored options", null],
];

/* Every option set, at this step's clock. On the web (shareSnapshot exists there, not in
   Node) the old wrapper must equal the new build; the engine side writes the same true. */
const LOOK = `(E, S, out, at)=>{
  out.opts = E.shareOpts();
  out.snaps = ${JSON.stringify(OPTS)}.map(([k, o])=> [k, E.buildShareSnapshot(o, at, "Sam", null)]);
  const A = E.computeBodyAnalysisAt(at);
  const j = JSON.stringify(E.buildShareSnapshot(null, at, "Sam", null));
  out.analysisArg = JSON.stringify(E.buildShareSnapshot(null, at, "Sam", A)) === j
    && JSON.stringify(E.buildShareSnapshot(null, at, "Sam", ()=> A)) === j;
  out.wrap = true;
  if(typeof window !== "undefined" && typeof shareSnapshot === "function"){
    out.wrap = ${JSON.stringify(OPTS)}.every(([k, o])=>
      JSON.stringify(shareSnapshot(o)) === JSON.stringify(E.buildShareSnapshot(o, Date.now(), accountName(), bodyAnalysis)));
  }
}`;
const step = (body)=> `(E, S, out, at)=>{ ${body}; (${LOOK})(E, S, out, at); }`;

const T = (iso)=> Date.parse(iso);
const STEPS = [
  {at: T("2026-11-18T07:00:00Z"), src: step(`
    /* private things that must never travel */
    S.sync = {key: "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4", endpoint: "https://x.invalid"};
    S.account = {id: "E26-AB12-CD34", token: "ghp_secret"};
    const wid = Object.keys(S.program)[0];
    S.program[wid][0].note = "n".repeat(250);
    S.sessions[S.sessions.length - 1].note = "s".repeat(260);
    S.exNotes = S.exNotes || [];
    for(let i = 0; i < 70; i++) S.exNotes.push({at: at - i * 60000, ex: "Barbell Bench Press", text: "t".repeat(300)});
    S.bodyLog["2026-11-17"] = {w: 141.8, t: "07:00"};
    S.hurts.push({id: "sh1", ex: "Barbell Bench Press", exKey: "barbell bench press", where: "elbow",
      level: "sore", at: at - 7200e3, date: "2026-11-18", first: "2026-11-18", times: 1});
  `)},
  {at: T("2026-11-20T18:00:00Z"), src: step(`
    S.shareOpts = {days: 400, body: true, sleep: 1, injuries: 0, notes: false};
    S.setup.name = "";
  `)},
  {at: T("2026-11-21T09:00:00Z"), src: step(`
    E.setShareOpt("notes", true);
  `)},
];
const LABELS = ["planted private data", "stored options, no setup name", "notes switched on with setShareOpt"];

const web = await runWeb(NAMES, STEPS);
const eng = runEngine(web.migrated, STEPS);
console.log("1 - THE SAME STEPS: THE ENGINE IN NODE AGAINST THE WEB APP");
const outs = compareAll(web, eng, null, LABELS);

console.log("\n2 - THE WEB'S OWN shareSnapshot() AND THE ANALYSIS ARGUMENT");
const webOuts = web.res.map((r)=> JSON.parse(r).out);
webOuts.forEach((o, i)=> ck(LABELS[i] + ": shareSnapshot(opts) equals buildShareSnapshot for all " + OPTS.length + " option sets", o.wrap === true));
outs.forEach((o, i)=> ck(LABELS[i] + ": no analysis, the analysis, and a function returning it give one snapshot", o.analysisArg === true));

console.log("\n3 - THE ALLOWLIST");
/* The web's own forbidden patterns (index.html SHARE_FORBIDDEN), copied. */
const FORBIDDEN = [/\bE26-[0-9A-Z]{4}-[0-9A-Z]{4}\b/, /\b[a-f0-9]{32,}\b/i, /"key"/i, /"token"/i,
  /"keyHash"/i, /"endpoint"/i, /\bghp_/, /BEARER/i];
const BASE = ["v", "at", "app", "unit", "of", "who", "plan", "volume", "lifts", "records", "grades", "streak", "quality"];
const [a, b, c] = outs;
for(const [o, at, lab] of [[a, STEPS[0].at, LABELS[0]], [b, STEPS[1].at, LABELS[1]]]){
  for(const [k, snap] of o.snaps){
    const opt = (OPTS.find((x)=> x[0] === k) || [])[1] || o.opts;
    const on = EXTRAS.filter((x)=> !!(opt && opt[x] != null ? opt[x] : o.opts[x]));
    const want = [...BASE, ...on].sort();
    const have = Object.keys(snap).sort();
    ck(`${lab}, ${k}: only the allowlisted parts (${on.join("+") || "no extras"})`, JSON.stringify(have) === JSON.stringify(want), have.join(","));
    ck(`${lab}, ${k}: "of" says which extras are in`, EXTRAS.every((x)=> snap.of[x] === on.includes(x)));
    const text = JSON.stringify(snap);
    const hit = FORBIDDEN.find((re)=> re.test(text));
    ck(`${lab}, ${k}: nothing that looks like a credential`, !hit && !text.includes("E26-X") && !text.includes("x.invalid"), String(hit));
    ck(`${lab}, ${k}: stamped with the step's time`, snap.at === at);
    const notesOn = on.includes("notes");
    const planNotes = snap.plan.days.flatMap((d)=> d.exercises.map((e)=> e.note));
    const gradeNotes = snap.grades.map((g)=> g.note);
    ck(`${lab}, ${k}: plan and session notes ${notesOn ? "cut to 180 and 200" : "empty"}`, notesOn
      ? planNotes.some((n)=> n.length === 180) && planNotes.every((n)=> n.length <= 180) && gradeNotes.some((n)=> n.length === 200) && gradeNotes.every((n)=> n.length <= 200)
      : planNotes.every((n)=> n === "") && gradeNotes.every((n)=> n === ""));
    if(notesOn) ck(`${lab}, ${k}: the 60 newest exercise notes, 200 characters each`, snap.notes.length === 60 && snap.notes.every((n)=> n.text.length <= 200));
    if(on.includes("body")) ck(`${lab}, ${k}: weigh-ins, newest first`, snap.body.length > 0 && snap.body[0].d >= snap.body[snap.body.length - 1].d);
    if(on.includes("sleep")) ck(`${lab}, ${k}: check-ins, at most 84`, snap.sleep.length > 0 && snap.sleep.length <= 84);
    if(on.includes("injuries")) ck(`${lab}, ${k}: niggles, without notes or ids`, snap.injuries.length > 0 && snap.injuries.every((h)=> Object.keys(h).sort().join() === "area,at,ex,settled,sev"));
  }
}
ck(`the setup name is used first ("${a.snaps[0][1].who.name}"), the display name only without one ("${b.snaps[0][1].who.name}")`,
   a.snaps[0][1].who.name === "Phineas" && b.snaps[0][1].who.name === "Sam");
ck("setShareOpt stores the option and asks the host to save and sync", c.opts.notes === true && c.effects.slice(0, 2).join() === "save,queueSync" && c.snaps.find((x)=> x[0] === "stored options")[1].of.notes === true, JSON.stringify(c.effects));
ck(`stored options are filled and clamped (days ${b.opts.days}, sleep ${b.opts.sleep})`, b.opts.days === 90 && b.opts.sleep === true && b.opts.injuries === false && a.opts.days === 30);
ck("the snapshot carries the plan, the volume against landmarks, records and grades",
   a.snaps[0][1].plan.days.length > 0 && a.snaps[0][1].volume && Object.keys(a.snaps[0][1].volume.weekly).length >= 10 && a.snaps[0][1].records.length > 0 && a.snaps[0][1].grades.length > 0);

console.log("\n4 - CONTROL");
const later = runEngine(web.migrated, STEPS, 2 * 86400e3);
const differ = later.res.some((r, i)=> r !== eng.res[i]);
ck("the same engine with every clock 2 days later answers differently, so 1 can fail", !later.error && differ, later.error || "no difference");
console.log("  (where: " + diffs(JSON.parse(eng.res[0]).out, JSON.parse(later.res[0]).out).slice(0, 3).join(" | ") + ")");
finish();
