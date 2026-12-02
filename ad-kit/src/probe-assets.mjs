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
import { chromium, REPO } from '../../tests/specs/_e26.mjs';
import { SCREENS } from './scenarios.mjs';
import { researchCache } from './inline.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
/* The sample lifter the kit actually runs on, not the repository's test fixture: a
   different state reaches different screens and asks for different art. */
const LIFTER = JSON.parse(readFileSync(join(HERE, '..', 'fixture', 'lifter.json'), 'utf8'));
const FX = LIFTER.state;
const RESEARCH = JSON.stringify(researchCache());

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

/* Taken from the scenarios rather than listed twice. A screen's tab is the one fact
   that decides which art it asks for, and keeping a second copy of it here is how
   09-glossary came to be probed on Research after it had moved to Body. */
const out = {};
const browser = await chromium.launch();

for (const scr of SCREENS) {
  const id = scr.id, tab = scr.tab, setPage = null;
  const mode = id === '12-intro' ? 'intro' : (id === '02-workout' ? 'live' : null);
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 },
    deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const seen = new Set();
  page.on('request', r => {
    const u = r.url();
    if (u.startsWith(BASE)) seen.add(decodeURIComponent(u.slice(BASE.length).split('?')[0]));
  });
  page.on('dialog', d => d.accept());
  await page.addInitScript(({ research }) => {
    localStorage.clear();
    localStorage.setItem('e26.account', JSON.stringify(
      { id: 'E26-7K4Q-2M18', key: 'k'.repeat(32), name: 'Fer', createdAt: 1, cloud: false, ns: '' }));
    localStorage.setItem('e26.ns0', 'E26-7K4Q-2M18');
    /* the snapshot, so Research draws its papers instead of its "try again" state */
    localStorage.setItem('e26.research.v1', research);
  }, { research: RESEARCH });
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
