import { chromium, APP_URL, appFile } from './_e26.mjs';
import { readFileSync } from 'node:fs';
/* REDESIGN, PHASE 1: THE CRITICAL FIXES FROM THE DESIGN AUDIT.

   Each one is checked on what the browser actually produces (the meta tag it parsed,
   the dialog it drew, the text a closed select shows, the width a hero is painted), and
   each has a control proving the check can tell the difference. */
const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
const b = await chromium.launch();
const p = await b.newPage({viewport:{width:390,height:900}});
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
const native=[]; p.on('dialog',d=>{ native.push(d.message()); d.accept(); });
await p.addInitScript(()=>{ localStorage.clear();
  localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Fer',createdAt:1,cloud:false,ns:''}));
  localStorage.setItem('e26.ns0','E26-X'); });
await p.goto(APP_URL,{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=> typeof S!=='undefined' && !!S, null, {timeout:20000});
let bad=0;
const ck=(what,ok,got)=>{ console.log((ok?"  ok   ":"  BROKEN ")+what+(got===undefined?"":"  ["+got+"]")); if(!ok) bad++; };
const reset = ()=> p.evaluate(fx=>{
  const sp=document.getElementById('splash'); if(sp) sp.remove();
  try{OB=null}catch(e){} try{hideModal()}catch(e){}
  document.body.classList.remove('ai-open','onboarding','pfl-open');
  Object.keys(S).forEach(k=>{ delete S[k]; });
  Object.keys(fx).forEach(k=>{ S[k] = JSON.parse(JSON.stringify(fx[k])); });
  S.tourDone = true; migrate(); try{ applySplit(); }catch(e){}
  RECORDS_OPEN = false; SET_PAGE = null; DAY_EDIT = null;
}, FX);
await reset();

console.log("\n1. PINCH ZOOM IS ALLOWED");
const vp = await p.evaluate(()=> document.querySelector('meta[name="viewport"]').content);
ck("the viewport no longer forbids zooming", !/user-scalable\s*=\s*no/.test(vp) && !/maximum-scale\s*=\s*1\b/.test(vp), vp);
ck("CONTROL: the tag is the real one, with width=device-width", /width=device-width/.test(vp));

console.log("\n2. A DESTRUCTIVE CONFIRM IS RED, AN ORDINARY ONE IS NOT, AND NEITHER IS NATIVE");
const dlg = await p.evaluate(async()=>{
  const read = ()=>{ const y=document.getElementById('askYes');
    return y ? {cls:y.className, color:getComputedStyle(y).color} : null; };
  const pa = askConfirm({title:'Delete?', yes:'Delete', no:'Keep', danger:true});
  await new Promise(r=>setTimeout(r,50)); const d = read();
  document.getElementById('askNo').click(); const da = await pa;
  const pb = askConfirm({title:'Switch?', yes:'Switch', no:'Keep'});
  await new Promise(r=>setTimeout(r,50)); const o = read();
  document.getElementById('askYes').click(); const ob = await pb;
  return {d, o, da, ob};
});
ck("the danger confirm's button carries the destroy style", dlg.d && /btn-destroy/.test(dlg.d.cls), dlg.d && dlg.d.cls);
ck("and paints #FF7A6E", dlg.d && dlg.d.color === "rgb(255, 122, 110)", dlg.d && dlg.d.color);
ck("CONTROL: an ordinary confirm does not", dlg.o && !/btn-destroy/.test(dlg.o.cls) && dlg.o.color !== "rgb(255, 122, 110)", dlg.o && dlg.o.color);
ck("No answers false, Yes answers true", dlg.da === false && dlg.ob === true);
const fin = await p.evaluate(async()=>{
  startWorkout(todaysWorkoutId()); await new Promise(r=>setTimeout(r,300));
  askFinish(); await new Promise(r=>setTimeout(r,80));
  const t = (document.querySelector('#modal, .modal')||{}).textContent || "";
  const shown = !!document.getElementById('askYes');
  document.getElementById('askNo')?.click(); await new Promise(r=>setTimeout(r,80));
  return {shown, t: t.slice(0,80), still: !!S.active};
});
ck("Finish asks in the app's own sheet", fin.shown, fin.t);
ck("Keep going leaves the workout running", fin.still);
ck("no native dialog was opened", native.length === 0, native.join(" | ") || "none");

console.log("\n3. EVERY SET BOX HAS A NAME");
const names = await p.evaluate(()=>{
  const q = s=> [...document.querySelectorAll('#app '+s)];
  const w = q('input[data-f="weight"]'), r = q('input[data-f="reps"]'), e = q('select[data-f="rpe"]');
  return {n:w.length+r.length+e.length,
    unnamed:[...w,...r,...e].filter(x=>!x.getAttribute('aria-label')).length,
    sample: w[0] && w[0].getAttribute('aria-label'), sampleR: r[0] && r[0].getAttribute('aria-label')};
});
ck("there are set boxes on screen", names.n > 3, names.n);
ck("none of them is unnamed", names.unnamed === 0, names.unnamed);
ck("a weight box says which set and which unit", /^Set 1.*weight, (lb|kg)$/.test(names.sample||""), names.sample);
ck("a reps box says reps", /^Set 1.*reps$/.test(names.sampleR||""), names.sampleR);
const auto = await p.evaluate(async()=>{
  const d = document.createElement('div'); d.className='field';
  d.innerHTML = '<label>Body fat</label><input id="zzA"><input id="zzB" placeholder="135"><input id="zzC" aria-label="Mine">';
  document.body.append(d); await new Promise(r=>setTimeout(r,30));
  const g = id=> document.getElementById(id).getAttribute('aria-label');
  const out = {a:g('zzA'), b:g('zzB'), c:g('zzC')}; d.remove(); return out;
});
ck("a field added later is named from its label", auto.a === "Body fat", auto.a);
ck("CONTROL: a name written in the markup is left alone", auto.c === "Mine", auto.c);
await p.evaluate(()=>{ try{ S.active=null; }catch(e){} });

console.log("\n4. A CLOSED RPE PICKER SHOWS ITS NUMBER, NOT HALF A SENTENCE");
const rpe = await p.evaluate(()=>{
  const sel = document.createElement('select'); const cell=document.createElement('span');
  cell.className='rpe-cell'; cell.append(sel); document.body.append(cell);
  sel.innerHTML = rpeOptions("7.5");
  const closed = sel.options[sel.selectedIndex].textContent;
  rpeSelectFull(sel, true); const open = sel.options[sel.selectedIndex].textContent;
  const other = sel.options[3].textContent;
  rpeSelectFull(sel, false); const back = sel.options[sel.selectedIndex].textContent;
  cell.remove(); return {closed, open, other, back};
});
ck("closed, the chosen option reads just 7.5", rpe.closed === "7.5", rpe.closed);
ck("opened, it carries its meaning", /^7\.5 · 2-3 left$/.test(rpe.open), rpe.open);
ck("CONTROL: unchosen options always carry the meaning", /reps left|left/.test(rpe.other), rpe.other);
ck("closing puts the bare number back", rpe.back === "7.5", rpe.back);

console.log("\n5. GLASS IS OFF THE RECORD BOOK AND THE REST-TIMER SETTING");
const gl = await p.evaluate(()=>{
  const ready = GLASS_READY.history; OB = null; ACCT_UI = null; PF = null;
  GLASS_READY.history = true;
  TAB='history'; RECORDS_OPEN=false; const hist = glassSceneFor();
  RECORDS_OPEN=true; const rec = glassSceneFor(); RECORDS_OPEN=false;
  TAB='sync'; SET_PAGE='rest'; const rest = glassSceneFor(); SET_PAGE=null;
  GLASS_READY.history = ready;
  return {hist, rec, rest};
});
ck("CONTROL: the History front page keeps its scene", gl.hist === "history", gl.hist);
ck("the record book has none", gl.rec === "", gl.rec);
ck("the rest-timer setting has none", gl.rest === "", gl.rest);

console.log("\n6. THE BODY METRIC CHIPS ARE NOT CUT OFF");
const chips = await p.evaluate(async()=>{
  TAB='body'; render(); await new Promise(r=>setTimeout(r,200));
  const bs = [...document.querySelectorAll('#app .nb-metric-b')];
  return {n:bs.length, cut: bs.filter(x=> x.scrollWidth > x.clientWidth + 1).map(x=>x.textContent.trim()),
    h: bs[0] ? Math.round(bs[0].getBoundingClientRect().height) : 0};
});
ck("the five chips are drawn", chips.n === 5, chips.n);
ck("none of them is truncated at 390px", chips.cut.length === 0, chips.cut.join(",") || "none");
ck("each is at least 44px tall", chips.h >= 44, chips.h);

console.log("\n7. THE BUILDER'S QUESTION COUNT IS COUNTED");
const cnt = await p.evaluate(()=>{
  const n = BUILD_QUESTIONS.length;
  const words = ["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten"];
  return {n, word: words[n], seven: /Seven questions\. No document/.test(document.documentElement.innerHTML)};
});
const html = readFileSync(appFile('index.html'), 'utf8');
ck("the import screen no longer hard-codes Seven", !/>Seven questions\. No document needed/.test(html));
ck("CONTROL: the builder really has " + cnt.n + " questions", cnt.n >= 7, cnt.word);

console.log("\n8. THE ERROR SCREEN LEADS WITH THE DATA BEING SAFE");
const cr = await p.evaluate(()=>{
  const d = document.createElement('div');
  d.innerHTML = viewTabCrashHTML(new Error("boom at line 1"), "drawing the screen");
  document.body.append(d);
  const det = d.querySelector('details'); const pre = d.querySelector('pre');
  const out = {h: (d.querySelector('h3')||{}).textContent, open: det ? det.open : null,
    inside: !!(det && pre && det.contains(pre)), visible: pre ? pre.checkVisibility() : null,
    has: d.textContent.includes("boom at line 1")};
  d.remove(); return out;
});
ck("the heading says the data is safe", cr.h === "Your data is safe", cr.h);
ck("the stack trace is folded away", cr.inside && cr.open === false && cr.visible === false, JSON.stringify(cr));
ck("CONTROL: it is still there for the developer", cr.has);

console.log("\n9. A HERO IS AS WIDE AS THE APP COLUMN, NOT THE WINDOW");
await p.setViewportSize({width:1440, height:900});
const hw = await p.evaluate(()=>{
  const st = document.getElementById('stage');
  const l = document.createElement('div'); l.className='glass-layer';
  const v = document.createElement('img'); v.className='hero-media'; l.append(v); st.append(l);
  const w = v.getBoundingClientRect().width, app = document.getElementById('app').getBoundingClientRect();
  const left = v.getBoundingClientRect().left; l.remove();
  return {w: Math.round(w), appW: Math.round(app.width), off: Math.round(Math.abs(left - app.left))};
});
ck("at 1440px the hero is 600px, the column's width", hw.w === 600, hw.w);
ck("and it sits over the column", hw.off <= 1, hw.off);
await p.setViewportSize({width:390, height:900});
const hn = await p.evaluate(()=>{
  const st = document.getElementById('stage');
  const l = document.createElement('div'); l.className='glass-layer';
  const v = document.createElement('img'); v.className='hero-media'; l.append(v); st.append(l);
  const w = v.getBoundingClientRect().width; l.remove(); return Math.round(w);
});
ck("CONTROL: on a phone it is still the full width", hn === 390, hn);

ck("no page errors", errs.length === 0, errs.join(" | ") || "none");
await b.close();
console.log(bad ? "\nFAILED: " + bad : "\nAll good");
process.exit(bad ? 1 : 0);
