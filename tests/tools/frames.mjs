/* FRAMES: every screen, photographed one phone-screen at a time.

   walk.mjs measures and takes one full-page shot per screen. A full page of Body is
   eleven thousand pixels tall, which is not how anyone sees it: on a phone you see one
   viewport, then the next. This takes the screens the way a thumb scrolls them, so a
   before/after comparison is of what a person actually looks at.

   It asserts nothing. Run:
     node tests/tools/frames.mjs [--out DIR] [--width 393] [--height 852] [--dpr 1] [--frames 3]
*/
import { chromium, REPO, appFile } from '../specs/_e26.mjs';
import { readFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const argv = process.argv.slice(2);
const arg = (k, d)=>{ const i = argv.indexOf(k); return i >= 0 ? argv[i+1] : d; };
const OUT = arg('--out', join(REPO, 'tests', '.frames'));
const W = Number(arg('--width', 393)), H = Number(arg('--height', 852));
const DPR = Number(arg('--dpr', 1)), FRAMES = Number(arg('--frames', 3));
const ONLY = arg('--only', '');
mkdirSync(OUT, {recursive: true});

const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
const MIME = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
  '.json':'application/json', '.webp':'image/webp', '.png':'image/png', '.mp4':'video/mp4',
  '.webm':'video/webm', '.avif':'image/avif', '.ttf':'font/ttf', '.svg':'image/svg+xml',
  '.mp3':'audio/mpeg', '.webmanifest':'application/manifest+json' };
const srv = createServer(async (q, r)=>{
  const u = decodeURIComponent(q.url.split('?')[0]);
  const f = join(REPO, normalize(u === '/' ? '/index.html' : u));
  try{ const bytes = await readFile(f);
    r.writeHead(200, {'content-type': MIME[extname(f)] || 'application/octet-stream'}); r.end(bytes); }
  catch(e){ r.writeHead(404); r.end('no'); }
});
await new Promise(ok=> srv.listen(0, ok));
const BASE = 'http://127.0.0.1:' + srv.address().port + '/';

const b = await chromium.launch();
const ctx = await b.newContext({viewport:{width:W, height:H}, deviceScaleFactor:DPR,
  isMobile:true, hasTouch:true, reducedMotion:'reduce'});
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', e=> errs.push(e.message));
page.on('dialog', d=> d.accept());
page.on('console', m=>{ if(m.type()==='error') errs.push('console: '+m.text()); });
await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r=> r.abort());

const fresh = async ()=>{
  await page.addInitScript(()=>{ if(!sessionStorage.getItem('e26.frames')){ localStorage.clear(); sessionStorage.setItem('e26.frames','1'); } });
};
await fresh();

/* 1. FIRST RUN, exactly as a new person sees it, before any fixture is loaded. */
const firstRun = async ()=>{
  await page.goto(BASE, {waitUntil:'domcontentloaded'});
  await page.waitForTimeout(1200);
  await page.screenshot({path: join(OUT, 'first-00-open.png')});
  await page.waitForTimeout(4000);
  await page.screenshot({path: join(OUT, 'first-01-after-intro.png')});
  await page.evaluate(()=>{ const sp=document.getElementById('splash'); if(sp) sp.remove(); });
  await page.waitForTimeout(600);
  await page.screenshot({path: join(OUT, 'first-02-onboarding.png')});
  console.log('first run');
};
if(!ONLY || ONLY === 'first') await firstRun();
/* Then the account a returning person has, so every tab is the tab and not the sign-up. */
await page.goto(BASE, {waitUntil:'domcontentloaded'});
await page.evaluate(()=>{ localStorage.clear();
  localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Fer',createdAt:1,cloud:false,ns:''}));
  localStorage.setItem('e26.ns0','E26-X'); });
await page.goto(BASE, {waitUntil:'domcontentloaded'});

await page.waitForFunction(()=> typeof S!=='undefined' && !!S, null, {timeout:20000});
await page.evaluate(fx=>{
  window.__boot = (tab, setPage, empty)=>{
    const sp=document.getElementById('splash'); if(sp) sp.remove();
    try{OB=null}catch(e){} try{PF=null}catch(e){} try{hideModal()}catch(e){}
    ['preflight','aiFull'].forEach(id=>{ const el=document.getElementById(id); if(el) el.remove(); });
    document.body.classList.remove('ai-open','onboarding','pfl-open');
    Object.keys(S).forEach(k=>{ delete S[k]; });
    Object.keys(fx).forEach(k=>{ S[k]=JSON.parse(JSON.stringify(fx[k])); });
    S.tourDone = true; S.active = null;
    S.introSeen = (typeof INTRO_GEN === 'number') ? INTRO_GEN : 1;
    if(empty){ S.sessions = []; S.bodyLog = {}; S.hurts = []; S.changes = []; }
    migrate(); try{ applySplit(); }catch(e){}
    TAB = tab; SET_PAGE = setPage || null; render();
    document.querySelectorAll('#toasts .tst').forEach(el=> el.remove());
    window.scrollTo(0,0);
  };
}, FX);

const setPages = await page.evaluate(()=>
  (typeof SET_SECTIONS !== 'undefined' ? SET_SECTIONS : []).flatMap(s=> s.keys));
const SCREENS = [['today'],['history'],['body'],['program'],['research'],['sync'],
  ...setPages.map(k=> ['sync', k]),
  ['today', null, true], ['history', null, true], ['body', null, true], ['program', null, true]];

for(const [tab, sp, empty] of SCREENS){
  const id = (empty ? 'empty-' : '') + (sp ? 'sync-'+sp : tab);
  if(ONLY && ONLY !== 'tabs' && !id.startsWith(ONLY)) continue;
  await page.evaluate(([t,p,e])=> window.__boot(t,p,e), [tab, sp, !!empty]);
  await page.waitForTimeout(500);
  const total = await page.evaluate(()=> document.documentElement.scrollHeight);
  const n = Math.min(FRAMES, Math.ceil(total / (H*0.85)));
  for(let i = 0; i < n; i++){
    await page.evaluate(y=> window.scrollTo(0, y), Math.round(i * H * 0.85));
    await page.waitForTimeout(250);
    await page.screenshot({path: join(OUT, id + '-' + i + '.png')});
  }
  console.log(id.padEnd(22) + ' frames=' + n + ' height=' + total);
}

/* THE WORKOUT, which is where the app is used standing up. */
if(!ONLY || ONLY === 'workout'){
  await page.evaluate(()=> window.__boot('today'));
  await page.evaluate(()=>{ startWorkout(DAYS[0]);
    const pf=document.getElementById('preflight'); if(pf) pf.remove(); try{PF=null}catch(e){}
    TAB='workout'; render(); window.scrollTo(0,0); });
  await page.waitForTimeout(500);
  for(let i=0;i<FRAMES;i++){
    await page.evaluate(y=> window.scrollTo(0, y), Math.round(i*H*0.85));
    await page.waitForTimeout(250);
    await page.screenshot({path: join(OUT, 'workout-' + i + '.png')});
  }
  console.log('workout');
}

console.log(errs.length ? 'ERRORS:\n  ' + [...new Set(errs)].slice(0,20).join('\n  ') : 'no page errors');
await b.close(); srv.close();
