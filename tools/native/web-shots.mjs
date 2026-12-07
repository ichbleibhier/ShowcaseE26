/* WEB SHOTS: the web app (index.html) at an iPhone viewport with the same fixture day as
   tools/native/preview.mjs, one PNG per screen, to put beside the phone's own.
   Run: node tools/native/web-shots.mjs [out-dir]   (default docs/native/look, files <screen>-web.png)
   ONLY=today,workout limits the screens. */
import { readFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { APP_URL, appFile, chromium } from '../../tests/specs/_e26.mjs';

const OUT = path.resolve(process.argv[2] || appFile('docs/native/look'));
mkdirSync(OUT, {recursive: true});
const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const b = await chromium.launch();

async function open(fresh){
  const ctx = await b.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 2, reducedMotion: 'reduce'});
  await ctx.clock.install({time: new Date('2026-12-06T16:00:00Z')}); await ctx.clock.resume();
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.on('dialog', d=> d.accept());
  await p.route(/workers\.dev/, r=> r.abort());
  if(!fresh) await p.addInitScript(()=>{ localStorage.clear();
    localStorage.setItem('e26.account', JSON.stringify({id: 'E26-X', key: 'k'.repeat(32), name: 'Fer', createdAt: 1, cloud: false, ns: ''}));
    localStorage.setItem('e26.ns0', 'E26-X'); });
  await p.goto(APP_URL, {waitUntil: 'domcontentloaded'});
  if(fresh){ await p.waitForTimeout(2500); return p; }
  await p.waitForFunction(()=> typeof S !== 'undefined' && !!S, null, {timeout: 20000});
  await p.evaluate(fx=>{
    const sp = document.getElementById('splash'); if(sp) sp.remove();
    try{ OB = null; }catch(e){} try{ PF = null; }catch(e){} try{ hideModal(); }catch(e){}
    ['preflight', 'aiFull'].forEach(id=>{ const el = document.getElementById(id); if(el) el.remove(); });
    document.body.classList.remove('ai-open', 'onboarding', 'pfl-open');
    Object.keys(S).forEach(k=>{ delete S[k]; });
    Object.keys(fx).forEach(k=>{ S[k] = JSON.parse(JSON.stringify(fx[k])); });
    S.tourDone = true; if(typeof INTRO_GEN === 'number') S.introSeen = INTRO_GEN;
    migrate(); try{ applySplit(); }catch(e){}
    TAB = 'today'; render();
    document.querySelectorAll('#toasts .tst').forEach(el=> el.remove());
  }, FX);
  await p.waitForTimeout(1500);
  return p;
}
const SHOTS = {
  welcome: {fresh: true},
  today: {},
  workout: {go: async p=>{ await p.evaluate(()=>{ startWorkout(todaysWorkoutId ? todaysWorkoutId() : undefined); }); await p.waitForTimeout(1500);
    /* the web asks the day's questions first (preflight); the phone has none of it, so skip to the logging screen */
    await p.evaluate(()=>{ try{ PF = null; }catch(e){} const el = document.getElementById('preflight'); if(el) el.remove(); document.body.classList.remove('pfl-open'); TAB = 'workout'; render(); });
    await p.waitForTimeout(1200); }},
  finished: {go: async p=>{
    await p.evaluate(()=>{ startWorkout(todaysWorkoutId ? todaysWorkoutId() : undefined); }); await p.waitForTimeout(1200);
    await p.evaluate(()=>{ const a = S.active; if(!a) return; const en = a.entries[0]; const st = en.sets[0]; st.weight = '200'; st.reps = '8'; st.rpe = '8'; st.done = true; finishWorkout(); });
    await p.waitForTimeout(2500); }},
  settings: {go: async p=>{ await p.locator('#todaySettings').click(); await p.waitForTimeout(1500); }},
};
for(const [name, def] of Object.entries(SHOTS)){
  if(only && !only.includes(name)) continue;
  const p = await open(def.fresh);
  const errs = []; p.on('pageerror', e=> errs.push(e.message));
  try{ if(def.go) await def.go(p); }catch(e){ errs.push('STEP: ' + String(e.message).split('\n')[0]); }
  await p.screenshot({path: path.join(OUT, name + '-web.png')});
  console.log((errs.length ? 'ERR ' : 'ok  ') + name + (errs.length ? '  ' + errs.join(' | ').slice(0, 200) : ''));
  await p.context().close();
}
await b.close();
