/* RETURN-FROM-BREAK ("RAMP-BACK").

   The feature's whole contract, driven through the real app: the tiers and their
   boundaries, the per-muscle rule, the baseline, the rounding, the schedule, the
   autoregulation, the sick and injured branches, and the three things it must NEVER do
   — touch the programme, touch the log, or change anything before you accept it.

   EVERY SECTION CARRIES A CONTROL. A reader that answers null because its fixture is
   thin is indistinguishable from one that correctly found nothing, which has hidden a
   broken test in this suite three times (docs/open-work.md). So each rule is given a
   case it MUST fire on in the same run as the case it must not. */
import { APP_URL, chromium } from './_e26.mjs';

const b = await chromium.launch();
const p = await (await b.newContext({viewport:{width:393, height:852}})).newPage();
const errs = []; p.on('pageerror', e=> errs.push(e.message)); p.on('dialog', d=> d.accept());
let bad = 0;
const ck = (n, c, extra)=>{ console.log((c ? "  ok  " : "  BROKEN  ") + n + (c ? "" : " :: " + (extra === undefined ? "" : JSON.stringify(extra)))); if(!c) bad++; };

await p.route(/^https?:/, r=> r.abort());
/* The suite keeps the offer from arriving by itself (see _e26.mjs); here it is the point. */
await p.addInitScript(()=>{ window.E26_NO_RAMP_PROMPT = false; localStorage.clear();
  localStorage.setItem('e26.account', JSON.stringify({id:'E26-X', key:'k'.repeat(32), name:'Fer', createdAt:1, cloud:false, ns:''}));
  localStorage.setItem('e26.ns0', 'E26-X'); });
await p.goto(APP_URL, {waitUntil: 'domcontentloaded'});
await p.waitForFunction(()=> typeof S !== 'undefined' && !!S, null, {timeout: 20000});
const ev = (fn, a)=> p.evaluate(fn, a);

/* A LOG WITH A HOLE IN IT. `gap` days ago was the last session; before that, a clean
   twice-a-week bench and squat at steady loads, which is what the baseline reads. */
await ev(()=>{
  window.__seed = (gap, opts)=>{
    const o = opts || {};
    const sp = document.getElementById('splash'); if(sp) sp.remove();
    try{ OB = null; }catch(e){} hideModal();
    document.body.classList.remove('ai-open','onboarding','pfl-open','spec-open','build-open','news-open');
    S.seenNews = 'x'; S.tourDone = true; S.geo = 'off'; S.priorTrainingWeeks = 104;
    S.setup = {name:"Fer", goal:"muscle", level:"intermediate", gear:"full", at: Date.now()};
    S.splitId = DEFAULT_SPLIT; applySplit();
    S.ramp = null; S.rampShown = null; S.deload = null; S.flags = [];
    S.prefs = Object.assign({}, S.prefs || {}, {units: "lb", returnFromBreak: true});
    DAYS.forEach(w=>{ S.program[w] = [
      {name:"Barbell Bench Press", sets:3, reps:"5-8", rpes:[7,8,9], weight:200},
      {name:"Back Squat",          sets:4, reps:"5-8", rpes:[7,8,9], weight:300},
      {name:"Pull-Up",             sets:3, reps:"6-10", rpes:[7,8,9]}]; });
    const DAY = 86400e3, now = Date.now();
    const d = t=> new Date(t).toLocaleDateString("en-CA");
    S.sessions = [];
    /* Eight sessions, every three days, ending `gap` days ago. */
    const every = o.every || 3;
    for(let i = 8; i >= 1; i--){
      const at = now - (gap + (i - 1) * every) * DAY;
      const legsOnly = o.legsOnly && i <= 4;     // the four most recent have no bench
      S.sessions.push({id: "s" + i, workoutId: DAYS[i % DAYS.length], date: d(at),
        startedAt: at, finishedAt: at + 3600e3, feel: 4, unit: "lb",
        entries: [
          {name:"Barbell Bench Press", planWeight: 200,
           sets: legsOnly ? [] : [{weight:"200", reps:"6", rpe:"8", done:true},
                                  {weight:"200", reps:"6", rpe:"8", done:true}]},
          {name:"Back Squat", planWeight: 300,
           sets: [{weight:"300", reps:"5", rpe:"8", done:true},
                  {weight:"300", reps:"5", rpe:"8", done:true}]},
          {name:"Pull-Up",
           sets: [{weight:"", reps:"10", rpe:"8", done:true}]}
        ]});
    }
    save();
    return true;
  };
});
const seed = (gap, opts)=> ev(([g, o])=> window.__seed(g, o), [gap, opts || null]);

/* ---------- 1. the tier boundaries ---------- */
console.log("\n1. tiers");
for(const [gap, want] of [[6,0],[7,1],[13,1],[14,2],[27,2],[28,3],[364,3],[365,4]]){
  const got = await ev(g=>{ window.__seed(g); return {tier: rmpTier(rmpGlobalGap()), gap: rmpGlobalGap()}; }, gap);
  ck(`a ${gap}-day gap is tier ${want}`, got.tier === want && got.gap === gap, got);
}
/* CONTROL: a reading that always answered 0 would pass half of the above. */
ck("CONTROL: the tiers are not all the same answer",
  (await ev(()=> [6,14,365].map(g=>{ window.__seed(g); return rmpTier(rmpGlobalGap()); }))).join() === "0,2,4");

/* ---------- 2. nothing happens on its own ---------- */
console.log("\n2. nothing changes unless you opt in");
const quiet = await ev(()=>{
  window.__seed(20);
  const before = JSON.stringify(S.program);
  const prompt = !!rmpShouldPrompt();
  const targets = resolvedProgram(DAYS[0]).map(x=> x.chosen.weight);
  return {prompt, same: JSON.stringify(S.program) === before, targets, ramp: !!S.ramp};
});
ck("a 20-day gap offers the sheet", quiet.prompt);
ck("but no plan exists until it is accepted", !quiet.ramp);
ck("and the prefilled targets are untouched", String(quiet.targets) === "200,300,", quiet.targets);
ck("and the programme is untouched", quiet.same);
const newUser = await ev(()=>{ window.__seed(20); S.sessions = []; save(); return !!rmpShouldPrompt(); });
ck("CONTROL: a user with no history is never prompted", newUser === false);
const off = await ev(()=>{ window.__seed(20); S.prefs.returnFromBreak = false; save(); return !!rmpShouldPrompt(); });
ck("CONTROL: and nor is anyone with the setting off", off === false);
const once = await ev(()=>{
  window.__seed(20);
  const d = rmpShouldPrompt(); S.rampShown = d.key; save();
  return !!rmpShouldPrompt();
});
ck("once per break: the same break is not offered twice", once === false);

/* ---------- 3. the targets a tier produces ---------- */
console.log("\n3. targets");
const t2 = await ev(()=>{
  window.__seed(20);
  rmpStart(rmpBuild(rmpDetect(), "break", []));
  const list = resolvedProgram(DAYS[0]);
  const bench = list.find(x=> x.chosen.name === "Barbell Bench Press").chosen;
  const squat = list.find(x=> x.chosen.name === "Back Squat").chosen;
  const pull  = list.find(x=> x.chosen.name === "Pull-Up").chosen;
  return {tier: S.ramp.tier, bench: bench.weight, benchSets: bench.sets,
    squat: squat.weight, squatSets: squat.sets, pullReps: pull.reps,
    program: S.program[DAYS[0]][0].weight, logged: S.sessions[0].entries[0].sets[0].weight};
});
ck("tier 2: the bench target is 80% of baseline, rounded to the plates", t2.bench === 160, t2);
ck("tier 2: and the squat too", t2.squat === 240, t2);
ck("tier 2: one set fewer, never below two", t2.benchSets === 2 && t2.squatSets === 3, t2);
ck("tier 2: a bodyweight movement loses reps, not load", t2.pullReps === "8", t2);
ck("the programme itself is still 200", t2.program === 200, t2);
ck("CONTROL: and the log still says 200 too", t2.logged === "200", t2);

const t3 = await ev(()=>{
  window.__seed(70);                                   // ten weeks -> R = 5, start 0.60
  rmpStart(rmpBuild(rmpDetect(), "break", []));
  const p0 = S.ramp;
  const weeks = [];
  for(let w = 1; w <= p0.weeks; w++){
    S.ramp.startedAt = Date.now() - (w - 1) * 7 * 86400e3;
    S.ramp.autoAt = w;                                 // hold autoregulation still here
    weeks.push(resolvedProgram(DAYS[0]).find(x=> x.chosen.name === "Back Squat").chosen.weight);
  }
  return {R: p0.weeks, start: p0.start, weeks};
});
ck("tier 3: ten weeks off is a five-week ramp at 60%", t3.R === 5 && t3.start === 0.6, t3);
ck("tier 3: it opens at 180 and reaches 300 in week 5",
  t3.weeks[0] === 180 && t3.weeks[4] === 300, t3.weeks);
ck("tier 3: and climbs in a straight line between", String(t3.weeks) === "180,210,240,270,300", t3.weeks);
const t3long = await ev(()=>{ window.__seed(7 * 30); return rmpBuild(rmpDetect(), "break", []); });
ck("a 30-week break opens at a third, over twelve weeks", t3long.start === 0.33 && t3long.weeks === 12, t3long);
const t4 = await ev(()=>{ window.__seed(400); return rmpBuild(rmpDetect(), "break", []); });
ck("tier 4 is a fresh start, not a ramp to your old numbers", t4.tier === 4 && t4.linear === true, t4);

/* ---------- 4. the per-muscle rule ---------- */
console.log("\n4. per muscle");
const perM = await ev(()=>{
  /* Everything trained three days ago EXCEPT the bench, which is 12 days cold. */
  window.__seed(3, {legsOnly: true});
  const d = rmpDetect();
  return {tier: d ? d.tier : null, trigger: d ? d.trigger : null,
    groups: d ? d.groups.map(x=> x.g + ":" + x.days) : []};
});
ck("a muscle left behind is flagged though the overall gap is 3 days",
  perM.tier === 0 && perM.trigger === "muscleGroup" && perM.groups.length > 0, perM);
const weekly = await ev(()=>{
  /* A once-a-week body-part split: seven days is this group's normal interval. */
  window.__seed(7, {every: 7});
  const dates = rmpGroupDates();
  const g = Object.keys(dates)[0];
  return {typical: rmpTypical(dates[g]), flagged: rmpMuscleFlags().length};
});
ck("CONTROL: a group at its own normal interval is not flagged", weekly.flagged === 0, weekly);

/* ---------- 5. the baseline ---------- */
console.log("\n5. baseline");
const base = await ev(()=>{
  window.__seed(20);
  return {bench: rmpBaseline("Barbell Bench Press"), none: rmpBaseline("Zercher Squat"),
    pull: rmpBaseline("Pull-Up")};
});
ck("the baseline is the median top set of the last three sessions",
  base.bench && base.bench.weight === 200 && base.bench.reps === 6, base.bench);
ck("a bodyweight movement gets a rep baseline", base.pull && base.pull.reps === 10, base.pull);
ck("CONTROL: an exercise with no history has no baseline and is not adjusted", base.none === null);

/* ---------- 6. sick and injured ---------- */
console.log("\n6. why you were away");
const sick = await ev(()=>{ window.__seed(20); return rmpBuild(rmpDetect(), "sick", []); });
ck("ill moves tier 2 to a two-week tier-3 ramp", sick.tier === 3 && sick.weeks === 2, sick);
const hurt = await ev(()=>{
  window.__seed(20);
  const g = rmpPrimary("Back Squat");
  rmpStart(rmpBuild(rmpDetect(), "injured", [g]));
  const list = resolvedProgram(DAYS[0]);
  return {g, squat: list.find(x=> x.chosen.name === "Back Squat").chosen.weight,
    bench: list.find(x=> x.chosen.name === "Barbell Bench Press").chosen.weight};
});
ck("an excluded muscle keeps its normal target", hurt.squat === 300, hurt);
ck("CONTROL: and everything else is still ramped", hurt.bench === 160, hurt);

/* ---------- 7. autoregulation ---------- */
console.log("\n7. autoregulation");
const auto = await ev(()=>{
  const out = {};
  ["easy", "solid", "max"].forEach(kind=>{
    window.__seed(70);
    rmpStart(rmpBuild(rmpDetect(), "break", []));
    const rpe = kind === "easy" ? "6" : kind === "max" ? "9.5" : "8";
    /* One week of the ramp, logged at that effort, then step into week 2. */
    const at = Date.now() - 3 * 86400e3;
    S.sessions.push({id: "r1", workoutId: DAYS[0], date: new Date(at).toLocaleDateString("en-CA"),
      startedAt: at, finishedAt: at + 3600e3, unit: "lb", entries: [
        {name:"Back Squat", sets:[{weight:"180", reps:"5", rpe, done:true},
                                  {weight:"180", reps:"5", rpe, done:true}]}]});
    S.ramp.startedAt = Date.now() - 7 * 86400e3;
    out[kind] = resolvedProgram(DAYS[0]).find(x=> x.chosen.name === "Back Squat").chosen.weight;
  });
  return out;
});
ck("easy sets earn a bigger step than planned", auto.easy > auto.solid, auto);
ck("max effort holds the load", auto.max < auto.solid, auto);
ck("CONTROL: and a solid week takes the planned step", auto.solid === 210, auto);
const cap = await ev(()=>{
  window.__seed(70);
  rmpStart(rmpBuild(rmpDetect(), "break", []));
  S.ramp.progress[nrm("Back Squat")] = {bank: 20};     // far past the end of the ramp
  S.ramp.startedAt = Date.now() - 7 * 86400e3;
  return resolvedProgram(DAYS[0]).find(x=> x.chosen.name === "Back Squat").chosen.weight;
});
ck("and it never goes above baseline", cap === 300, cap);

/* ---------- 8. finishing ---------- */
console.log("\n8. finishing");
const fin = await ev(()=>{
  window.__seed(70);
  rmpStart(rmpBuild(rmpDetect(), "break", []));
  const sess = {id:"f1", workoutId: DAYS[0], date: todayStr(), startedAt: Date.now(),
    finishedAt: Date.now(), entries:[{name:"Back Squat", sets:[{weight:"300", reps:"5", done:true}]}]};
  rmpNoteSession(sess);
  return {finished: !!(S.ramp && S.ramp.progress[nrm("Back Squat")].finished),
    stamped: !!sess.rampBack, notEvidence: sessionNotEvidence(sess)};
});
ck("an exercise back at baseline is finished", fin.finished, fin);
ck("the session is stamped Ramp-Back", fin.stamped, fin);
ck("and it is not read as evidence that your lifts fell", fin.notEvidence === "a ramp-back session", fin);
const expiry = await ev(()=>{
  window.__seed(70);
  rmpStart(rmpBuild(rmpDetect(), "break", []));
  S.ramp.startedAt = Date.now() - 9 * 7 * 86400e3;     // long past week 5
  rmpTick();
  return {ramp: S.ramp, deload: typeof deloadActive === "function"};
});
ck("a plan that has run out of weeks ends itself", expiry.ramp === null, expiry);
const stack = await ev(()=>{
  window.__seed(20);
  S.deload = {startedAt: Date.now()};
  const before = deloadActive();
  rmpStart(rmpBuild(rmpDetect(), "break", []));
  return {before, during: deloadActive()};
});
ck("CONTROL: a deload is active on its own", stack.before === true);
ck("and is held off while a ramp is running", stack.during === false);
const again = await ev(()=>{
  window.__seed(20);
  rmpStart(rmpBuild(rmpDetect(), "break", []));
  const kept = JSON.parse(JSON.stringify(S.ramp.baselines));
  /* Another three weeks go by with nothing logged. */
  const d = rmpBreakDuringRamp();
  return {ended: !S.ramp, offered: !!d, keptBench: kept[nrm("Barbell Bench Press")].weight,
    back: d && d.keepBaselines ? d.keepBaselines[nrm("Barbell Bench Press")].weight : null};
});
ck("a new break inside a ramp ends the plan and offers a fresh one", again.ended && again.offered, again);
ck("and the pre-break baselines are what it goes back to", again.back === 200, again);

/* ---------- 9. the screens ---------- */
console.log("\n9. the screens");
const ui = await ev(()=>{
  window.__seed(20);
  openRampBack(rmpDetect());
  const sheet = document.getElementById("modal").textContent;
  const reasons = document.querySelectorAll("[data-rmpreason]").length;
  document.querySelector('[data-rmpreason="break"]').click();
  const preview = document.getElementById("modal").textContent;
  const go = !!document.getElementById("rmpGo");
  document.getElementById("rmpGo").click();
  /* Today is the hero and nothing else (owner), so the banner's home on a training day
     is the Body tab's notice stack and the session itself. */
  TAB = "body"; render();
  const band = document.querySelector(".rmp-band");
  return {sheet, reasons, preview, go, active: rmpActive(),
    band: band ? band.textContent.replace(/\s+/g, " ").trim() : null,
    deload: /deload/i.test(sheet + preview + (band ? band.textContent : ""))};
});
ck("the sheet asks what kept you away", ui.reasons === 4 && /kept you away/i.test(ui.sheet), ui.reasons);
ck("the preview says what will change", /lighter/i.test(ui.preview) && ui.go, ui.preview.slice(0, 120));
ck("accepting starts the plan and draws the banner", ui.active && /Ramp-Back/.test(ui.band || ""), ui.band);
ck("the word \"deload\" appears nowhere in any of it", ui.deload === false);
const card = await ev(()=>{
  startWorkout(DAYS[0]);
  const pf = document.getElementById("preflight"); if(pf) pf.remove(); PF = null;
  document.body.classList.remove("pfl-open"); hideModal();
  TAB = "workout"; render();
  const line = document.querySelector(".rmp-line");
  return {line: line ? line.textContent.replace(/\s+/g, " ").trim() : null,
    entry: S.active.entries.find(e=> e.name === "Back Squat").rampBack || null};
});
ck("the exercise card says the target and the usual number",
  /Target .*usual/.test(card.line || ""), card.line);
ck("CONTROL: and the row carries the ramp it was built under", !!card.entry, card.entry);
const normal = await ev(()=>{
  rmpEnd("endedEarly"); TAB = "today"; render();
  return {band: !!document.querySelector(".rmp-band"),
    squat: resolvedProgram(DAYS[0]).find(x=> x.chosen.name === "Back Squat").chosen.weight};
});
ck("ending it puts the usual targets straight back", normal.band === false && normal.squat === 300, normal);

/* ---------- 9b. it arrives by itself ---------- */
console.log("\n9b. arriving on its own");
await ev(()=>{ window.__seed(20); S.active = null; S.rampShown = null; TAB = "today"; render(); });
await p.waitForTimeout(1200);
const self = await ev(()=> ({open: document.getElementById("modalBg").classList.contains("show"),
  text: document.getElementById("modal").textContent}));
ck("the offer comes up on its own after a break", self.open && /kept you away/i.test(self.text), self.text.slice(0, 80));
await ev(()=> hideModal());
const notAgain = await ev(async ()=>{
  S.rampShown = rmpDetect().key; save(); render();
  return new Promise(r=> setTimeout(()=> r(document.getElementById("modalBg").classList.contains("show")), 900));
});
ck("CONTROL: and not a second time for the same break", notAgain === false);

/* ---------- 10. the history badge ---------- */
console.log("\n10. history");
const hist = await ev(()=>{
  window.__seed(20);
  S.active = null;
  S.sessions[S.sessions.length - 1].rampBack = {week: 1, of: 3, tier: 3};
  save(); TAB = "history"; HIST_SHOW = 20; render();
  const badges = document.querySelectorAll(".rmp-badge");
  return {n: badges.length, t: badges[0] ? badges[0].textContent : null,
    rows: document.querySelectorAll(".card.sess").length};
});
ck("a ramp session wears a badge in History", hist.n === 1 && hist.t === "Ramp-Back", hist);
ck("CONTROL: and the other sessions do not", hist.rows > 1 && hist.n < hist.rows, hist);

ck("no page errors anywhere in the run", errs.length === 0, errs);
await b.close();
console.log(bad ? "BROKEN: " + bad : "all good");
process.exit(bad ? 1 : 0);
