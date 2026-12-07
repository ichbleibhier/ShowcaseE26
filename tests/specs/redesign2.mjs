import { chromium, APP_URL, appFile } from './_e26.mjs';
import { readFileSync } from 'node:fs';
/* REDESIGN, PHASE 2: ONE TOKEN SOURCE, ONE FACE, NO MONO CAPITALS, NO COPPER BUTTONS.

   The old palette names (--bg, --card, --text, --mono, --disp ...) are used by hundreds of
   rules, so they were repointed at the dark glass values instead of each rule being
   rewritten. This checks what the browser computes on real screens, and keeps copper
   alive where it still belongs: advice. */
const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
const b = await chromium.launch();
const p = await b.newPage({viewport:{width:390,height:900}});
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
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
  S.tourDone = true; migrate(); try{ applySplit(); }catch(e){}
}, FX);

console.log("\n1. THE OLD NAMES RESOLVE TO THE DARK GLASS VALUES");
const t = await p.evaluate(()=>{
  const r = getComputedStyle(document.documentElement);
  const v = k=> r.getPropertyValue(k).trim().toLowerCase();
  return {bg:v('--bg'), text:v('--text'), eBg:v('--e26-bg'), eInk:v('--e26-ink'),
    mono:v('--mono'), disp:v('--disp'), acc:v('--acc'), body:getComputedStyle(document.body).fontFamily};
});
ck("--bg is the glass background", t.bg === t.eBg.toLowerCase(), t.bg + " vs " + t.eBg);
ck("--text is the glass ink", t.text === t.eInk.toLowerCase(), t.text);
ck("headings and numbers are Instrument Sans", /Instrument Sans/i.test(t.mono) && /Instrument Sans/i.test(t.disp), t.mono);
ck("so is body text", /Instrument Sans/.test(t.body), t.body);
ck("CONTROL: the accent is the cream ink", t.acc === "#e9e6e1", t.acc);

console.log("\n2. A SHARED BUTTON, FIELD AND SHEET ON A SETTINGS PAGE THAT WAS STILL OLD THEME");
const s = await p.evaluate(async()=>{
  TAB='sync'; SET_PAGE='data'; render(); await new Promise(r=>setTimeout(r,150));
  const cs = el=> el ? getComputedStyle(el) : null;
  const prim = document.querySelector('#app .btn:not(.ghost):not(.danger)');
  const ghost = document.querySelector('#app .btn.ghost');
  const out = {prim: prim && {bg:cs(prim).backgroundColor, tt:cs(prim).textTransform, ff:cs(prim).fontFamily, h:prim.getBoundingClientRect().height},
               ghost: ghost && {bg:cs(ghost).backgroundColor, h:ghost.getBoundingClientRect().height}};
  const caps = [...document.querySelectorAll('#app *')].filter(el=>{
    if(!el.childNodes.length || ![...el.childNodes].some(n=> n.nodeType===3 && n.textContent.trim())) return false;
    const c = cs(el); return c.textTransform === 'uppercase' || /monospace|Plex Mono/i.test(c.fontFamily);
  }).map(el=> el.textContent.trim().slice(0,30));
  out.caps = caps;
  askConfirm({title:'Erase?', yes:'Erase', danger:true});
  await new Promise(r=>setTimeout(r,60));
  const m = document.getElementById('modal');
  out.sheet = {radius: cs(m).borderTopLeftRadius, h3: cs(m.querySelector('h3')).textTransform};
  document.getElementById('askNo').click();
  return out;
});
/* PHASE W3 (decisions #16-#18): the settings page is an editorial screen now, whose cream is
   #ebe6dc (docs/native/redesign/editorial). Was rgb(233, 230, 225), the glass ink. */
ck("the primary button is cream, not copper", s.prim && s.prim.bg === "rgb(235, 230, 220)", s.prim && s.prim.bg);
ck("in sentence case and Instrument Sans", s.prim && s.prim.tt === "none" && /Instrument Sans/.test(s.prim.ff), s.prim && s.prim.tt);
ck("and at least 44px tall", s.prim && s.prim.h >= 44, s.prim && s.prim.h);
ck("CONTROL: the secondary button is a surface, not cream", s.ghost && s.ghost.bg !== "rgb(233, 230, 225)", s.ghost && s.ghost.bg);
ck("nothing on the page is set in capitals or monospace", s.caps.length === 0, s.caps.join(" | ") || "none");
ck("sheets have the 28px corner and a sentence-case title", s.sheet.radius === "28px" && s.sheet.h3 === "none", JSON.stringify(s.sheet));

console.log("\n3. NOTHING UNDER 12PX FROM THE SCALE");
const fs = await p.evaluate(()=>{
  const r = getComputedStyle(document.documentElement);
  return [1,2,3].map(i=> parseFloat(r.getPropertyValue('--fs-' + i)));
});
ck("--fs-1..3 are 12px or more", fs.every(x=> x >= 12), fs.join(","));

console.log("\n4. A NOTICE IS NOT COPPER");
const toastBorder = await p.evaluate(async()=>{
  toast("Your plan has a note waiting", "info"); await new Promise(r=>setTimeout(r,80));
  const el = document.querySelector('#toasts .tst');
  return el ? getComputedStyle(el).borderLeftColor : null;
});
/* PHASE W3: toasts carry the editorial layer; its cream is #ebe6dc. Was rgb(233, 230, 225). */
ck("an ordinary toast's rail is the cream accent", toastBorder === "rgb(235, 230, 220)", toastBorder);

ck("no page errors", errs.length === 0, errs.join(" | ") || "none");
await b.close();
console.log(bad ? "\nFAILED: " + bad : "\nAll good");
process.exit(bad ? 1 : 0);
