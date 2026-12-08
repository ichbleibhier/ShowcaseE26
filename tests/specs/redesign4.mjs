import { chromium, APP_URL, appFile } from './_e26.mjs';
import { readFileSync } from 'node:fs';
/* REDESIGN, PHASE 4: THE PAGES.

   Plan is called Plan; glass is on Today and History only; Today says where you are in
   the rotation; History switches between Sessions and Records with one control; no
   browser dialog is left anywhere (the last prompts became an in-app sheet); and the
   research feed carries each paper's limitations. */
const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
const SRC = readFileSync(appFile('index.html'), 'utf8');
const WORKER = readFileSync(appFile('proxy/research-worker.js'), 'utf8');
const b = await chromium.launch();
const p = await b.newPage({viewport:{width:390,height:900}});
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
const native=[]; p.on('dialog',d=>{ native.push(d.type() + ": " + d.message()); d.dismiss(); });
await p.addInitScript(()=>{ localStorage.clear();
  localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Fer',createdAt:1,cloud:false,ns:''}));
  localStorage.setItem('e26.ns0','E26-X'); });
await p.goto(APP_URL,{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=> typeof S!=='undefined' && !!S, null, {timeout:20000});
let bad=0;
const ck=(what,ok,got)=>{ console.log((ok?"  ok   ":"  BROKEN ")+what+(got===undefined?"":"  ["+got+"]")); if(!ok) bad++; };
await p.evaluate(fx=>{
  window.boot = tab=>{
    const sp=document.getElementById('splash'); if(sp) sp.remove();
    try{OB=null}catch(e){} try{PF=null}catch(e){} try{hideModal()}catch(e){}
    document.body.classList.remove('ai-open','onboarding','pfl-open');
    Object.keys(S).forEach(k=>{ delete S[k]; });
    Object.keys(fx).forEach(k=>{ S[k] = JSON.parse(JSON.stringify(fx[k])); });
    S.tourDone = true; S.active = null; migrate(); try{ applySplit(); }catch(e){}
    RECORDS_OPEN = false; SET_PAGE = null;
    TAB = tab; render(); try{ glassSync(); }catch(e){}
  };
}, FX);

console.log("\n1. THE TAB IS CALLED PLAN");
const plan = await p.evaluate(()=>{ boot("program");
  const btn = document.querySelector('nav [data-tab="program"]');
  return {lbl: (btn.querySelector('.nav-lbl')||{}).textContent, aria: btn.getAttribute('aria-label'),
          title: (document.querySelector('.dg-top h1')||{}).textContent, key: TAB}; });
ck("the bar says Plan", plan.lbl === "Plan" && plan.aria === "Plan", plan.lbl + " / " + plan.aria);
ck("the screen is titled plan", (plan.title||"").trim() === "plan", plan.title);
ck("CONTROL: the tab key is still program, so saved state is untouched", plan.key === "program");

console.log("\n2. GLASS ON EVERY TAB (owner, 2026-12-06, reversing redesign decision 1)");
const glass = await p.evaluate(()=>{
  const out = {};
  for(const t of ["today", "history", "body", "program", "research", "sync"]){
    boot(t);
    out[t] = {scene: glassSceneFor(), band: !!document.querySelector('.dg-ghero:not(.dg-noart)'),
              bake: !!document.querySelector('#app [data-ed-bake]')};
  }
  return out;
});
ck("Today has its scene", !!glass.today.scene, glass.today.scene);
ck("History has its scene", glass.history.scene === "history", glass.history.scene);
/* LANE RS: Body, Research and Settings show their baked heads in the screen (the layer steps
   aside, scene ""); Plan keeps its shipped layer hero. Was: all four drew a layer scene. */
ck("Body, Plan, Research and Settings have theirs", glass.body.bake && glass.body.scene === "" && /^program/.test(glass.program.scene)
   && glass.research.bake && glass.research.scene === "" && glass.sync.bake && glass.sync.scene === "", JSON.stringify(glass));
ck("and reserve a hero band for it", ["body","program","research","sync"].every(t=> glass[t].band));
const warm = await p.evaluate(()=> window.GLASS_LIVE_SCREENS);
/* Every scene glassSceneFor() can return is warmed, and nothing else: a screen that is
   warmed but never drawn costs a download for nothing. */
ck("startup warms exactly the screens that draw glass", JSON.stringify(warm.slice().sort()) === JSON.stringify(
   /* LANE RS: was also body, research, research-paper, settings and workout, which no longer
      draw the layer. */
   ["history","intro","move","program","rest","today"]), JSON.stringify(warm));

console.log("\n3. TODAY SAYS WHERE YOU ARE, AND SETTINGS IS A COG AT THE RIGHT");
const today = await p.evaluate(()=>{ boot("today");
  const day = document.querySelector('.dg-top .dg-top-day');
  const gear = document.getElementById('todaySettings');
  const C = cycleSlots(); const days = C.slots.filter(s=> s.kind !== "rest");
  return {day: day && day.textContent, n: days.length, at: days.findIndex(s=> s.isCur) + 1,
          last: gear && gear === document.querySelector('.dg-top-r').lastElementChild,
          path: gear ? gear.querySelector('path').getAttribute('d').length : 0}; });
ck("the header says day N of M", today.day === "day " + today.at + " of " + today.n, today.day);
ck("CONTROL: the rotation really has several days", today.n > 1, today.n);
ck("the Settings button is the last thing on the right", today.last === true);
ck("and draws a toothed cog rather than eight rays", today.path > 200, today.path);

console.log("\n4. HISTORY: ONE SWITCH BETWEEN SESSIONS AND RECORDS");
const seg = await p.evaluate(async()=>{ boot("history");
  const s1 = [...document.querySelectorAll('#app .hist-seg button')].map(x=> x.textContent + (x.classList.contains('on') ? "*" : ""));
  document.querySelector('#app .hist-seg [data-histseg="records"]').click();
  await new Promise(r=>setTimeout(r,60));
  const inRec = RECORDS_OPEN;
  const s2 = [...document.querySelectorAll('#app .hist-seg button')].map(x=> x.textContent + (x.classList.contains('on') ? "*" : ""));
  document.getElementById('rbBack').click();
  await new Promise(r=>setTimeout(r,60));
  return {s1, s2, inRec, back: RECORDS_OPEN === false}; });
ck("Sessions view shows the switch with Sessions on", seg.s1.join("|") === "Sessions*|Records", seg.s1.join("|"));
ck("Records opens the record book", seg.inRec === true);
ck("where the same switch shows Records on", seg.s2.join("|") === "Sessions|Records*", seg.s2.join("|"));
ck("and Sessions goes back", seg.back === true);

console.log("\n5. NO BROWSER DIALOG IS LEFT; THE LAST PROMPTS ARE AN IN-APP SHEET");
const code = SRC.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/[^\n]*/g, "$1");
const left = (code.match(/[^\w.]confirm\(|[^\w.]prompt\(|[^\w.]alert\(/g) || []).length;
ck("no confirm(), prompt() or alert() calls in the app", left === 0, left);
const rn = await p.evaluate(async()=>{ boot("program"); DAY_EDIT = ROTATION[0]; render();
  const b0 = document.querySelector('#app [data-renameday]');
  if(!b0) return {none: true};
  const wid = b0.dataset.renameday, before = dayName(wid);
  b0.click(); await new Promise(r=>setTimeout(r,120));
  const inp = document.getElementById('askTextIn');
  const named = inp && inp.getAttribute('aria-label');
  const val = inp && inp.value;
  inp.value = "Heavy Push"; inp.dispatchEvent(new Event('input'));
  document.getElementById('askYes').click(); await new Promise(r=>setTimeout(r,120));
  const after = dayName(wid);
  return {named, val, before, after}; });
ck("renaming a day asks in the app's sheet, with a named field", !!rn.named && rn.val === rn.before, JSON.stringify(rn));
ck("and the typed name is applied", rn.after === "Heavy Push", rn.after);
const cancel = await p.evaluate(async()=>{
  const pr = askText({title:"x", value:"keep"});
  await new Promise(r=>setTimeout(r,60));
  document.getElementById('askNo').click();
  return await pr; });
ck("CONTROL: Cancel answers null and changes nothing", cancel === null, String(cancel));
ck("no native dialog opened at any point", native.length === 0, native.join(" | ") || "none");

console.log("\n6. THE RESEARCH FEED CARRIES EACH PAPER'S LIMITATIONS");
const card = WORKER.slice(WORKER.indexOf("function cardOf(p)"), WORKER.indexOf("function cardOf(p)") + 3000);
ck("cardOf() includes limitations", /limitations:\s*p\.summary/.test(card));
ck("CONTROL: and still includes the findings", /whatTheyFound:\s*p\.summary/.test(card));

ck("no page errors", errs.length === 0, errs.join(" | ") || "none");
await b.close();
console.log(bad ? "\nFAILED: " + bad : "\nAll good");
process.exit(bad ? 1 : 0);
