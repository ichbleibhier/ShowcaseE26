/* A short screen recording of what a visitor sees who only scrolls (no clicks): Playwright video. Writes docs/launch/shots/walkthrough-<w>.webm. Run: node tools/site/record.mjs */
import { chromium } from '../../tests/specs/_e26.mjs';
import { createServer } from 'node:http'; import { readFile, rename, mkdir } from 'node:fs/promises'; import path from 'node:path';
const ROOT = path.resolve('launch'), OUT = path.resolve('docs/launch/shots'); await mkdir(OUT, { recursive: true });
const T = { html: 'text/html', css: 'text/css', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', ttf: 'font/ttf', mp4: 'video/mp4' };
const srv = createServer(async (q, r) => { let u = q.url.split('?')[0]; if (u === '/') u = '/index.html';
  try { const b = await readFile(path.join(ROOT, u)); r.writeHead(200, { 'content-type': T[u.split('.').pop()] || 'x' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const W = +process.argv[2] || 393, H = W > 800 ? 810 : 852;
const ctx = await b.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: OUT + '/_tmp', size: { width: W, height: H } } });
const p = await ctx.newPage();
await p.goto(`http://localhost:${srv.address().port}/`, { waitUntil: 'load' }); await p.waitForTimeout(4500);
const go = async (sel, ms = 1600) => { await p.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'smooth' }), sel); await p.waitForTimeout(ms); };
/* what a visitor sees who only scrolls: no clicks, no drags. Each stop waits long enough for the section to play itself. */
for (const [sel, ms] of [['#slotLog', 1500], ['#logger', 7500], ['.bar-grid', 5500], ['.why-grid', 5500], ['.feat', 8000], ['#slotClose', 7000], ['#finale', 5500]]) await go(sel, ms);
const v = p.video(); await ctx.close(); await rename(await v.path(), `${OUT}/walkthrough-${W}.webm`);
await b.close(); srv.close(); console.log('wrote', `${OUT}/walkthrough-${W}.webm`);
