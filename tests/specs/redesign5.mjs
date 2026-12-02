import { chromium, APP_URL, appFile } from './_e26.mjs';
import { readFileSync } from 'node:fs';
/* REDESIGN, PHASE 5: WIDER SCREENS AND REDUCED MOTION.

   The tab bar belongs to the 600px app column, not the window; on a phone it keeps its
   16px inset; and with Reduce Motion on, nothing on the main screens is left moving. */
const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
const b = await chromium.launch();
let bad=0;
const ck=(what,ok,got)=>{ console.log((ok?"  ok   ":"  BROKEN ")+what+(got===undefined?"":"  ["+got+"]")); if(!ok) bad++; };
const errs=[];
async function open(vp, motion){
  const ctx = await b.newContext({viewport: vp, reducedMotion: motion || 'no-preference'});
  const p = await ctx.newPage();
  p.on('pageerror', e=> errs.push(e.message)); p.on('dialog', d=> d.dismiss());
  await p.addInitScript(()=>{ localStorage.clear();
    localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Fer',createdAt:1,cloud:false,ns:''}));
    localStorage.setItem('e26.ns0','E26-X'); });
  await p.goto(APP_URL, {waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=> typeof S!=='undefined' && !!S, null, {timeout:20000});
  await p.evaluate(fx=>{
    window.boot = tab=>{
      const sp=document.getElementById('splash'); if(sp) sp.remove();
      try{OB=null}catch(e){} try{PF=null}catch(e){} try{hideModal()}catch(e){}
      document.body.classList.remove('ai-open','onboarding','pfl-open');
      Object.keys(S).forEach(k=>{ delete S[k]; });
      Object.keys(fx).forEach(k=>{ S[k] = JSON.parse(JSON.stringify(fx[k])); });
      S.tourDone = true; S.active = null; migrate(); try{ applySplit(); }catch(e){}
      TAB = tab; render();
    };
    boot("program");
  }, FX);
  await p.waitForTimeout(300);
  return p;
}
const navBox = p=> p.evaluate(()=>{ const n = document.querySelector('nav').getBoundingClientRect();
  const a = document.getElementById('app').getBoundingClientRect();
  return {l: Math.round(n.left), r: Math.round(innerWidth - n.right), w: Math.round(n.width),
          al: Math.round(a.left), aw: Math.round(a.width)}; });

console.log("\n1. THE TAB BAR IS AS WIDE AS THE APP");
const desk = await open({width:1440, height:900});
const d = await navBox(desk);
ck("on a 1440px desktop the bar is no wider than the 600px column", d.w <= 600, JSON.stringify(d));
ck("and it is centred under it", Math.abs(d.l - d.r) <= 1, d.l + " vs " + d.r);
ck("CONTROL: the column really is 600px there", d.aw === 600, d.aw);
const phone = await open({width:390, height:844});
const ph = await navBox(phone);
ck("on a phone it keeps its 16px inset", ph.l === 16 && ph.r === 16, JSON.stringify(ph));

console.log("\n2. REDUCE MOTION: NOTHING ON THE MAIN SCREENS KEEPS MOVING");
const calm = await open({width:390, height:844}, 'reduce');
const moving = await calm.evaluate(async()=>{
  const out = {};
  for(const t of ["today", "history", "body", "program"]){
    boot(t); await new Promise(r=>setTimeout(r,400));
    out[t] = document.getAnimations().filter(a=> a.playState === 'running' &&
      (a.effect && a.effect.getComputedTiming && a.effect.getComputedTiming().duration > 50)).length;
  }
  return out;
});
ck("no animation longer than 50ms runs on Today, History, Body or Plan", Object.values(moving).every(n=> n === 0), JSON.stringify(moving));

ck("no page errors", errs.length === 0, errs.join(" | ") || "none");
await b.close();
console.log(bad ? "\nFAILED: " + bad : "\nAll good");
process.exit(bad ? 1 : 0);
