import { chromium, APP_URL, appFile } from './_e26.mjs';
import { readFileSync } from 'node:fs';
/* REDESIGN, PHASE 3: THE WORKOUT SCREEN.

   No start screen; one labelled menu per exercise that still shows a flag when closed;
   one hint line in place of two paragraphs; named set columns at 48px; a docked rest
   bar with +30s and Skip; and the last native confirm on this path gone. */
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
await p.evaluate(fx=>{
  const sp=document.getElementById('splash'); if(sp) sp.remove();
  try{OB=null}catch(e){} try{hideModal()}catch(e){}
  document.body.classList.remove('ai-open','onboarding','pfl-open');
  Object.keys(S).forEach(k=>{ delete S[k]; });
  Object.keys(fx).forEach(k=>{ S[k] = JSON.parse(JSON.stringify(fx[k])); });
  S.tourDone = true; S.active = null; migrate(); try{ applySplit(); }catch(e){}
}, FX);
const sleep = ms=> p.waitForTimeout(ms);

console.log("\n1. START WORKOUT GOES STRAIGHT TO A QUESTION, AND THE LINE BECOMES A TOAST");
const pf = await p.evaluate(()=>{
  const wid = ROTATION[0];
  startWorkout(wid);
  if(!PF) openPreflight(wid);
  const out = {steps: PF.steps.slice(), step: PF.step, plate: !!document.querySelector('#preflight .pfl-plate'),
               line: PF.line, btn: (document.querySelector('#preflight .pfl-go, #preflight .btn')||{}).textContent || ""};
  PF.step = "ready"; pfFinish();
  return out;
});
await sleep(400);
const toastTxt = await p.evaluate(()=> [...document.querySelectorAll('#toasts .tst')].map(t=>t.textContent).join(" | "));
ck("there is no hero step", pf.steps.indexOf("hero") < 0, pf.steps.join(","));
ck("the flow opens on what today trains", pf.step === "map", pf.step);
ck("no coral disc is drawn", pf.plate === false);
ck("CONTROL: the flow still asks its questions", pf.steps.indexOf("time") > -1 && pf.steps[pf.steps.length-1] === "ready", pf.steps.join(","));
ck("the encouragement line arrives as a toast", !!pf.line && toastTxt.indexOf(pf.line) > -1, toastTxt.slice(0,80));

console.log("\n2. ONE LABELLED MENU PER EXERCISE, AND A FLAG SHOWS WHEN IT IS CLOSED");
const menu = await p.evaluate(()=>{
  TAB='workout'; render();
  const card = document.querySelector('[data-workout-lift]:not(.ss-group)');
  const d = card && card.querySelector('details.ex-more');
  const words = d ? [...d.querySelectorAll('.ex-more-menu > button')].map(x=> x.textContent.trim()) : [];
  const sum = d && d.querySelector('summary').getBoundingClientRect();
  const strip = card ? card.querySelectorAll(':scope .ex-bar > .icon-btns').length : -1;
  const name = S.active.entries[0].name;
  hurtAdd(name, "shoulder", "sore", ""); render();
  const flagged = !!document.querySelector('[data-workout-lift] details.ex-more:not([open]) > .ex-more-b.is-hurt');
  S.hurts = []; save(); render();
  const clean = !!document.querySelector('[data-workout-lift] details.ex-more:not([open]) > .ex-more-b.is-hurt');
  return {has: !!d, words, w: sum ? Math.round(sum.width) : 0, h: sum ? Math.round(sum.height) : 0, strip, flagged, clean};
});
ck("the card has the menu", menu.has);
ck("its button is 44x44", menu.w >= 44 && menu.h >= 44, menu.w + "x" + menu.h);
ck("every action is a word", ["Move earlier","Move later","Skip today"].every(w=> menu.words.some(x=> x.endsWith(w))) && menu.words.some(w=> /note/i.test(w)) && menu.words.some(w=> /hurt/i.test(w)), menu.words.join(", "));
ck("the old glyph strip is gone", menu.strip === 0, menu.strip);
ck("a flagged movement shows it on the closed button", menu.flagged === true);
ck("CONTROL: a clean one does not", menu.clean === false);

console.log("\n3. NAMED COLUMNS, 48PX BOXES, PICKERS THAT DO NOT ZOOM");
const rows = await p.evaluate(()=>{
  const card = document.querySelector('[data-workout-lift]:not(.ss-group)');
  const labels = card ? [...card.querySelectorAll('.set-labels span')].map(x=> x.textContent.trim()) : [];
  const inp = card && card.querySelector('.set input[data-f="weight"]');
  const sel = card && card.querySelector('.set select[data-f="rpe"]');
  const chk = card && card.querySelector('.set .chk');
  return {labels, ih: inp ? Math.round(inp.getBoundingClientRect().height) : 0,
          sf: sel ? parseFloat(getComputedStyle(sel).fontSize) : 0,
          ch: chk ? Math.round(chk.getBoundingClientRect().height) : 0};
});
ck("the columns are named in words", rows.labels[0] === "Set" && /^Weight, (lb|kg)$/.test(rows.labels[1]) && rows.labels[2] === "Reps" && rows.labels[rows.labels.length-1] === "Done", rows.labels.join(" | "));
ck("a weight box is 48px tall", rows.ih >= 48, rows.ih);
ck("the done button is 48px", rows.ch >= 48, rows.ch);
ck("the RPE picker is 16px, so iOS does not zoom", rows.sf >= 16, rows.sf);

console.log("\n4. ONE HINT LINE, REASONING ONE TAP AWAY");
const hint = await p.evaluate(()=>{
  const all = [...document.querySelectorAll('[data-workout-lift] details.ex-hint')];
  const h = all[0];
  if(!h) return {n:0};
  const sum = h.querySelector(':scope > summary').textContent.replace(/\s+/g," ").trim();
  const body = h.querySelector('.ex-hint-body');
  const loose = [...document.querySelectorAll('[data-workout-lift] > .ex-insight .ins-tag')]
    .map(x=> x.textContent.trim()).filter(t=> /plan is behind|beat/i.test(t));
  return {n: all.length, sum, open: h.open, hasWhy: /Why\?/.test(sum), inside: body ? body.querySelectorAll('.ex-insight').length : 0, loose};
});
ck("there is a hint on a card with advice", hint.n > 0, hint.n);
ck("the line carries a load and a Why?", hint.hasWhy && /\d/.test(hint.sum||""), hint.sum);
ck("it starts folded", hint.open === false);
ck("the paragraphs are inside it, not above the sets", hint.inside > 0 && (hint.loose||[]).length === 0, (hint.loose||[]).join(","));

console.log("\n5. THE REST BAR HAS +30S AND SKIP, IN WORDS");
const rest = await p.evaluate(async()=>{
  const en = S.active.entries[0];
  en.sets[0].weight = "100"; en.sets[0].reps = "8";
  document.querySelector('[data-workout-lift] .set .chk[data-f="done"]').click();
  await new Promise(r=>setTimeout(r,300));
  if(!document.querySelector('#restUI.rest-mini')) showRestUI(true);
  const ui = document.getElementById('restUI');
  const plus = ui && ui.querySelector('[data-restadj="30"]');
  const skip = ui && ui.querySelector('.rest-stop-mini');
  const before = restTargetSec();
  plus && plus.click();
  const after = restTargetSec();
  const out = {plus: plus && plus.textContent.trim(), skip: skip && skip.textContent.trim(),
    ph: plus ? Math.round(plus.getBoundingClientRect().height) : 0, before, after,
    wide: ui ? Math.round(ui.getBoundingClientRect().width) : 0};
  skip && skip.click();
  /* A rest this short asks first (confirmShortRest), in the app's sheet. */
  await new Promise(r=>setTimeout(r,80));
  document.getElementById('askYes')?.click();
  await new Promise(r=>setTimeout(r,80));
  out.stopped = !(S.active && S.active.restTimer);
  return out;
});
ck("the bar says +30s and Skip", rest.plus === "+30s" && rest.skip === "Skip", rest.plus + " / " + rest.skip);
ck("both are 44px", rest.ph >= 44, rest.ph);
ck("+30s adds thirty seconds", rest.after - rest.before === 30, rest.before + " -> " + rest.after);
ck("Skip ends the rest", rest.stopped === true);
ck("the bar is docked across the column, not a corner pill", rest.wide >= 340, rest.wide);

console.log("\n6. A LOAD THAT LOOKS WRONG ASKS IN THE APP'S OWN SHEET");
const odd = await p.evaluate(async()=>{
  const name = S.active.entries[0].name;
  const where = findProgramEntryWhere(name, S.active.workoutId);
  const was = where && where.e ? where.e.weight : null;
  const r = applyProgression(name, String((parseFloat(was) || 100) * 6), null, "test", {wid: S.active.workoutId});
  await new Promise(r=>setTimeout(r,60));
  const asked = !!document.getElementById('askYes');
  document.getElementById('askNo')?.click();
  await new Promise(r=>setTimeout(r,60));
  const now = findProgramEntryWhere(name, S.active.workoutId).e.weight;
  return {r, asked, kept: String(now) === String(was), was};
});
ck("it declines straight away and asks", odd.r === false && odd.asked, JSON.stringify(odd));
ck("No leaves the plan as it was", odd.kept);
ck("no native dialog anywhere in this", native.length === 0, native.join(" | ") || "none");

ck("no page errors", errs.length === 0, errs.join(" | ") || "none");
await b.close();
console.log(bad ? "\nFAILED: " + bad : "\nAll good");
process.exit(bad ? 1 : 0);
