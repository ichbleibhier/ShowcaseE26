/* What is on each screen, and what can be pressed.

   The scenarios have to drive the app through its own controls — pressing what a user
   presses — so the recorded motion is the app's real transition rather than something
   staged on top of it. That means knowing the actual ids, classes and labels, which
   differ from what the function names suggest. This prints them.

   Run:  node ad-kit/src/probe-controls.mjs [screenId]
*/
import { chromium, REPO, appFile } from '../../tests/specs/_e26.mjs';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
const MIME = { '.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.webp':'image/webp','.png':'image/png','.mp4':'video/mp4','.webm':'video/webm','.avif':'image/avif',
  '.ttf':'font/ttf','.svg':'image/svg+xml','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json',
  '.rays':'application/octet-stream' };
const srv = createServer(async (q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  const f = join(REPO, normalize(u === '/' ? '/index.html' : u));
  try { const b = await readFile(f);
    r.writeHead(200, {'content-type': MIME[extname(f)] || 'application/octet-stream'}); r.end(b); }
  catch { r.writeHead(404); r.end('no'); }
});
await new Promise(ok => srv.listen(0, ok));
const BASE = 'http://127.0.0.1:' + srv.address().port + '/';

const WANT = process.argv[2];
const SCREENS = [
  ['01-today',    'today',   null, null],
  ['02-workout',  'workout', null, 'live'],
  ['03-body',     'body',    null, null],
  ['05-grade',    'history', null, null],
  ['08-research', 'research',null, null],
  ['10-history',  'history', null, null],
  ['11-program',  'program', null, null],
].filter(s => !WANT || s[0] === WANT);

const browser = await chromium.launch();
for (const [id, tab, setPage, mode] of SCREENS) {
  const ctx = await browser.newContext({viewport:{width:393,height:852}, deviceScaleFactor:2,
    isMobile:true, hasTouch:true});
  const page = await ctx.newPage();
  page.on('dialog', d => d.accept());
  await page.addInitScript(() => { localStorage.clear();
    localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Fer',createdAt:1,cloud:false,ns:''}));
    localStorage.setItem('e26.ns0','E26-X'); });
  await page.goto(BASE, {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => typeof S !== 'undefined' && !!S, null, {timeout:20000});
  const info = await page.evaluate(([fx, t, sp, m]) => {
    const s0 = document.getElementById('splash'); if (s0) s0.remove();
    try{ OB=null; }catch{} try{ PF=null; }catch{} try{ hideModal(); }catch{}
    ['preflight','aiFull'].forEach(i => { const e = document.getElementById(i); if (e) e.remove(); });
    document.body.classList.remove('ai-open','onboarding','pfl-open');
    Object.keys(S).forEach(k => delete S[k]);
    Object.keys(fx).forEach(k => { S[k] = JSON.parse(JSON.stringify(fx[k])); });
    S.tourDone = true; S.introSeen = (typeof INTRO_GEN === 'number') ? INTRO_GEN : 1;
    S.active = null;
    /* migrate() and applySplit() FIRST: startWorkout reads the split to find the day,
       and called before them it has nothing to read and silently starts nothing. */
    migrate(); try{ applySplit(); }catch{}
    let started = null;
    if (m === 'live') {
      try {
        started = todaysWorkoutId() || 'pushB';
        startWorkout(started);
        document.getElementById('preflight')?.remove(); PF = null;
        document.body.classList.remove('pfl-open','onboarding','ai-open');
        try{ hideModal(); }catch{}
        if (S.active) {
          S.active.startedAt = Date.now() - (18*60 + 42) * 1000;
          (S.active.entries[0]?.sets || []).slice(0,2).forEach((set, i) =>
            Object.assign(set, {weight:'105', reps:String(10-i), rpe:'8', done:true}));
        }
      } catch(e){ started = 'ERR ' + e.message; }
    }
    TAB = t; SET_PAGE = sp || null; render();
    const pick = sel => [...document.querySelectorAll(sel)].slice(0, 22).map(el => {
      const r = el.getBoundingClientRect();
      const name = (el.getAttribute('aria-label') || el.innerText || el.value || '').trim().replace(/\s+/g,' ').slice(0,38);
      const attrs = [...el.attributes].map(a => a.name).filter(a => a.startsWith('data-')).join(',');
      return [el.tagName.toLowerCase() + (el.id ? '#'+el.id : '') + (el.className && typeof el.className === 'string' ? '.'+el.className.split(' ').slice(0,2).join('.') : ''),
              name, attrs, Math.round(r.width)+'x'+Math.round(r.height)].join(' | ');
    });
    return {started, h: document.body.scrollHeight,
            buttons: pick('#app button, #app [role=button], #app summary'),
            inputs: pick('#app input, #app select, #app textarea'),
            marks: [...document.querySelectorAll('#app [class]')].map(e=>e.className)
                     .filter(c => typeof c === 'string').join(' ').split(/\s+/)
                     .reduce((m,c)=>{ m[c]=(m[c]||0)+1; return m; }, {})};
  }, [FX, tab, setPage, mode]);
  console.log('\n======== ' + id + (info.started ? '  (live: ' + info.started + ')' : '') + '  height ' + info.h);
  console.log('-- buttons --'); info.buttons.forEach(b => console.log('   ' + b));
  if (info.inputs.length) { console.log('-- inputs --'); info.inputs.forEach(b => console.log('   ' + b)); }
  const top = Object.entries(info.marks).filter(([k]) => k).sort((a,b)=>b[1]-a[1]).slice(0,18);
  console.log('-- common classes -- ' + top.map(([k,n]) => k+'('+n+')').join(' '));
  await ctx.close();
}
await browser.close(); srv.close();
