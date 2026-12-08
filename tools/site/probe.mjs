/* Pixel probe: does a glass render show a box edge against the page black? Screenshots the
   page, finds each render's box, and has probe.py read the pixels in a ring just outside and
   just inside that box. Pass: every ring pixel within 3 of #0a0a0a (the render's own corner
   noise is 1). Run: node tools/site/probe.mjs */
import { chromium } from '../../tests/specs/_e26.mjs';
import { createServer } from 'node:http'; import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process'; import path from 'node:path';
const ROOT = path.resolve(process.env.SITE_ROOT || 'launch'), OUT = process.env.PROBE_OUT || '/tmp/e26probe';
await mkdir(OUT, { recursive: true });
const T = { html: 'text/html', css: 'text/css', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', ttf: 'font/ttf', mp4: 'video/mp4' };
const srv = createServer(async (q, r) => { let u = q.url.split('?')[0]; if (u === '/') u = '/index.html';
  try { const b = await readFile(path.join(ROOT, u)); r.writeHead(200, { 'content-type': T[u.split('.').pop()] || 'x' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
const br = await chromium.launch(); let bad = 0;
for (const w of [1440, 393]) {
  const p = await (await br.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 })).newPage();
  await p.goto(`http://localhost:${srv.address().port}/`, { waitUntil: 'load' });
  await p.waitForTimeout(3500); /* the loop is on by now */
  for (const sel of ['#heroArt', '#featImg']) {
    await p.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center' }), sel);
    await p.evaluate(() => document.querySelectorAll('.pre').forEach(e => e.classList.add('in')));
    await p.waitForTimeout(900);
    /* only the render: hide text and the header so they cannot be mistaken for an edge */
    await p.addStyleTag({ content: '.top,.hero-copy,.index,section header,.skip{visibility:hidden!important}section{border-color:transparent!important}' });
    const box = await p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }, sel);
    const f = `${OUT}/${sel.slice(1)}-${w}.png`; await p.screenshot({ path: f });
    const r = spawnSync('python3', ['-I', 'tools/site/probe.py', f, ...box, `${sel} @${w}`], { encoding: 'utf8' });
    process.stdout.write(r.stdout); if (r.status) bad++;
  }
}
await br.close(); srv.close(); process.exit(bad ? 1 : 0);
