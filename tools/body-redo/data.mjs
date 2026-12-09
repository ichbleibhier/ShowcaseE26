/* dump the real numbers the Body tab shows for the 2026-11-17 fixture: node tools/body-redo/data.mjs > out.json */
import { readFileSync } from 'node:fs';
import { APP_URL, appFile, chromium } from '../../tests/specs/_e26.mjs';
const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
const b = await chromium.launch();
const p = await b.newPage({viewport:{width:393,height:852}});
await p.clock.setFixedTime(new Date('2026-11-17T21:00:00')); await p.route(/^https?:/, r=> r.abort());
await p.addInitScript(()=>{ localStorage.clear(); window.E26_NO_LIVE3D = true;
  localStorage.setItem('e26.account', JSON.stringify({id:'E26-X', key:'k'.repeat(32), name:'T', createdAt:1, cloud:false, ns:''})); localStorage.setItem('e26.ns0','E26-X'); });
await p.goto(APP_URL); await p.waitForFunction(()=> typeof S !== 'undefined' && !!S);
const out = await p.evaluate((fx)=>{
  document.getElementById('splash')?.remove(); OB=null; PF=null;
  Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
  S.tourDone=true; S.introSeen=INTRO_GEN; migrate(); try{applySplit();}catch(e){}
  const A = bodyAnalysis();
  const pick=o=>{const r={};for(const k of Object.keys(o||{})){const v=o[k];r[k]=(v&&typeof v==='object')?JSON.parse(JSON.stringify(v,(kk,vv)=>typeof vv==='function'?undefined:vv)):v}return r};
  return {fat:pick(A.fat),rec:pick(A.rec),wk:pick(A.wk),totals:A.totals?JSON.parse(JSON.stringify(A.totals)):null,trends: bodyTrends(), weak: (A.weak||[]).map(w=>({g:w.g||w.key||w.group, ...w})).slice(0,12), keys:Object.keys(A)};
}, FX);
console.log(JSON.stringify(out, (k,v)=> typeof v==='function'?undefined:v, 1)); await b.close();
