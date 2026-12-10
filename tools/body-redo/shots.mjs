/* Body (T3) screenshots at 393 @2x: first screen, full page, map tabs, empty state.
   node tools/body-redo/shots.mjs [outDir] [live]   (live = leave WebGL glass on) */
import { readFileSync, mkdirSync } from 'node:fs';
import { APP_URL, appFile, chromium } from '../../tests/specs/_e26.mjs';
const out = process.argv[2] || 'docs/native/body-redo/build'; mkdirSync(out, {recursive: true});
const live = process.argv[3] === 'live';
const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
const b = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
async function open(empty){
  const p = await b.newPage({viewport: {width: 393, height: 852}, deviceScaleFactor: 2});
  p.on('pageerror', e=> console.log('PAGEERROR', e.message));
  p.on('console', m=> { if(m.type() === 'error' && !/sound\//.test(m.text())) console.log('CONSOLE', m.text()); });
  await p.clock.setFixedTime(new Date('2026-11-17T16:00:00Z'));
  await p.route(/^https?:/, r=> r.abort());
  await p.addInitScript(l=>{ localStorage.clear(); if(!l) window.E26_NO_LIVE3D = true;
    localStorage.setItem('e26.account', JSON.stringify({id:'E26-X', key:'k'.repeat(32), name:'T', createdAt:1, cloud:false, ns:''}));
    localStorage.setItem('e26.ns0', 'E26-X'); }, live);
  await p.goto(APP_URL);
  await p.waitForFunction(()=> typeof S !== 'undefined' && !!S);
  await p.evaluate(([fx, empty])=>{
    document.getElementById('splash')?.remove(); OB = null; PF = null; hideModal();
    Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
    if(empty){ S.sessions = []; S.bodyLog = {}; S.checkins = {}; }
    S.tourDone = true; S.active = null; S.introSeen = INTRO_GEN; migrate(); try{ applySplit(); }catch(e){}
    ['preflight','aiFull'].forEach(id=> document.getElementById(id)?.remove());
    document.body.classList.remove('ai-open','onboarding','pfl-open');
    TAB = 'body'; render(); scrollTo(0, 0);
  }, [FX, empty]);
  await p.waitForTimeout(1800);
  return p;
}
const p = await open(false);
await p.screenshot({path: out + '/web-after-first.png'});
await p.evaluate(()=> document.querySelector('nav')?.style.setProperty('visibility', 'hidden'));
await p.screenshot({path: out + '/web-after-full.png', fullPage: true});
await p.evaluate(()=> document.querySelector('nav')?.style.removeProperty('visibility'));
for(const m of ['fatigue', 'volume', 'recovery', 'growth', 'injury']){
  await p.evaluate(()=> document.querySelector('.nb-map').scrollIntoView({block: 'start'}));
  await p.click(`[data-metricpick="${m}"]`);
  await p.waitForTimeout(900);
  await p.evaluate(()=> document.querySelector('.nb-map').scrollIntoView({block: 'start'}));
  await p.screenshot({path: out + '/web-map-' + m + '.png'});
}
const e = await open(true);
await e.screenshot({path: out + '/web-after-empty.png'});
await b.close();
