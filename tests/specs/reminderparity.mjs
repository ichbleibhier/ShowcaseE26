/* THE PHONE'S REMINDERS ARE THE WEB'S (lane RM, owner decision #7: on the phone only, no server push).

   The web computes every reminder in plannedReminders() (index.html, REMINDERS) and posts them to
   the account service. The phone computes the same set itself (mobile/src/ui/reminders/schedule.ts,
   the code the phone runs, loaded by Node with its types stripped) and schedules local notifications;
   it posts nothing. The web side here is the real app in Chromium, its page clock fixed at each step.
   Same fixture, same steps, same clock.

   Required:
   1. THE RULES. At every step, schedule.ts's plannedReminders(), given the web's own answers for the
      parts only the engine knows (reminderText, sessionNameFor, domsRemindFor, domsCheckMin), returns
      exactly the web's list (kind, time, title, body) without the rest clock, which the phone's rest
      alarm already owns. Its own helpers (predictedWake, typicalSleepH, sleepNeedH) equal the web's.
   2. THE FACTS. The phone's facts.ts, on the generated engine in Node at the same clock, gives the
      same training sentences and session names as the web, and therefore the same whole list, at
      every step where the web has no soreness check due (the phone has no soreness check yet: RM.md).
   3. REAL WORK: every kind appears somewhere (train, bed, wake, sore, sore2); a trained day moves
      the training reminder to tomorrow; a running sleep clock moves the bedtime one to tomorrow and
      the morning one later with "Looks like ... last night"; sleep tracking off drops both; a bad
      time drops the training one; the end-of-cycle, load-change and rebuild titles all appear.
   4. CONTROL: the same phone code with every clock a day later answers differently, so 1 can fail. */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { REPO, appFile } from "./_e26.mjs";
import { ck, finish, diffs, runWeb } from "./_e0parity.mjs";

/* ---- the phone's own code, loaded as it is ---- */
const tmp = path.join(REPO, "tests", ".out", "reminders");
mkdirSync(tmp, {recursive: true});
const core = JSON.stringify(pathToFileURL(appFile("packages/core/src/index.ts")).href);
writeFileSync(path.join(tmp, "schedule.ts"), readFileSync(appFile("mobile/src/ui/reminders/schedule.ts"), "utf8"));
writeFileSync(path.join(tmp, "facts.ts"), readFileSync(appFile("mobile/src/ui/reminders/facts.ts"), "utf8")
  .replace(/from "@element26\/core"/, "from " + core)
  .replace(/from "\.\/schedule"/, "from " + JSON.stringify(pathToFileURL(path.join(tmp, "schedule.ts")).href)));
const P = await import(pathToFileURL(path.join(tmp, "schedule.ts")).href);
const F = await import(pathToFileURL(path.join(tmp, "facts.ts")).href);

const NAMES = ["plannedReminders", "reminderText", "sessionNameFor", "domsRemindFor", "domsCheckMin", "gName",
  "predictedWake", "typicalSleepH", "sleepNeedH", "todayStr"];
/* What the web says at this step: its list (without the rest clock), the facts, its helpers. */
const LOOK = `(E, S, out, at)=>{
  out.prefs = {remindAt: S.remindAt, remindBed: S.remindBed, remindWake: S.remindWake};
  out.web = E.plannedReminders().filter((r)=> r.kind !== "rest");
  const tmr = new Date(at + 86400000).toLocaleDateString("en-CA");
  const doms = (d, strict)=> E.domsRemindFor(d, strict).map((m)=> E.gName(m).toLowerCase());
  out.facts = {
    trainedToday: (S.sessions || []).some((x)=> x && x.date === E.todayStr()),
    trainText: {today: E.reminderText(false), tomorrow: E.reminderText(true)},
    sessionName: {today: E.sessionNameFor(false), tomorrow: E.sessionNameFor(true)},
    doms: {checkMin: E.domsCheckMin(), today: doms(E.todayStr(), true), tomorrow: doms(tmr, false)}
  };
  out.pure = {wake: E.predictedWake(), typical: E.typicalSleepH(), need: E.sleepNeedH()};
}`;
const step = (body)=> `(E, S, out, at)=>{ ${body}; (${LOOK})(E, S, out, at); }`;
const T = (iso)=> Date.parse(iso);
const ON = `S.remindAt = "18:00"; S.remindBed = true; S.remindWake = true;`;
const WOKE = `for(let i = 1; i <= 5; i++){
  const d = new Date(at - i * 86400000).toISOString().slice(0, 10);
  S.checkins[d] = Object.assign({}, S.checkins[d], {wokeAt: Date.parse(d + "T0" + (6 + (i % 2)) + ":" + (10 + i * 5) + ":00Z"), sleep: String(6.5 + i * 0.25)});
}`;
const STEPS = [
  {label: "reminders all off, morning", at: T("2026-11-18T07:00:00Z"), src: step(``)},
  {label: "all three on, morning (no wake samples yet)", at: T("2026-11-18T07:05:00Z"), src: step(ON + `
    Object.keys(S.checkins).forEach((d)=>{ delete S.checkins[d].wokeAt; });`)},
  {label: "after the training hour", at: T("2026-11-18T19:30:00Z"), src: step(``)},
  {label: "five mornings logged, an approx one, a target", at: T("2026-11-19T08:00:00Z"), src: step(`${WOKE}
    S.checkins["2026-11-13"] = Object.assign({}, S.checkins["2026-11-13"], {wokeAt: Date.parse("2026-11-13T05:00:00Z"), approx: true, sleep: "9"});
    S.sleepTarget = 7.5;`)},
  {label: "trained today, before the hour", at: T("2026-11-19T12:00:00Z"), src: step(`
    S.sessions.push(Object.assign(JSON.parse(JSON.stringify(S.sessions[S.sessions.length - 1])), {id: "rm-today", date: "2026-11-19", startedAt: at - 7200e3, finishedAt: at - 3600e3}));`)},
  {label: "the sleep clock running at 23:40", at: T("2026-11-19T23:40:00Z"), src: step(`S.sleepPend = {startedAt: at - 60000, date: "2026-11-19"};`)},
  {label: "the morning after, said not yet tonight", at: T("2026-11-20T06:00:00Z"), src: step(`delete S.sleepPend; S.sleepAsked = "2026-11-20";`)},
  {label: "a wake time set, the hour moved to 7:05", at: T("2026-11-20T09:00:00Z"), src: step(`S.wakeTime = "06:45"; S.remindAt = "7:05";`)},
  {label: "the last session of the cycle", at: T("2026-11-20T10:00:00Z"), src: step(`
    S.cycleDone = Array.from({length: Math.max(0, ROTATION.length - 1)}, (_, i)=> i);`)},
  {label: "the app moved today's opening load", at: T("2026-11-21T10:00:00Z"), src: step(`
    S.cycleDone = [];
    const wid = todaysWorkoutId(); const e = S.program[wid][0];
    e.byApp = {at: at - 3 * 86400000, from: 95, to: 100, why: "Top of the range twice."}; e.weight = 100;`)},
  {label: "a rebuild on the opening movement", at: T("2026-11-22T10:00:00Z"), src: step(`
    const wid = todaysWorkoutId(); const e = S.program[wid][0];
    delete e.byApp; e.rebuild = {at: at - 86400000, from: 6, top: 10, weight: parseFloat(e.weight)};`)},
  {label: "sleep tracking off, a bad training time", at: T("2026-11-22T15:00:00Z"), src: step(`S.prefs.sleepPrompt = false; S.remindAt = "late";`)},
  {label: "back on, late evening", at: T("2026-11-23T21:00:00Z"), src: step(`S.prefs.sleepPrompt = true; S.remindAt = "18:00";`)},
  {label: "a rest taken this morning", at: T("2026-11-24T08:00:00Z"), src: step(`out.took = takeRestDay(todayStr());`)},
];

const web = await runWeb(NAMES, STEPS);
const outs = web.res.map((r)=> JSON.parse(r));

console.log("1 - THE RULES: schedule.ts against plannedReminders(), on the web's own facts");
outs.forEach((o, i)=>{
  const st = o.S, at = STEPS[i].at, w = o.out;
  const mine = P.plannedReminders(st, w.prefs, w.facts, at);
  ck(STEPS[i].label + ": the same " + w.web.length + " reminders (" + w.web.map((r)=> r.kind).join(", ") + ")",
     JSON.stringify(mine) === JSON.stringify(w.web), "\n    " + diffs(w.web, mine).join("\n    "));
  const pure = {wake: P.predictedWake(st), typical: P.typicalSleepH(st), need: P.sleepNeedH(st)};
  ck(STEPS[i].label + ": predictedWake, typicalSleepH, sleepNeedH", JSON.stringify(pure) === JSON.stringify(w.pure), "\n    " + diffs(w.pure, pure).join("\n    "));
});

console.log("\n2 - THE FACTS: facts.ts on the shared engine against the web's functions");
const phone = outs.map((o, i)=> F.reminderFacts(o.S, STEPS[i].at));
outs.forEach((o, i)=>{
  const w = o.out.facts, f = phone[i];
  const pick = (x)=> ({trainedToday: x.trainedToday, trainText: x.trainText, sessionName: x.sessionName});
  ck(STEPS[i].label + ": the training sentences and session names", JSON.stringify(pick(f)) === JSON.stringify(pick(w)), "\n    " + diffs(pick(w), pick(f)).join("\n    "));
  if(!w.doms.today.length && !w.doms.tomorrow.length){
    const whole = P.plannedReminders(o.S, o.out.prefs, f, STEPS[i].at);
    ck(STEPS[i].label + ": the whole list from the phone's own facts", JSON.stringify(whole) === JSON.stringify(o.out.web), "\n    " + diffs(o.out.web, whole).join("\n    "));
  }else{
    const whole = P.plannedReminders(o.S, o.out.prefs, f, STEPS[i].at);
    ck(STEPS[i].label + ": with a soreness check due on the web, the phone has the rest of the list and no soreness reminder",
       JSON.stringify(whole) === JSON.stringify(o.out.web.filter((r)=> r.kind !== "sore" && r.kind !== "sore2")) && f.doms.today.length === 0);
  }
});

console.log("\n3 - IT DID REAL WORK");
const all = outs.map((o)=> o.out.web);
const kinds = new Set(all.flat().map((r)=> r.kind));
ck("every kind appears (" + [...kinds].join(", ") + ")", ["train", "bed", "wake", "sore", "sore2"].every((k)=> kinds.has(k)));
const by = (i, k)=> all[i].find((r)=> r.kind === k);
ck("reminders off: no training, bedtime or morning reminder", !by(0, "train") && !by(0, "bed") && !by(0, "wake"));
ck("no wake samples yet: no morning reminder; with five: one", !by(1, "wake") && !!by(3, "wake"));
ck("after the hour the training reminder is tomorrow's", by(2, "train") && by(2, "train").at > STEPS[2].at + 12 * 3600e3);
ck("trained today: the training reminder moves to tomorrow", by(4, "train").at - STEPS[4].at > 24 * 3600e3);
ck("the sleep clock running: bedtime tomorrow, morning 'Looks like ... last night'", by(5, "bed").at - STEPS[5].at > 20 * 3600e3 && /^Looks like \d+h \d\dm last night$/.test(by(5, "wake").title), JSON.stringify(by(5, "wake")));
ck("a wake time and a target: 'Asleep by ... for your 7.5 h'", /^Asleep by .* for your 7\.5 h$/.test(by(7, "bed").title), by(7, "bed").title);
ck("the hour 7:05 is used", new Date(by(7, "train").at).toISOString().slice(11, 16) === "07:05");
ck("sleep tracking off drops both, a bad time drops training", !by(11, "bed") && !by(11, "wake") && !by(11, "train"));
const titles = all.map((l)=> (l.find((r)=> r.kind === "train") || {}).title || "");
ck("the end-of-cycle, load-change and rebuild titles all appear: " + JSON.stringify([titles[8], titles[9], titles[10]]),
   titles[8] === "Last session of the cycle" && / is up to /.test(titles[9]) && /, rebuilding$/.test(titles[10]));
ck("a rest day taken reads as one (" + JSON.stringify(all.map((l)=> (l.find((r)=> r.kind === "train") || {}).title).slice(-2)) + ")", all.some((l)=> l.some((r)=> r.title === "Rest day. Nothing to log")));
ck("the 64 limit: 70 reminders and the rest alarm's one keep the soonest 63", (()=>{
  const many = Array.from({length: 70}, (_, i)=> ({kind: "train", at: 1e12 + (70 - i) * 1000, title: "", body: ""}));
  const kept = P.capToLimit(many, 1);
  return kept.length === 63 && kept[0].at === 1e12 + 1000 && kept.every((r, i)=> !i || r.at > kept[i - 1].at);
})());

console.log("\n4 - CONTROL");
const later = outs.map((o, i)=> JSON.stringify(P.plannedReminders(o.S, o.out.prefs, o.out.facts, STEPS[i].at + 86400e3)));
ck("the same phone code with every clock a day later answers differently, so 1 can fail",
   later.some((s, i)=> s !== JSON.stringify(all[i])));
finish();
