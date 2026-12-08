/* Phase W3 (web, editorial + liquid shapes) screenshots: every screen of index.html at 390x844, from the test fixture.
   Taken from lane RE2's web2/shoot.mjs; paths adapted.
   Run from the repo root:  node docs/native/redesign/web3/shoot.mjs <before|after> [screen ...]
   "before" is shot from another checkout: WEB3_ROOT=/path/to/worktree-of-6bf87a8 node ... before
   Writes docs/native/redesign/web3/<phase>-<screen>.png. Looks only; asserts nothing. */
import { chromium, REPO, appFile } from '../../../../tests/specs/_e26.mjs';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';

const [phase = 'after', ...only] = process.argv.slice(2);
const OUT = join(REPO, 'docs/native/redesign/web3');
const ROOT = process.env.WEB3_ROOT ? resolve(process.env.WEB3_ROOT) : REPO;
const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
/* the research feed, as dgresearch.mjs seeds it, so Research shows papers rather than the offline note */
const FEED = JSON.parse(readFileSync(appFile('tests/fixtures/research-feed.json'), 'utf8'));
const NOW = Date.now(), AUTH = [["Pelland","Remmert"], ["Schoenfeld"], ["Halperin","Wolf","Steele"], ["Morton"]];
const SEEDED = {at: NOW, papers: FEED.papers.map((p, i)=> Object.assign({}, p, {authors: AUTH[i % AUTH.length], addedAt: NOW - i * 3600000}))};
const MIME = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json',
  '.webp':'image/webp', '.png':'image/png', '.mp4':'video/mp4', '.ttf':'font/ttf', '.svg':'image/svg+xml',
  '.mp3':'audio/mpeg', '.webmanifest':'application/manifest+json' };
const srv = createServer(async (q, r)=>{
  const u = decodeURIComponent(q.url.split('?')[0]);
  const f = join(ROOT, normalize(u === '/' ? '/index.html' : u));
  try{ const bytes = await readFile(f); r.writeHead(200, {'content-type': MIME[extname(f)] || 'application/octet-stream'}); r.end(bytes); }
  catch(e){ r.writeHead(404); r.end('no'); }
});
await new Promise(ok=> srv.listen(0, ok));
const BASE = 'http://127.0.0.1:' + srv.address().port + '/';
const b = await chromium.launch();
const page = await b.newPage({viewport:{width:390, height:844}, deviceScaleFactor:1, isMobile:true, hasTouch:true});
page.on('dialog', d=> d.accept());
page.on('pageerror', e=> console.log('  pageerror', e.message));
await page.addInitScript(seed=>{ window.E26_NO_LIVE3D = true; localStorage.clear();
  localStorage.setItem('e26.research.v1', JSON.stringify(seed));
  localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Fer',createdAt:1,cloud:false,ns:''}));
  localStorage.setItem('e26.ns0','E26-X'); }, SEEDED);
await page.goto(BASE, {waitUntil:'domcontentloaded'});
await page.waitForFunction(()=> typeof S!=='undefined' && !!S, null, {timeout:20000});
await page.evaluate(fx=>{
  window.boot = (tab, setPage, mutate)=>{
    const sp=document.getElementById('splash'); if(sp) sp.remove();
    try{OB=null}catch(e){} try{PF=null}catch(e){} try{hideModal()}catch(e){}
    ['preflight','aiFull'].forEach(id=>{ const el=document.getElementById(id); if(el) el.hidden = true; });
    document.body.classList.remove('ai-open','onboarding','pfl-open');
    Object.keys(S).forEach(k=>{ delete S[k]; });
    Object.keys(fx).forEach(k=>{ S[k]=JSON.parse(JSON.stringify(fx[k])); });
    S.tourDone = true; S.active = null; S.sleepAsked = todayStr();
    S.introSeen = (typeof INTRO_GEN === 'number') ? INTRO_GEN : 1;
    try{ S.seenNews = NEWS_FOR; }catch(e){}
    if(mutate) mutate(S);
    migrate(); try{ applySplit(); }catch(e){}
    TAB = tab; SET_PAGE = setPage || null; render(); try{ glassSync(); }catch(e){}
    document.querySelectorAll('#toasts .tst').forEach(el=> el.remove());
    window.scrollTo(0,0);
  };
}, FX);

const startW = async ()=> page.evaluate(()=>{
  boot('today');
  const wid = (S.rotation || Object.keys(S.program))[0];
  startWorkout(typeof wid === 'string' ? wid : Object.keys(S.program)[0]);
  const pf = document.getElementById('preflight'); if(pf) pf.remove(); try{PF=null}catch(e){}
  document.body.classList.remove('pfl-open'); hideModal();
  S.active.startedAt = Date.now() - (18*60+42)*1000;
  const e0 = S.active.entries[0];
  e0.sets.slice(0,2).forEach((s,i)=> Object.assign(s, {weight: s.weight || '100', reps: String(8-i), done:true}));
  TAB = 'workout'; render(); window.scrollTo(0,0);
});
const SCREENS = {
  today: ()=> page.evaluate(()=> boot('today')),
  'today-rest': ()=> page.evaluate(()=> boot('today', null, s=>{ s.restDays = [todayStr()]; })),
  'today-below': async ()=>{ await page.evaluate(()=> boot('today')); await page.evaluate(()=> window.scrollTo(0, 99999)); },
  workout: startW,
  'workout-rest': async ()=>{ await startW(); await page.evaluate(()=>{ try{ const e=S.active.entries[0]; startRest(e, e.sets[1]); }catch(err){ console.log(err.message); } render(); }); },
  finished: async ()=>{ await page.evaluate(()=>{ boot('history'); const s = S.sessions[S.sessions.length-1]; openScoreCard(s, ()=>{}); }); },
  history: ()=> page.evaluate(()=> boot('history')),
  session: async ()=>{ await page.evaluate(()=> boot('history')); const r = page.locator('.sess').first(); if(await r.count()){ await r.click({position:{x:40,y:20}}); } },
  body: ()=> page.evaluate(()=> boot('body')),
  plan: ()=> page.evaluate(()=> boot('program')),
  research: ()=> page.evaluate(()=> boot('research')),
  settings: ()=> page.evaluate(()=> boot('sync')),
  'settings-page': ()=> page.evaluate(()=> boot('sync', (SET_SECTIONS[0]||{keys:[null]}).keys[0])),
  records: ()=> page.evaluate(()=>{ boot('history'); RECORDS_OPEN = true; render(); window.scrollTo(0,0); }),
  'record-one': ()=> page.evaluate(()=>{ boot('history'); RECORDS_OPEN = true; try{ RB_EX = buildRecordBook()[0].key; }catch(e){} render(); window.scrollTo(0,0); }),
  paper: ()=> page.evaluate(()=>{ boot('research'); const c = document.querySelector('[data-rspaper]'); if(c) c.click(); window.scrollTo(0,0); }),
  'history-empty': ()=> page.evaluate(()=>{ RECORDS_OPEN = false; boot('history', null, s=>{ s.sessions = []; }); }),
  'plan-edit': ()=> page.evaluate(()=>{ boot('program'); const w = (S.rotation || Object.keys(S.program))[0]; dayEditOpen(typeof w === 'string' ? w : Object.keys(S.program)[0]); }),
  'cycle-review': ()=> page.evaluate(()=>{ boot('today'); try{ openCycleReviewSimple(buildCycleReview()); }catch(e){ console.log(e.message); } }),
  'settings-units': ()=> page.evaluate(()=> boot('sync', (SET_SECTIONS[1]||SET_SECTIONS[0]||{keys:[null]}).keys[0])),
  welcome: ()=> page.evaluate(()=>{ boot('today'); localStorage.removeItem('e26.account'); try{ startOnboarding(); }catch(e){ console.log(e.message); } }),
  'welcome-first': ()=> page.evaluate(()=>{ boot('today'); localStorage.removeItem('e26.account'); try{ ACCT_UI = {step:'signup'}; render(); glassSync(); }catch(e){ console.log(e.message); } }),
  sheet: async ()=>{ await page.evaluate(()=>{ boot('program'); showModal('<h3>Swap this exercise?</h3><p class="sub">Your logged sets stay where they are. The new lift picks up from its own history.</p><div class="btn-row"><button class="btn ghost">Cancel</button><button class="btn">Swap</button></div>'); }); },
  toast: async ()=>{ await page.evaluate(()=>{ boot('today'); toast('Saved. 14 sets, 9,840 kg moved'); }); },
};
for(const [name, go] of Object.entries(SCREENS)){
  if(only.length && !only.includes(name)) continue;
  try{ await go(); }catch(e){ console.log('  ' + name + ' failed: ' + e.message); continue; }
  await page.waitForTimeout(900);
  await page.screenshot({path: join(OUT, phase + '-' + name + '.png'), fullPage: !/sheet|toast|workout-rest|finished|welcome|cycle-review/.test(name)});
  console.log('  shot ' + phase + '-' + name);
}
await b.close(); srv.close();
