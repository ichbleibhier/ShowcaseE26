/* A short screen recording of the launch site: scroll, then each interaction (Playwright video,
   software WebGL). Writes docs/launch/shots/walkthrough-<w>.webm. Run: node tools/site/record.mjs */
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
const hero = await p.locator('#heroArt').boundingBox();
await p.mouse.move(hero.x + hero.width * .3, hero.y + hero.height * .5); await p.mouse.down(); await p.mouse.move(hero.x + hero.width * .7, hero.y + hero.height * .5, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(1200);
await go('#slotLog'); await p.click('.tick >> nth=0'); await p.waitForTimeout(1200); await p.click('.tick >> nth=1'); await p.waitForTimeout(1200);
await go('#slotBar'); await p.fill('#target', '315'); await p.waitForTimeout(1500); await p.fill('#target', '135'); await p.waitForTimeout(1500); await p.click('[data-bu=kg]'); await p.waitForTimeout(1500);
await go('#belt-h'); await p.fill('#blt', '35'); await p.waitForTimeout(1200);
await go('#slotWhy', 2200); await p.click('[data-i="1"][data-k="r"][data-d="-1"]'); await p.waitForTimeout(1200);
await go('#screens', 1800); await p.evaluate(() => [...document.querySelectorAll('#deck img')].every(i => i.complete && i.naturalWidth > 0) || new Promise(r => setTimeout(r, 1500))); await p.click('#next'); await p.waitForTimeout(1500); await p.click('#next'); await p.waitForTimeout(1500);
await go('#index', 1200); await p.click('.row >> nth=1'); await p.waitForTimeout(1000); await p.click('.row >> nth=3'); await p.waitForTimeout(1000);
await go('#slotClose'); await p.click('[data-cr=amber]'); await p.click('[data-cu=kg]'); await p.waitForTimeout(1600);
await go('#finale', 5200);
const v = p.video(); await ctx.close(); await rename(await v.path(), `${OUT}/walkthrough-${W}.webm`);
await b.close(); srv.close(); console.log('wrote', `${OUT}/walkthrough-${W}.webm`);
