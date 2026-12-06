/* REST DAYS AND CHECK-INS ON THE PHONE ARE THE WEB APP'S OWN (lane E0, family 2).

   takeRestDay, releaseRestDay, the skip log, restOwedNow, scheduledRestToday, isRestToday,
   restDueNotToday, the credits, sleepWindow / sleepWindowNow / sleepProjection /
   trimForSleep and energyDue, through packages/core's generated engine. The same steps run
   in the real web app (Chromium, page clock fixed at each step) and in the engine in Node
   (engine.setClock, wall clock poisoned), from the same migrated fixture, across four
   moments: the morning after the fixture, that night inside the sleep window, two days on,
   and a week on with rests as floating credits. Required:
   1. every answer and the whole state identical after every step;
   2. real work: a rest taken and refused twice (duplicate, out of credits), given back
      with and without unlogging (tombstone), a skip and its undo, the sleep window
      computed with a wake time and its "ask about sleep" hour, an energy check-in seen;
   3. CONTROL: the same engine with every step's clock 2 days later answers differently. */
import { ck, finish, diffs, runWeb, runEngine, compareAll } from "./_e0parity.mjs";

const NAMES = ["takeRestDay", "releaseRestDay", "takeSkipDay", "releaseSkipDay", "restOwedNow",
  "scheduledRestToday", "isRestToday", "restDueNotToday", "restCreditsLeft", "restDaysThisCycle",
  "restsFloat", "sleepWindow", "sleepWindowNow", "sleepProjection", "trimForSleep", "energyDue"];

/* What every step asks before it acts. */
const LOOK = `(E, S, out, at)=>{
  const day = new Date(at).toISOString().slice(0, 10);
  out.day = day;
  out.ask = {sched: E.scheduledRestToday(), isRest: E.isRestToday(), dueNotToday: E.restDueNotToday(),
    owed: E.restOwedNow(), left: E.restCreditsLeft(), float: E.restsFloat(), list: E.restDaysThisCycle().slice(),
    energy: E.energyDue(), sleepAsk: E.sleepWindowNow()};
  out.sleep = ["pushA", "pullB", "legsB"].map((w)=>{
    const proj = E.sleepProjection(w);
    if(!S.wakeTime) return {proj};
    const win = E.sleepWindow(w), later = E.sleepWindow(w, at + 3 * 3600e3);
    const t = E.trimForSleep(w, later);
    return {proj, win, later, keep: t.keep.map((e)=> e.name), drop: t.drop.map((e)=> e.name)};
  });
}`;
const step = (body)=> `(E, S, out, at)=>{ (${LOOK})(E, S, out, at); const day = out.day; out.act = []; ${body} }`;

const T = (iso)=> Date.parse(iso);
const STEPS = [
  {at: T("2026-11-18T07:00:00Z"), src: step(`
    out.act.push(["take today", E.takeRestDay(day), E.restDaysThisCycle().slice(), S.restLog.slice(-3)]);
    out.act.push(["take it again", E.takeRestDay(day)]);
    out.act.push(["after", E.isRestToday(), E.restCreditsLeft(), E.restOwedNow()]);
    out.act.push(["give it back, keep the log", E.releaseRestDay(day, false), E.restDaysThisCycle().slice(), S.restLog.slice(-2), (S.restDeleted || []).slice()]);
    out.act.push(["take it again", E.takeRestDay(day)]);
    out.act.push(["unlog it", E.releaseRestDay(day, true), S.restLog.slice(-2), S.restDeleted.slice()]);
    out.act.push(["re-take lifts the tombstone", E.takeRestDay(day), S.restDeleted.slice()]);
    out.act.push(["energy before", E.energyDue()]);
    S.checkins[day] = Object.assign({}, S.checkins[day], {energy: "4"});
    out.act.push(["energy after a check-in", E.energyDue()]);
  `)},
  {at: T("2026-11-18T23:15:00Z"), src: step(`
    S.wakeTime = "06:30"; S.sleepTarget = "7.5";
    out.after = ["pushA", "legsB"].map((w)=> E.sleepWindow(w));
    out.act.push(["sleep hour", E.sleepWindowNow()]);
    out.act.push(["skip yesterday", E.takeSkipDay("2026-11-17"), E.takeSkipDay("2026-11-17"), S.skipLog.slice()]);
    out.act.push(["unskip", E.releaseSkipDay("2026-11-17"), S.skipLog.slice(), S.restDeleted.slice()]);
  `)},
  {at: T("2026-11-20T12:00:00Z"), src: step(`
    out.act.push(["free a credit", E.releaseRestDay(day === "2026-11-20" ? "2026-11-18" : day), E.restCreditsLeft()]);
    const tries = [];
    for(const d of ["2026-11-19", "2026-11-20", "2026-11-21", "2026-11-22"]) tries.push([d, E.takeRestDay(d)]);
    out.act.push(["spend every credit", tries, E.restCreditsLeft(), E.restDaysThisCycle().slice()]);
    out.act.push(["release one", E.releaseRestDay("2026-11-19"), E.restCreditsLeft()]);
  `)},
  {at: T("2026-11-25T18:00:00Z"), src: step(`
    S.prefs.restMode = "floating";
    out.act.push(["floating", E.restsFloat(), E.restOwedNow(), E.scheduledRestToday(), E.restCreditsLeft()]);
    S.prefs.sleepPrompt = false;
    out.act.push(["sleep prompt off", E.sleepWindowNow()]);
  `)},
];
const LABELS = ["morning after", "that night", "two days on", "a week on, floating"];

const web = await runWeb(NAMES, STEPS);
const eng = runEngine(web.migrated, STEPS);
console.log("1 - THE SAME STEPS: THE ENGINE IN NODE AGAINST THE WEB APP");
const outs = compareAll(web, eng, null, LABELS);

console.log("\n2 - IT DID REAL WORK");
const [a, b, c, d] = outs;
const act = (o, k)=> o.act.find((x)=> x[0] === k) || [];
ck(`a rest was taken today (${a.day}) and a second take refused`, act(a, "take today")[1] === true && act(a, "take it again")[1] === false);
ck("given back keeping the log, then unlogged with a tombstone, then the tombstone lifted",
   a.act[3][3].includes(a.day) && !a.act[3][4].includes(a.day) && a.act[5][3].includes(a.day) && !a.act[5][2].includes(a.day) && a.act[6][1] === true && !a.act[6][2].includes(a.day));
ck("the energy check-in is due, then seen", act(a, "energy before")[1] === true && act(a, "energy after a check-in")[1] === false);
ck(`the sleep window is worked out with a wake time (Push A latest start ${new Date(b.after[0].latestStart).toISOString()}, fits ${b.after[0].fits}, over by ${b.after[0].overBy} min)`,
   typeof b.after[0].latestStart === "number" && typeof c.sleep[0].win.latestStart === "number" && c.sleep.some((x)=> x.keep.length));
ck("23:15 is the hour to ask about sleep; off is off", act(b, "sleep hour")[1] === true && act(d, "sleep prompt off")[1] === false);
ck("a skip is logged once and undone with a tombstone", act(b, "skip yesterday")[1] === true && act(b, "skip yesterday")[2] === false && act(b, "unskip")[3].includes("2026-11-17"));
const spend = act(c, "spend every credit");
ck(`credits run out (${spend[1] && spend[1].map((x)=> x[1] ? "y" : "n").join("")}) and one comes back`, spend[1].some((x)=> x[1]) && spend[1].some((x)=> !x[1]) && spend[2] === 0 && act(c, "free a credit")[2] === 1 && act(c, "release one")[2] === 1);
ck("floating rests are on", act(d, "floating")[1] === true);

console.log("\n3 - CONTROL");
const later = runEngine(web.migrated, STEPS, 2 * 86400e3);
const differ = later.res.some((r, i)=> r !== eng.res[i]);
ck("the same engine with every clock 2 days later answers differently, so 1 can fail", !later.error && differ, later.error || "no difference");
console.log("  (where: " + diffs(JSON.parse(eng.res[0]).out, JSON.parse(later.res[0]).out).slice(0, 3).join(" | ") + ")");
finish();
