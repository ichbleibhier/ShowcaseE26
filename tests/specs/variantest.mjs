import { chromium, APP_URL } from './_e26.mjs';
/* "IT SHOULD TRY TO PREDICT THE WEIGHT FOR THE WARM-UPS AND THE WORKING SETS IF YOU'RE
   DOING LIKE A DUMBBELL VERSION OF AN EXERCISE YOU ALREADY DO." Lane WB, owner screenshot
   docs/bugs/2026-12-08/2: Smith Machine Shoulder Press swapped for Dumbbell Shoulder Press
   ("station busy") gave "these are placeholders" and four empty boxes. */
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
const run = (src, to, prefs)=> p.evaluate(a=>{
  const sp=document.getElementById('splash'); if(sp) sp.remove();
  try{OB=null}catch(e){} hideModal(); document.body.classList.remove('ai-open','onboarding');
  S.setup={name:"Fer",goal:"muscle",level:"intermediate",gear:"full",at:Date.now()};
  S.tourDone=true; S.geo='off'; S.sleepAsked=todayStr(); S.seenNews=NEWS_FOR;
  S.prefs=Object.assign({}, S.prefs, {sleepPrompt:false, dbStep: null}, a.prefs || {});
  S.bodyLog = {[todayStr()]:{w:138.4}};
  S.splitId=DEFAULT_SPLIT; applySplit();
  const wid=ROTATION[0];
  const t0 = Date.now()-7*864e5, d0 = new Date(t0).toISOString().slice(0,10);
  S.sessions = a.src ? [{id:"s1", workoutId:wid, date:d0, startedAt:t0, finishedAt:t0+3600e3,
    entries:[{name:a.src, planWeight:90, reps:"6-10", sets:[
      {weight:"90",reps:"9",rpe:"8.5",done:true},{weight:"90",reps:"8",rpe:"9",done:true},{weight:"90",reps:"7",rpe:"9",done:true}]}]}] : [];
  S.program[wid]=[{name:"Smith Machine Shoulder Press", sets:3, reps:"6-10", rpe:"8-9", weight:90}];
  save(); S.active=null; startWorkout(wid); PF=null; TAB="workout";
  applySwap(0, a.to, null, "station busy"); save();
  const el=document.getElementById('preflight'); if(el) el.remove();
  render();
  const card = document.querySelector('.card.ex');
  return {ph: [...document.querySelectorAll('.set input[data-f="weight"]')].map(i=>i.placeholder),
    line: ((document.querySelector('.plate-line')||{}).innerText||"").replace(/\s+/g," "),
    warm: card ? ((card.innerText.match(/Warm-up[\s\S]*?Not counted\./)||[""])[0]).replace(/\s+/g," ") : "",
    plan: JSON.stringify(S.program[wid][0])};
}, {src, to, prefs: prefs || null});

console.log("1 - THE DUMBBELL SWAP OPENS ON A NUMBER FROM THE SMITH PRESS");
{
  const r = await run("Smith Machine Shoulder Press", "Dumbbell Shoulder Press");
  console.log("   ", JSON.stringify(r));
  const w = parseFloat(r.ph[0]);
  ck("every box offers a weight", r.ph.length === 3 && r.ph.every(x=> x === r.ph[0]) && w > 0, r.ph.join(","));
  /* 90 x 9 @ 8.5 is an Epley max of 121.5; 40% a hand, 90% for the unfamiliar implement,
     at the top of 6-10 with two in reserve, rounded down to a 5 lb dumbbell: 30. */
  ck("conservatively: 40% a hand of the bar, less 10%, rounded down to a real dumbbell", w === 30, String(w));
  ck("the card says it is an estimate and from what", /an estimate from your Smith Machine Shoulder Press/.test(r.line), r.line);
  ck("the warm-up has numbers, not placeholders", !/placeholders/.test(r.warm) && /\d+(\.\d+)? lb ×/.test(r.warm), r.warm);
  ck("and says what it is ramping to", /estimate from your Smith Machine Shoulder Press/.test(r.warm), r.warm);
  ck("nothing is written into the plan", /"weight":90/.test(r.plan) && !/Dumbbell/.test(r.plan), r.plan);
}

console.log("2 - THE OTHER DIRECTION, DUMBBELLS TO A BAR");
{
  await run("Dumbbell Shoulder Press", "Dumbbell Shoulder Press");
  const r = await p.evaluate(()=> variantEstimate("Barbell Overhead Press", "6-10"));
  /* 90 a hand x 9 @ 8.5: 121.5 / 0.4 for the pair x 0.9, at 12 to failure, down to 5s. */
  ck("90 lb dumbbells read as about a 195 bar, from the dumbbell press", r && r.w === 195 && r.from === "Dumbbell Shoulder Press", JSON.stringify(r));
}

console.log("3 - NO RELATED LIFT, NO INVENTED NUMBER");
{
  const r = await run(null, "Dumbbell Shoulder Press");
  ck("still the honest placeholders", r.ph.every(x=> x === "lb") && /placeholders/.test(r.warm), r.ph.join(",") + " | " + r.warm.slice(0, 60));
  const m = await run("Machine Shoulder Press", "Dumbbell Shoulder Press");
  ck("a machine stack is never the source", m.ph.every(x=> x === "lb"), m.ph.join(","));
  const o = await run("Smith Machine Bench Press", "Dumbbell Shoulder Press");
  ck("a different movement is never the source", o.ph.every(x=> x === "lb"), o.ph.join(","));
}

console.log("4 - THE ROUNDING USES YOUR DUMBBELLS");
{
  const r = await run("Smith Machine Shoulder Press", "Dumbbell Shoulder Press", {dbStep: 2.5});
  ck("2.5 lb steps: 31.2 rounds down to 30, never up", r.ph[0] === "30", r.ph.join(","));
  const r3 = await run("Smith Machine Shoulder Press", "Dumbbell Shoulder Press", {dbStep: 1});
  ck("1 lb steps give 31", r3.ph[0] === "31", r3.ph.join(","));
  const r2 = await p.evaluate(()=> movementCore("Barbell Overhead Press") === movementCore("Seated Dumbbell Shoulder Press"));
  ck("an overhead press and a seated dumbbell shoulder press are the same movement", r2 === true, String(r2));
}

console.log(errs.length ? ("PAGE ERRORS: "+errs.join(" | ")) : "no page errors");
if(errs.length) bad++;
console.log(bad ? ("BROKEN: "+bad) : "all good");
await b.close();
process.exit(bad ? 1 : 0);
