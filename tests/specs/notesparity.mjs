/* THE ADVICE STACK ON THE PHONE IS THE WEB APP'S OWN (lane E0c, for lane B).

   The web builds Today's notes with deloadNote, sleepNote, asymNote, focusNote and
   ruleNotes (each {k, act, label, line, body}; label is plain text, line too unless
   raw is set (the grade row), body is HTML) and reads a muscle's readiness with readinessToday. They are now generated from
   index.html. The same steps run in the real web app (Chromium, page clock fixed per
   step) and in the engine in Node (engine.setClock, wall clock poisoned), from the same
   migrated fixture. Required:
   1. every answer and the whole state identical after every step;
   2. real work: a deload due, running (day N of 7) and just finished; a session too late
      for the night and the trim it suggests; the asymmetry re-test card; the last grade's
      row for each day; the rules in force (easing in, the weaker side); readiness;
   3. CONTROL: the same engine with every step's clock 2 days later answers differently. */
import { ck, finish, diffs, runWeb, runEngine, compareAll } from "./_e0parity.mjs";

const NAMES = ["deloadNote", "sleepNote", "asymNote", "focusNote", "ruleNotes", "todayNotes", "computeBodyAnalysisAt", "readinessToday"];
const T = (iso)=> Date.parse(iso);
const J = "const J = (x)=> JSON.parse(JSON.stringify(x === undefined ? null : x));";
const DAYS = `const DAYS = ["pushA", "pullA", "legsA", "pushB", "pullB", "legsB"];`;
const ALL = `const all = ()=> ({deload: J(E.deloadNote()), asym: J(E.asymNote()), rules: J(E.ruleNotes()),
    sleep: DAYS.map((w)=> J(E.sleepNote(w))), focus: DAYS.map((w)=> J(E.focusNote(w))), stack: DAYS.map((w)=> J(E.todayNotes(w)))});`;
const STEPS = [
  /* 1. the fixture as it is, the morning after its last session */
  {at: T("2026-11-18T08:00:00Z"), src: `(E, S, out, at)=>{ ${J} ${DAYS} ${ALL}
    out.now = all();
    const A = E.computeBodyAnalysisAt(at);
    out.ready = Object.keys(A.lm).map((g)=> [g, J(E.readinessToday(A, g))]);
  }`},
  /* 2. late at night with a fixed wake time: too late for the full session */
  {at: T("2026-11-18T23:40:00Z"), src: `(E, S, out, at)=>{ ${J} ${DAYS} ${ALL}
    S.wakeTime = "06:00"; S.sleepTarget = 8;
    out.late = all();
    S.sleepGuard = "off"; out.off = DAYS.map((w)=> J(E.sleepNote(w))); delete S.sleepGuard;
  }`},
  /* 3. a deload started two days ago; the re-test card unseen; a new plan easing in */
  {at: T("2026-11-19T12:00:00Z"), src: `(E, S, out, at)=>{ ${J} ${DAYS} ${ALL}
    delete S.wakeTime;
    S.deload = {startedAt: at - 2 * 86400e3, reason: "scheduled"};
    S.asymRetest = Object.assign({}, S.asymRetest || {}, {at: at - 3600e3, seen: false, retired: ["Single-Arm Dumbbell Row"], kept: ["Dumbbell Bulgarian Split Squat"]});
    S.planStart = at - 5 * 86400e3;
    out.running = all();
  }`},
  /* 4. the deload ended yesterday */
  {at: T("2026-11-21T12:00:00Z"), src: `(E, S, out, at)=>{ ${J} ${DAYS} ${ALL}
    S.deload = Object.assign({}, S.deload, {endedAt: at - 86400e3});
    out.ended = all();
  }`},
];
const LABELS = ["morning", "late at night", "deload running", "deload just ended"];

const web = await runWeb(NAMES, STEPS);
const eng = runEngine(web.migrated, STEPS);
console.log("1 - THE SAME STEPS: THE ENGINE IN NODE AGAINST THE WEB APP");
const [a, b, c, d] = compareAll(web, eng, null, LABELS);

console.log("\n2 - IT DID REAL WORK");
const show = (n)=> n ? n.label + ": " + n.line : "none";
ck(`this morning: deload ${show(a.now.deload)}; ${a.now.focus.filter(Boolean).length} grade rows`, a.now.focus.some(Boolean));
ck(`readiness read for ${a.ready.length} muscles`, a.ready.length > 5 && a.ready.some((x)=> x[1]));
ck(`too late tonight (${show(b.late.sleep.find(Boolean))}); nothing with the guard off`, b.late.sleep.some((n)=> n && n.k === "sleep") && b.off.every((n)=> n === null));
ck(`deload running (${show(c.running.deload)})`, !!c.running.deload && /day 3 of/.test(c.running.deload.label));
ck(`the re-test card (${show(c.running.asym)})`, !!c.running.asym && c.running.asym.k === "asym");
ck(`the rules in force (${c.running.rules.map((n)=> n.label).join(", ") || "none"})`, c.running.rules.length > 0);
ck(`just finished (${show(d.ended.deload)})`, !!d.ended.deload && /finished/.test(d.ended.deload.label));
ck("every label is plain words; a line is plain unless the note says raw (the grade row's tap)", [a.now, b.late, c.running, d.ended].flatMap((o)=> [o.deload, o.asym, ...o.rules, ...o.sleep, ...o.focus]).filter(Boolean)
  .every((n)=> typeof n.label === "string" && typeof n.line === "string" && !/</.test(n.label) && (n.raw || !/</.test(n.line))));

ck("todayNotes is the stack in the web's order", [a.now, b.late, c.running, d.ended].every((o)=> o.stack.every((st, i)=>
  JSON.stringify(st) === JSON.stringify([o.deload, o.sleep[i], o.asym, o.focus[i]].concat(o.rules).filter(Boolean)))));

console.log("\n3 - CONTROL");
const later = runEngine(web.migrated, STEPS, 2 * 86400e3);
ck("the same engine with every clock 2 days later answers differently, so 1 can fail", !later.error && later.res.some((r, i)=> r !== eng.res[i]), later.error || "no difference");
console.log("  (where: " + diffs(JSON.parse(eng.res[2]).out, JSON.parse(later.res[2]).out).slice(0, 3).join(" | ") + ")");
finish();
