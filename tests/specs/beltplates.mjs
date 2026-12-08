import { chromium, APP_URL } from './_e26.mjs';
/* OWNER DECISION 23: A BELT IS PLATES. Lane WB, from the owner's screenshots of
   2026-12-08 (docs/bugs/2026-12-08/1 and 3).

   Weighted Chest Dips read "bw+16.4 lb, you 138.4 + 16.4 lb on the belt": the plan
   stored 154.8, written at 139.8 with 15 on the belt, and the weigh-in moved. The belt
   is what is prescribed and the total follows the body weight. And "the load is wrong
   here" quoted a 1 at RPE 10 that came straight after two sets of 6 in the range, then
   told the lifter to "drop" 1.4 lb that was only the scale moving. */
const b = await chromium.launch();
const p = await b.newPage({viewport:{width:393,height:852}});
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
await p.addInitScript(()=>{ localStorage.clear();
  localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Fer',createdAt:1,cloud:false,ns:''}));
  localStorage.setItem('e26.ns0','E26-X'); });
await p.goto(APP_URL,{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=> typeof S!=='undefined' && !!S, null, {timeout:20000});
let bad=0;
const ck=(what,ok,got)=>{ console.log((ok?"  ok   ":"  BROKEN ")+what+(got===undefined?"":"  ["+got+"]")); if(!ok) bad++; };
/* The owner's state: weighed 139.8 five days ago, 138.4 today; Dec 3 was bw+15 for
   6, 6 and a 1 at RPE 10; the plan says 154.8. */
const seed = (opts)=> p.evaluate(o=>{
  const sp=document.getElementById('splash'); if(sp) sp.remove();
  try{OB=null}catch(e){} hideModal(); document.body.classList.remove('ai-open','onboarding');
  S.setup={name:"Fer",goal:"muscle",level:"intermediate",gear:"full",at:Date.now()};
  S.tourDone=true; S.geo='off'; S.sleepAsked=todayStr(); S.seenNews=NEWS_FOR;
  S.prefs=Object.assign({}, S.prefs, {sleepPrompt:false}, o.prefs || {});
  const d0 = new Date(Date.now()-5*864e5).toISOString().slice(0,10);
  S.bodyLog = {[d0]:{w:139.8}, [todayStr()]:{w:138.4}};
  S.bwEx = {};
  S.splitId=DEFAULT_SPLIT; applySplit();
  const wid=ROTATION[0];
  const t0 = Date.now()-5*864e5;
  S.sessions = [{id:"s1", workoutId:wid, date:d0, startedAt:t0, finishedAt:t0+3600e3,
    entries:[{name:"Weighted Chest Dips", bwOn:139.8, planWeight:154.8, reps:"4-8", sets:[
      {weight:"154.8",reps:"6",rpe:"8.5",done:true},{weight:"154.8",reps:"6",rpe:"9",done:true},
      {weight:"154.8",reps:"1",rpe:"10",done:true}]}]}];
  S.program[wid]=[Object.assign({name:"Weighted Chest Dips", sets:3, reps:"4-8", rpe:"8-9", weight:154.8}, o.plan || {})];
  save(); S.active=null; startWorkout(wid); PF=null; TAB="workout"; save();
  const el=document.getElementById('preflight'); if(el) el.remove();
  render();
  const card = document.querySelector('.card.ex');
  return {wid,
    ph: [...document.querySelectorAll('.set input[data-f="weight"]')].map(i=>i.placeholder),
    line: ((document.querySelector('.plate-line')||{}).innerText || "").replace(/\s+/g," "),
    hint: ((document.querySelector('.ex-hint summary')||{}).innerText || "").replace(/\s+/g," "),
    warm: card ? ((card.innerText.match(/Warm-up[\s\S]*?Not counted\./)||[""])[0]).replace(/\s+/g," ") : ""};
}, opts || {});

console.log("1 - THE BELT IS THE ONE IT WAS WRITTEN WITH, NOT TODAY'S DIFFERENCE");
{
  const r = await seed();
  console.log("   ", JSON.stringify(r));
  ck("the boxes offer 15, not 16.4", r.ph.length === 3 && r.ph.every(x=> x === "15"), r.ph.join(","));
  ck("the load line leads with bw+15", /^bw\+15 lb/.test(r.line), r.line);
  ck("and says the total at today's weight", /153\.4 lb in the box/.test(r.line) && /you 138\.4 \+ 15 lb on the belt/.test(r.line), r.line);
  ck("no off-grid belt anywhere on the line", !/16\.4/.test(r.line), r.line);
  ck("the hint speaks belt on both sides", /^bw\+15 lb · last time bw\+15 × 6, 6, 1/.test(r.hint), r.hint);
  const rungs = (r.warm.match(/(\d+(?:\.\d+)?) lb on the belt/g) || []).map(x=> parseFloat(x));
  ck("every warm-up rung is a plate count", rungs.length > 0 && rungs.every(x=> Math.abs(x / 2.5 - Math.round(x / 2.5)) < 1e-6), rungs.join(","));
  ck("and no rung is the working belt or above", rungs.every(x=> x < 15), rungs.join(","));
}

console.log("2 - A PLAN THAT CARRIES ITS BELT IS READ AS THAT BELT");
{
  const r = await seed({plan: {weight: 159.8, beltAdd: 20, beltOf: 159.8}});
  ck("beltAdd 20 is bw+20 at today's weight", r.ph[0] === "20" && /138\.4 \+ 20 lb on the belt/.test(r.line), r.ph[0] + " | " + r.line);
  const r2 = await seed({plan: {weight: 165, beltAdd: 20, beltOf: 159.8}});
  ck("a beltAdd whose total was edited since is not trusted", r2.ph[0] !== "20", r2.ph[0]);
}

console.log("3 - THE SMALLEST PLATE YOU OWN IS THE STEP");
{
  const r = await p.evaluate(()=>{
    S.prefs = Object.assign({}, S.prefs, {plates:[5,10,25,45]});
    return {s: beltStep(), a: snapBelt(16.4, "near"), d: snapBelt(16.4, "down"), u: snapBelt(16.4, "up")};
  });
  ck("5 lb plates: 16.4 is 15 near, 15 down, 20 up", r.s === 5 && r.a === 15 && r.d === 15 && r.u === 20, JSON.stringify(r));
  const k = await p.evaluate(()=>{ S.prefs = Object.assign({}, S.prefs, {plates:null}); return beltStep(); });
  ck("and 2.5 lb when nobody has said", k === 2.5, String(k));
}

console.log("4 - SIX, SIX, THEN A ONE AT RPE 10 IS A STOPPED SET, NOT AN UNREACHABLE LOAD");
{
  await seed();
  const r = await p.evaluate(()=>{
    const wid = ROTATION[0];
    const target = S.program[wid][0];
    const today = {name:"Weighted Chest Dips", bwOn:138.4, reps:"4-8",
      sets:[{weight:"153.4",reps:"6",rpe:"9",done:true},{weight:"153.4",reps:"5",rpe:"9",done:true}]};
    return impossibleLoadCheck(target, today, {workoutId: wid, date: todayStr()});
  });
  ck("no 'load is wrong' flag off the Dec 3 single", r === null, JSON.stringify(r));
}

console.log("5 - WHEN THE LOAD REALLY IS WRONG, THE CARD SPEAKS BELT AND APPLY WRITES IT");
{
  const r = await p.evaluate(()=>{
    S.prefs = Object.assign({}, S.prefs, {plates:null});
    const wid = ROTATION[0];
    S.program[wid][0] = {name:"Weighted Chest Dips", sets:3, reps:"6-8", rpe:"8-9", weight:164.8};
    S.sessions[0].entries[0].sets.forEach(st=> st.weight = "164.8");   // bw+25 on Dec 3
    const sess = {id:"s2", workoutId:wid, date:todayStr(), startedAt:Date.now()-3600e3, finishedAt:Date.now(),
      entries:[{name:"Weighted Chest Dips", bwOn:138.4, planWeight:164.8, reps:"6-8",
        sets:[{weight:"163.4",reps:"5",rpe:"10",done:true},{weight:"163.4",reps:"5",rpe:"10",done:true},
              {weight:"163.4",reps:"4",rpe:"10",done:true}]}]};
    sess.progression = buildProgression(sess);
    S.sessions.push(sess);
    const hard = sess.progression.find(x=> x && x.kind === "toohard");
    const d = document.createElement('div'); d.innerHTML = progressionHTML(sess.progression);
    const inp = d.querySelector('[data-progtoin]'), btn = d.querySelector('[data-progapply]');
    const bt = hard ? toohardBelt(hard) : null;
    const ok = bt ? applyProgression("Weighted Chest Dips", parseFloat(btn.dataset.progto), null, null, {wid, force:true}) : false;
    const e = S.program[wid][0];
    return {kind: hard && hard.kind, text: d.innerText.replace(/\s+/g," "), box: inp && inp.value,
            belt: inp && inp.dataset.progbelt, to: btn && btn.dataset.progto, bt, ok,
            plan: {weight: e.weight, beltAdd: e.beltAdd, beltOf: e.beltOf},
            applied: progressionApplied(hard)};
  });
  console.log("   ", JSON.stringify(r));
  ck("the flag fires on three failed sets", r.kind === "toohard", r.kind);
  ck("it quotes the belt, not a total", /bw\+25 lb for 6-8 reps/.test(r.text) && /set 3 was bw\+25 lb for 4 reps/.test(r.text), r.text);
  ck("it says what to put on the belt, down", /Take the belt down from 25 to \d+(\.\d+)? lb/.test(r.text) && !/Drop to about/.test(r.text), r.text);
  ck("the box holds the belt, on a plate", r.box != null && Math.abs(parseFloat(r.box) / 2.5 - Math.round(parseFloat(r.box) / 2.5)) < 1e-6 && parseFloat(r.box) < 25, r.box);
  ck("Apply writes today's weight plus that belt", Math.abs(parseFloat(r.to) - (138.4 + parseFloat(r.box))) < 0.01, r.to);
  ck("and the plan remembers the plates", r.ok && r.plan.beltAdd === parseFloat(r.box) && r.plan.beltOf === r.plan.weight, JSON.stringify(r.plan));
  ck("which reads as applied", r.applied === true, String(r.applied));
}

console.log("6 - NOTHING LOGGED WAS REWRITTEN");
{
  const r = await p.evaluate(()=> S.sessions[0].entries[0].sets.map(s=> s.weight).join(","));
  ck("Dec 3 still says what it said", r === "164.8,164.8,164.8", r);
}

console.log(errs.length ? ("PAGE ERRORS: "+errs.join(" | ")) : "no page errors");
if(errs.length) bad++;
console.log(bad ? ("BROKEN: "+bad) : "all good");
await b.close();
process.exit(bad ? 1 : 0);
