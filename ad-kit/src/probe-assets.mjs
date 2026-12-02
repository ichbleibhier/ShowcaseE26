/* Which files does each screen actually ask for?

   The kit's pages must make zero network requests, which means every byte has to be
   inlined — and the app's asset folder is 79 MB, most of it hero video and glass turn
   sheets that only two screens ever touch. Inlining all of it would make twelve pages
   of a gigabyte each.

   So this measures instead of guessing: boot the real app on the real fixture, walk to
   each screen, and record every URL the browser actually requested. The build then
   inlines exactly that set per screen.

   Run:  node ad-kit/src/probe-assets.mjs
   Writes ad-kit/src/assets-by-screen.json
*/
import { chromium, REPO, appFile } from '../../tests/specs/_e26.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));

const MIME = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
  '.json':'application/json', '.webp':'image/webp', '.png':'image/png', '.mp4':'video/mp4',
  '.webm':'video/webm', '.avif':'image/avif', '.ttf':'font/ttf', '.svg':'image/svg+xml',
  '.mp3':'audio/mpeg', '.webmanifest':'application/manifest+json',
  '.rays':'application/octet-stream' };

const srv = createServer(async (q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  const f = join(REPO, normalize(u === '/' ? '/index.html' : u));
  try {
    const bytes = await readFile(f);
    r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' });
    r.end(bytes);
  } catch { r.writeHead(404); r.end('no'); }
});
await new Promise(ok => srv.listen(0, ok));
const BASE = 'http://127.0.0.1:' + srv.address().port + '/';

/* tab, settings page, and anything extra the screen needs opened */
const SCREENS = [
  ['01-today',     'today',   null,   null],
  ['02-workout',   'workout', null,   'live'],
  ['03-body',      'body',    null,   null],
  ['04-volume',    'body',    null,   null],
  ['05-grade',     'history', null,   null],
  ['06-injury',    'body',    null,   null],
  ['07-e1rm',      'history', null,   null],
  ['08-research',  'research',null,   null],
  ['09-glossary',  'research',null,   null],
  ['10-history',   'history', null,   null],
  ['11-program',   'program', null,   null],
  ['12-intro',     'today',   null,   'intro'],
];

const out = {};
const browser = await chromium.launch();

for (const [id, tab, setPage, mode] of SCREENS) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 },
    deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const seen = new Set();
  page.on('request', r => {
    const u = r.url();
    if (u.startsWith(BASE)) seen.add(decodeURIComponent(u.slice(BASE.length).split('?')[0]));
  });
  page.on('dialog', d => d.accept());
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem('e26.account', JSON.stringify(
      { id: 'E26-X', key: 'k'.repeat(32), name: 'Fer', createdAt: 1, cloud: false, ns: '' }));
    localStorage.setItem('e26.ns0', 'E26-X');
  });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof S !== 'undefined' && !!S, null, { timeout: 20000 });

  if (mode !== 'intro') {
    await page.evaluate(([fx, t, sp, m]) => {
      const sp0 = document.getElementById('splash'); if (sp0) sp0.remove();
      try { OB = null; } catch {} try { PF = null; } catch {} try { hideModal(); } catch {}
      ['preflight', 'aiFull'].forEach(i => { const e = document.getElementById(i); if (e) e.remove(); });
      document.body.classList.remove('ai-open', 'onboarding', 'pfl-open');
      Object.keys(S).forEach(k => delete S[k]);
      Object.keys(fx).forEach(k => { S[k] = JSON.parse(JSON.stringify(fx[k])); });
      S.tourDone = true;
      S.introSeen = (typeof INTRO_GEN === 'number') ? INTRO_GEN : 1;
      if (m === 'live') { try { startWorkout(todaysWorkoutId()); } catch {} }
      else S.active = null;
      migrate(); try { applySplit(); } catch {}
      TAB = t; SET_PAGE = sp || null; render();
    }, [FX, tab, setPage, mode]);
  }
  /* long enough for lazy art, videos and the glass layer to ask for what they want */
  await page.waitForTimeout(mode === 'intro' ? 6500 : 4500);
  out[id] = [...seen].sort();
  console.log(id.padEnd(12), out[id].length, 'files');
  await ctx.close();
}

await browser.close();
srv.close();

const all = new Set(Object.values(out).flat());
writeFileSync(join(HERE, 'assets-by-screen.json'), JSON.stringify(out, null, 1));
console.log('\nunion:', all.size, 'distinct files across all screens');
