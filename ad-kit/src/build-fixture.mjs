/* THE SAMPLE LIFTER, BUILT BY THE APP ITSELF.

   Loads the real index.html headlessly and, inside it:
     1. answers the plan builder's questions and adopts the plan buildPlan() writes,
        exactly as the "Build me a plan" flow does (adoptBuiltPlan);
     2. logs 26 weeks of that plan as a seeded, believable lifter would: double
        progression, mostly good weeks, some hard ones, two lighter weeks, a sick week
        and the odd missed day;
     3. finishes every session the way the app does: sweepSessionPRs() and scoreWorkout().

   Only the raw inputs a person would type (weights, reps, RPE, rest, times, sleep,
   bodyweight) come from this file, and they come from a seeded generator, so the same
   fixture is produced every time. Every grade, landmark, fatigue figure and record on
   screen is then computed by the app's own code from those inputs.

   Writes ad-kit/fixture/lifter.json.  Run: node ad-kit/src/build-fixture.mjs */
import { chromium, APP_URL, REPO } from '../../tests/specs/_e26.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

export const FIXTURE_NOW = Date.UTC(2026, 10, 30, 17, 30);   // Mon 30 Nov 2026, 17:30 UTC
export const ANSWERS = {goal: "muscle", eat: "bulk", days: 6, minutes: 75, gear: "full",
  trainingWeeks: 0, priority: ["chest", "lats"], sex: "m", bodyweight: 168};

export async function buildFixture(){
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.addInitScript(()=>{
    localStorage.clear();
    localStorage.setItem('e26.account', JSON.stringify({id:'E26-SAMP-LE26', key:'s'.repeat(32), name:'Sam', createdAt:1, cloud:false, ns:''}));
    localStorage.setItem('e26.ns0', 'E26-SAMP-LE26');
  });
  await p.goto(APP_URL);
  await p.waitForFunction(()=> typeof buildPlan === 'function' && typeof scoreWorkout === 'function'
    && typeof S !== 'undefined' && !!S, null, {timeout: 30000});
  const out = await p.evaluate(({ANSWERS, NOW})=>{
    /* mulberry32: a tiny seeded generator, so the fixture is the same every run */
    let seed = 0x26E26;
    const rnd = ()=>{ seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const pick = (lo, hi)=> lo + rnd() * (hi - lo);
    const DAY = 864e5;

    // a clean profile, then the builder's own plan
    Object.keys(S).forEach(k=> delete S[k]);
    Object.assign(S, load());
    migrate();
    S.setup = {name: "Sam", goal: "muscle", gear: "full", level: "beginner", at: NOW - 182 * DAY};
    S.tourDone = true; S.seenNews = NEWS_FOR;
    const built = buildPlan(ANSWERS);
    adoptBuiltPlan(built);
    try{ applySplit(); }catch(e){}

    const order = S.customSplit.days.map(d=> d.id);   // pushA pullA legsA pushB pullB legsB
    const start = Date.UTC(2026, 5, 1);               // Mon 1 Jun 2026
    const weeks = 26;
    /* What kind of week each one is. Most are good; hard weeks run hotter with a rep or
       two lost; 9 and 18 are lighter (a deload); 14 is a sick week with two sessions. */
    const kind = w => ({7: "hard", 12: "hard", 19: "hard", 23: "hard", 9: "light", 18: "light", 14: "sick"}[w] || "good");

    const state = {};                               // per exercise: weight, reps reached
    /* A beginner's first months: the big lower-body lifts move in 10 lb steps, other
       barbell and machine work in 5, small dumbbell and cable work in 2.5. */
    const inc = (name, w)=> /squat|deadlift|hip thrust|leg press/i.test(name) && !/split|bulgarian|dumbbell/i.test(name) ? 10
      : /dumbbell|curl|raise|fly|extension|kickback|shrug/i.test(name) ? (w < 30 ? 2.5 : 5) : 5;
    const parseRange = s => { const m = String(s || "").match(/(\d+)\s*-\s*(\d+)/); return m ? [+m[1], +m[2]] : [8, 12]; };
    const parseRpe = s => { const m = String(s || "").match(/(\d+(?:\.\d+)?)(?:\s*-\s*(\d+(?:\.\d+)?))?/); return m ? +(m[2] || m[1]) : 8; };

    let n = 0;
    for(let w = 0; w < weeks; w++){
      const k = kind(w);
      for(let d = 0; d < 6; d++){
        const day = start + (w * 7 + d) * DAY;
        if(day > NOW - DAY) break;
        if(k === "sick" && d > 1) continue;                    // two sessions, then ill
        if(k !== "sick" && rnd() < 0.06) continue;             // the odd missed day
        const wid = order[d];
        const plan = (S.program[wid] || []).filter(Boolean);
        const t0 = day + (17 * 60 + Math.round(pick(-40, 50))) * 60e3;   // evening, UTC
        let t = t0 + 6 * 60e3;
        const entries = plan.map((ex, i)=>{
          const [lo, hi] = parseRange(ex.reps);
          const rpeTop = parseRpe(ex.rpe);
          const st = state[ex.name] || (state[ex.name] = {w: Number(ex.weight) || 0, r: lo});
          const light = k === "light";
          const hot = k === "hard" ? 1 : 0;
          const nSets = light ? Math.max(2, (ex.sets || 3) - 1) : (ex.sets || 3);
          const load = light ? Math.round(st.w * 0.85 / 2.5) * 2.5 : st.w;
          const sets = [];
          for(let s = 0; s < nSets; s++){
            const fatigue = Math.floor(s * pick(0.6, 1.2));
            let reps = Math.round(st.r - fatigue - hot * pick(0.5, 2) + pick(-0.4, 0.6) + (light ? 2 : 0));
            reps = Math.max(lo - 2, Math.min(hi + 1, reps));
            let rpe = Math.min(10, Math.round((rpeTop - (nSets - 1 - s) * 0.5 + hot * pick(0.5, 1.5) - (light ? 2 : 0) + pick(-0.5, 0.5)) * 2) / 2);
            const [r0, r1] = Array.isArray(ex.rest) ? ex.rest : [120, 180];
            const rest = Math.round(pick(r0 * 0.9, r1 * (hot ? 1.25 : 1.05)));
            t += 45e3 + (s ? rest * 1e3 : 0);
            sets.push({weight: load ? String(load) : "", reps: String(reps), rpe: String(rpe), done: true,
                       at: t, rest: s ? rest : undefined});
          }
          // double progression: top of the range on the first set, at or under target effort
          if(!light && k !== "sick"){
            const first = sets[0];
            // barbell and machine work goes up a rep early; dumbbell and isolation work
            // needs the whole range, because their jumps are a bigger share of the load
            const small = /dumbbell|curl|raise|fly|extension|kickback|shrug/i.test(ex.name);
            if(+first.reps >= (small ? hi : hi - 1) && +first.rpe <= rpeTop && st.w){ st.w += inc(ex.name, st.w); st.r = lo + (small ? 0 : 1); }
            else if(k === "good") st.r = Math.min(hi, st.r + (rnd() < 0.7 ? 1 : 0));
          }
          t += pick(60, 150) * 1e3;
          return {name: ex.name, reps: ex.reps, rpe: ex.rpe, rpes: ex.rpes, rest: ex.rest,
                  planWeight: ex.weight, planKey: ex.name.toLowerCase() + "#" + i, warm: "full", sets};
        });
        const sess = {id: "adk" + (n++).toString(36).padStart(4, "0"), workoutId: wid,
          date: new Date(day).toISOString().slice(0, 10), startedAt: t0, finishedAt: t + 3 * 60e3,
          entries, note: "", feel: k === "hard" ? 3 : k === "light" ? 4 : (rnd() < 0.7 ? 4 : 5)};
        S.sessions.push(sess);
        try{ sweepSessionPRs(sess); }catch(e){}
        try{ sess.quality = scoreWorkout(sess); }catch(e){ sess.qualityErr = String(e); }
      }
      // a weekly weigh-in and a few check-ins: a slow bulk, ordinary sleep
      const wd = new Date(start + (w * 7 + 1) * DAY).toISOString().slice(0, 10);
      if(start + (w * 7 + 1) * DAY < NOW){
        S.bodyLog = S.bodyLog || {};
        S.bodyLog[wd] = {t: "07:" + String(10 + (w % 4) * 5), w: Math.round(168 + w * 0.42 + pick(-0.8, 0.8))};
        S.checkins = S.checkins || {};
        for(let c = 0; c < 7; c += 2){
          const cd = new Date(start + (w * 7 + c) * DAY).toISOString().slice(0, 10);
          if(start + (w * 7 + c) * DAY >= NOW) break;
          S.checkins[cd] = {sleep: String(Math.round(pick(k === "hard" ? 5.6 : 6.6, k === "hard" ? 7 : 8.4) * 10) / 10),
                            energy: Math.round(pick(k === "hard" ? 4 : 6, k === "hard" ? 7 : 9))};
        }
      }
    }
    migrate();
    try{ applySplit(); }catch(e){}
    S.savedAt = NOW;
    return {state: JSON.parse(JSON.stringify(S)), sessions: S.sessions.length,
            graded: S.sessions.filter(s=> s.quality && s.quality.grade).length,
            last: S.sessions.slice(-3).map(s=> s.date + " " + s.workoutId + " " + (s.quality ? s.quality.grade + " " + Math.round(s.quality.pct * 100) + "%" : "-")),
            errs: S.sessions.filter(s=> s.qualityErr).length};
  }, {ANSWERS, NOW: FIXTURE_NOW});
  await b.close();
  const dir = path.join(REPO, 'ad-kit', 'fixture');
  mkdirSync(dir, {recursive: true});
  writeFileSync(path.join(dir, 'lifter.json'), JSON.stringify({
    about: "Sample lifter for the Element 26 ad kit. Raw inputs from ad-kit/src/build-fixture.mjs (seeded); "
      + "plan from the app's buildPlan(); grades from scoreWorkout(). Not a real person.",
    now: FIXTURE_NOW, answers: ANSWERS, state: out.state}, null, 0));
  return out;
}

if(import.meta.url === 'file://' + process.argv[1]){
  const r = await buildFixture();
  console.log(r.sessions, "sessions,", r.graded, "graded,", r.errs, "grading errors; last:", r.last.join(" | "));
}
