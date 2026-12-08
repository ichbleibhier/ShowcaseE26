/* Page weight and frame time for the launch site with the 3D stage on. Software WebGL
   (SwiftShader) with a 4x CPU throttle: a pessimistic stand-in, not a phone. Run:
   node tools/site/perf.mjs */
import { chromium } from '../../tests/specs/_e26.mjs';
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { gzipSync } from 'node:zlib'; import path from 'node:path';
const R = path.resolve(process.env.SITE_ROOT || 'launch');
const T = { html: 'text/html', css: 'text/css', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', ttf: 'font/ttf', mp4: 'video/mp4' };
const s = createServer(async (q, r) => { let u = q.url.split('?')[0]; if (u === '/') u = '/index.html';
  try { let b = await readFile(path.join(R, u)); const e = u.split('.').pop(), z = ['html', 'css', 'js'].includes(e); if (z) b = gzipSync(b);
    r.writeHead(200, { 'content-type': T[e] || 'x', ...(z ? { 'content-encoding': 'gzip' } : {}) }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [w, h] of [[393, 852], [1440, 900]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } }); const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p); let bytes = 0; const files = [];
  p.on('response', async r => { try { const n = (await r.body()).length; bytes += n; files.push([n, r.url().split('/').slice(3).join('/')]); } catch {} });
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'load' });
  const firstPaint = Math.round(bytes / 1024);
  await p.waitForTimeout(4500);
  const live = await p.evaluate(() => document.documentElement.classList.contains('live3d'));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const run = async (name, fn) => {
    await p.evaluate(fn); await p.waitForTimeout(600);
    const ft = await p.evaluate(() => new Promise(res => { const d = []; let l = performance.now(), n = 0; (function f(t) { d.push(t - l); l = t; if (++n < 120) requestAnimationFrame(f); else { d.shift(); d.sort((a, b) => a - b); res({ median: +d[d.length >> 1].toFixed(1), p95: +d[Math.floor(d.length * .95)].toFixed(1), n: d.length }); } })(l); }));
    return `${name}: median ${ft.median} ms, p95 ${ft.p95} ms`;
  };
  console.log(`--- ${w}px, stage live: ${live}`);
  console.log(await run('hero (atom turning)', () => scrollTo(0, 0)));
  console.log(await run('log slot (plate)', () => document.getElementById('slotLog').scrollIntoView({ block: 'center' })));
  console.log(await run('bar slot (plates)', () => document.getElementById('slotBar').scrollIntoView({ block: 'center' })));
  console.log(await run('close slot (configurator)', () => document.getElementById('slotClose').scrollIntoView({ block: 'center' })));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  console.log(`transfer before scrolling: ${firstPaint} KB at load, ${Math.round(bytes / 1024)} KB with the stage (gzip for text)`);
  files.sort((a, b) => b[0] - a[0]); console.log('largest:', files.slice(0, 4).map(x => Math.round(x[0] / 1024) + ' KB ' + x[1]).join('; '));
  await ctx.close();
}
await b.close(); s.close();
