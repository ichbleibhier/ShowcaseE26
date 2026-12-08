/* Screenshots of the launch site (393 and 1440 wide, 2x) into docs/launch/shots/. */
import { chromium } from '../../tests/specs/_e26.mjs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
const ROOT = path.resolve(process.env.SITE_ROOT || 'launch');
const T = { html: 'text/html', css: 'text/css', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', ttf: 'font/ttf', mp4: 'video/mp4', xml: 'application/xml', txt: 'text/plain' };
const srv = createServer(async (q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
  try { const b = await readFile(path.join(ROOT, u)); r.writeHead(200, { 'content-type': T[u.split('.').pop()] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
const port = srv.address().port, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const out = 'docs/launch/shots';
for (const [w, h] of [[393, 852], [1440, 900]]) {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  p.on('console', () => {});
  await p.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await p.waitForTimeout(5000);
  await p.screenshot({ path: `${out}/hero-${w}.png` });
  for (const id of ['log', 'bar', 'why', 'features', 'screens', 'close-h', 'finale']) {
    await p.evaluate(i => { document.querySelectorAll('.pre').forEach(e => e.classList.add('in')); document.getElementById(i).scrollIntoView(); }, id);
    await p.waitForTimeout(id === 'finale' ? 4500 : 1800); await p.screenshot({ path: `${out}/${id}-${w}.png` });
  }
  console.log(w, 'errors (GL driver notes ignored):', errs.filter(e => !/GL Driver|ReadPixels/.test(e)));
}
await b.close(); srv.close();
