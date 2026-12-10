/* BODY T3: THE WEB AND THE PHONE READ THE SAME NUMBERS. bodyT3Model runs here, in the page, on the fixture state at a fixed instant,
   and its output is compared with tests/fixtures/t3-model-2026-11-17.json; mobile/__tests__/bodyt3.test.tsx compares the engine's
   output at the same instant with the same file. UPDATE_GOLDEN=1 rewrites the file (only when a metric is meant to change). */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { APP_URL, appFile, chromium } from './_e26.mjs';
const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
const GOLD = appFile('tests/fixtures/t3-model-2026-11-17.json');
const b = await chromium.launch(); const p = await b.newPage();
let bad = 0;
const ck = (what, ok, got)=>{ console.log((ok ? "  ok   " : "  BROKEN ") + what + (got === undefined ? "" : "  [" + got + "]")); if(!ok) bad++; };
const errs = []; p.on('pageerror', e=> errs.push(e.message));
await p.clock.setFixedTime(new Date('2026-11-17T16:00:00Z'));
await p.route(/^https?:/, r=> r.abort());
await p.addInitScript(()=>{ localStorage.clear(); window.E26_NO_LIVE3D = true;
  localStorage.setItem('e26.account', JSON.stringify({id:'E26-X', key:'k'.repeat(32), name:'T', createdAt:1, cloud:false, ns:''}));
  localStorage.setItem('e26.ns0', 'E26-X'); });
await p.goto(APP_URL);
await p.waitForFunction(()=> typeof S !== 'undefined' && !!S);
const model = await p.evaluate(fx=>{
  document.getElementById('splash')?.remove();
  Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
  S.tourDone = true; S.active = null; S.introSeen = INTRO_GEN; migrate(); try{ applySplit(); }catch(e){}
  const A = computeBodyAnalysisAt(Date.now());
  return JSON.parse(JSON.stringify(bodyT3Model(A, bodyStatusNow(A))));
}, FX);
if(process.env.UPDATE_GOLDEN || !existsSync(GOLD)) writeFileSync(GOLD, JSON.stringify(model, null, 1) + '\n');
const gold = JSON.parse(readFileSync(GOLD, 'utf8'));
ck("the web's bodyT3Model equals the golden file", JSON.stringify(model) === JSON.stringify(gold), JSON.stringify(model).slice(0, 120));
ck("recovered, tiredness and the ready count are present", model.rec > 0 && model.fat >= 0 && model.total === 19, model.rec + " " + model.fat + " " + model.readyN);
ck("no page errors", !errs.length, errs.join(" | "));
await b.close();
console.log(bad ? "\nFAILED: " + bad : "\nAll good");
process.exit(bad ? 1 : 0);
