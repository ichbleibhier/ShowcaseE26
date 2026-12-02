/* Does a kit screen show what the running app shows?

   The kit pages inline the app, so "the numbers are the app's own" is true by
   construction — the app's functions compute them at display time from the fixture,
   nothing is copied into a template. Being true by construction is not the same as
   being checked, so this checks it.

   It boots the REAL app over HTTP, straight out of the repository, and drives it with
   the SAME harness the kit pages carry: same fixture, same frozen clock, same seeded
   random, same scripted steps. Then it seeks both to the still frame and compares

     every number on screen   — as a multiset of the numeric tokens in the rendered
                                text, so a figure computed differently shows up
     the pixels               — a count of differing pixels between the two
                                screenshots, which also covers layout, colour and font

   A difference in the numbers means the kit is not showing what the app computes. A
   difference in the pixels usually means an asset did not inline; some drift is
   expected where art decodes at a different moment.

   Run: node ad-kit/src/parity.mjs [screen-id ...]
*/
import { chromium, REPO } from '../../tests/specs/_e26.mjs';
import { SCREENS } from './scenarios.mjs';
import { harnessScript } from './harness.mjs';
import { researchCache } from './inline.mjs';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const HERE = dirname(fileURLToPath(import.meta.url));
const KIT = join(HERE, '..');
const OUT = join(KIT, '.parity');
mkdirSync(OUT, { recursive: true });

const LIFTER = JSON.parse(readFileSync(join(KIT, 'fixture/lifter.json'), 'utf8'));
const FIXTURE = LIFTER.state, EPOCH = LIFTER.now;
const RESEARCH = JSON.stringify(researchCache());

const MIME = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
  '.json':'application/json', '.webp':'image/webp', '.png':'image/png', '.mp4':'video/mp4',
  '.webm':'video/webm', '.avif':'image/avif', '.ttf':'font/ttf', '.svg':'image/svg+xml',
  '.mp3':'audio/mpeg', '.woff2':'font/woff2', '.webmanifest':'application/manifest+json',
  '.rays':'application/octet-stream' };

const srv = createServer(async (q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  /* The type comes from the resolved file, not from the URL: "/" has no extension, so
     reading it off the URL served the app as application/octet-stream and Chromium
     offered to download it instead of rendering it. */
  const file = join(REPO, normalize(u === '/' ? '/index.html' : u));
  try {
    const bytes = await readFile(file);
    r.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    r.end(bytes);
  } catch { r.writeHead(404); r.end('no'); }
});
await new Promise(ok => srv.listen(0, ok));
const BASE = 'http://127.0.0.1:' + srv.address().port + '/';

/* Numbers as the reader sees them, not as the DOM stores them. */
const NUMBERS = () => {
  const text = (document.getElementById('app') || document.body).innerText || '';
  return (text.match(/\d+(?:[.,]\d+)*/g) || []);
};

const want = process.argv.slice(2);
const list = SCREENS.filter(s => !want.length || want.includes(s.id));
const browser = await chromium.launch();
let bad = 0;

for (const s of list) {
  const dir = join(KIT, 'screens', s.id);
  const recFile = join(dir, 'record.json');
  if (!existsSync(recFile)) { console.log(`--   ${s.id.padEnd(12)} not recorded yet`); continue; }
  const stillAt = JSON.parse(readFileSync(recFile, 'utf8')).stillAt;

  const ctxOpts = { viewport: { width: 393, height: 852 }, deviceScaleFactor: 3,
    isMobile: true, hasTouch: true, reducedMotion: 'no-preference' };

  /* ---- the real app, over HTTP, driven by the kit's own harness ---- */
  const live = await browser.newContext(ctxOpts);
  const lp = await live.newPage();
  await lp.addInitScript(({ research }) => {
    localStorage.clear();
    localStorage.setItem('e26.account', JSON.stringify(
      { id: 'E26-7K4Q-2M18', key: 'k'.repeat(32), name: 'Fer', createdAt: 1, cloud: false, ns: '' }));
    localStorage.setItem('e26.ns0', 'E26-7K4Q-2M18');
    localStorage.setItem('e26.research.v1', research);
  }, { research: RESEARCH });
  await lp.goto(BASE, { waitUntil: 'load' });
  await lp.waitForFunction(() => typeof S !== 'undefined' && !!S, null, { timeout: 30000 });
  const tag = harnessScript({
    fixture: FIXTURE, epoch: EPOCH, duration: s.duration, screenId: s.id,
    scenarioSrc: (s.setup ? `var __setup = function(){${s.setup}};` : 'var __setup = null;')
      + `var __steps = (function(){${s.scenario}})();`
      + `if(__setup) __steps.setup = __setup;`
      + `return __steps;`,
  });
  await lp.addScriptTag({ content: tag.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, '') });
  await lp.waitForFunction(() => document.documentElement.getAttribute('data-adkit-ready') === '1',
    null, { timeout: 60000 });
  await lp.evaluate(async t => { window.seek(t); await window.__adkitSettle(); }, stillAt);
  const liveNums = await lp.evaluate(NUMBERS);
  await lp.screenshot({ path: join(OUT, s.id + '-live.png') });
  await live.close();

  /* ---- the kit page ---- */
  const kit = await browser.newContext(ctxOpts);
  await kit.route('**/*', r => /^(file|data|blob):/.test(r.request().url()) ? r.continue() : r.abort());
  const kp = await kit.newPage();
  await kp.goto('file://' + join(dir, 'index.html'), { waitUntil: 'load' });
  await kp.waitForFunction(() => document.documentElement.getAttribute('data-adkit-ready') === '1',
    null, { timeout: 60000 });
  await kp.evaluate(async t => { window.seek(t); await window.__adkitSettle(); }, stillAt);
  const kitNums = await kp.evaluate(NUMBERS);
  await kp.screenshot({ path: join(OUT, s.id + '-kit.png') });
  await kit.close();

  /* ---- compare ---- */
  const sort = a => [...a].sort();
  const same = JSON.stringify(sort(liveNums)) === JSON.stringify(sort(kitNums));
  const onlyLive = liveNums.filter(n => !kitNums.includes(n)).slice(0, 6);
  const onlyKit = kitNums.filter(n => !liveNums.includes(n)).slice(0, 6);

  let px = 'n/a';
  try {
    execFileSync('compare', ['-metric', 'AE', join(OUT, s.id + '-live.png'),
      join(OUT, s.id + '-kit.png'), join(OUT, s.id + '-diff.png')], { stdio: 'pipe' });
    px = '0';
  } catch (e) { px = String(e.stderr || '').trim().split(/\s+/)[0] || '?'; }
  const total = 1179 * 2556;
  /* ImageMagick reports a large count in scientific notation, which the old digits-only
     test fell through, printing "1.59118e+06" where a percentage belongs. */
  const n = Number(px);
  const pct = Number.isFinite(n) ? (100 * n / total).toFixed(2) + '%' : px;

  const ok = same;
  if (!ok) bad++;
  /* The numbers are the check. The pixel figure is reported beside them because it
     catches an asset that did not inline, but a difference there is not by itself a
     fault: the glass heroes turn continuously, and the kit page and the live app can
     hold the same screen with that turn at a different angle. Layout, type and colour
     show up in the same measure, which is why it is printed rather than dropped. */
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${s.id.padEnd(12)} still@${(+stillAt).toFixed(1)}s` +
    `  numbers ${String(kitNums.length).padStart(3)} ${same ? 'identical' : 'DIFFER'}` +
    `  pixels ${pct}`);
  if (!same) {
    console.log('       only in the running app:', onlyLive.join(' ') || '(none)');
    console.log('       only in the kit page:   ', onlyKit.join(' ') || '(none)');
  }
}
await browser.close();
srv.close();
console.log(bad ? `\n${bad} of ${list.length} screens differ` : `\nall ${list.length} screens match the running app`);
