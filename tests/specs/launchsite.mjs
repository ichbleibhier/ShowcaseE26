/* THE LAUNCH SITE (lane LS, decision 24). Builds site-dist/ with tools/site/build.mjs, serves
   it, and checks the root page, the app under /app/ and its service worker scope, that no
   request leaves for a host that is not listed, and that nothing logs a console error. */
import { chromium } from './_e26.mjs';
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { REPO } from './_e26.mjs';
let bad = 0;
const ck = (n, c, x) => { console.log((c ? '  ok  ' : '  BROKEN  ') + n + (c ? '' : ' :: ' + (x || ''))); if (!c) bad++; };
const b = spawnSync('node', ['tools/site/build.mjs'], { cwd: REPO, encoding: 'utf8' });
ck('site-dist builds', b.status === 0, (b.stderr || '').slice(-300));
const ROOT = path.join(REPO, 'site-dist');
const T = { html: 'text/html', css: 'text/css', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', ttf: 'font/ttf', mp4: 'video/mp4', xml: 'application/xml', txt: 'text/plain', webmanifest: 'application/manifest+json', json: 'application/json' };
const srv = createServer(async (q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
  try { const buf = await readFile(path.join(ROOT, u)); r.writeHead(200, { 'content-type': T[u.split('.').pop()] || 'application/octet-stream' }); r.end(buf); }
  catch { r.writeHead(404); r.end('no'); } }).listen(0);
const base = `http://localhost:${srv.address().port}`;
/* Hosts the page itself may contact. The root page: none. The app: its own Workers, which it
   already contacts from github.io today, listed here so a new one cannot slip in. */
const APP_HOSTS = new Set(['localhost']);
/* fonts.googleapis.com: the app's own index.html asks for it today (not this lane's file; noted for the lead) */
const ALLOWED_APP = (process.env.E26_APP_HOSTS || 'fonts.googleapis.com').split(',').filter(Boolean);
const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function visit(url, allow, wait) {
  const ctx = await br.newContext({ viewport: { width: 393, height: 852 } }); const p = await ctx.newPage();
  const errs = [], hosts = new Set(), bad404 = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  p.on('response', r => { if (new URL(r.url()).host.startsWith('localhost') && r.status() >= 400) bad404.push(r.status() + ' ' + r.url()); });
  await p.route(/^https?:/, r => { const h = new URL(r.request().url()).hostname; hosts.add(h); if (h === 'localhost') return r.continue(); r.abort(); });
  await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(wait || 1200);
  return { p, ctx, errs, hosts, bad404 };
}
console.log('1 - THE ROOT PAGE');
{
  const v = await visit(base + '/');
  ck('title names the product', /Element 26/.test(await v.p.title()));
  ck('one h1', await v.p.locator('h1').count() === 1);
  const hrefs = await v.p.$$eval('a.btn.main', a => a.map(x => x.href));
  ck('the call to action opens the web app', hrefs.length >= 1 && hrefs.every(h => h === 'https://getelement26.com/app/'), hrefs.join());
  ck('iPhone is "coming to the App Store"', /coming to the App Store/.test(await v.p.innerText('main')));
  ck('canonical is the root', (await v.p.getAttribute('link[rel=canonical]', 'href')) === 'https://getelement26.com/');
  ck('no request leaves the site', [...v.hosts].every(h => h === 'localhost'), [...v.hosts].join());
  ck('no failed local requests', v.bad404.length === 0, v.bad404.join('\n'));
  ck('no console errors', v.errs.length === 0, v.errs.join('\n'));
  ck('no horizontal overflow at 393', await v.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), String(await v.p.evaluate(() => document.documentElement.scrollWidth)));
  /* the demos work */
  ck('the rest dock is idle before a set is ticked', /tick a set/.test(await v.p.innerText('#restL')) && await v.p.isDisabled('#ready'));
  ck('the hero line is lowercase', (await v.p.innerText('h1')) === (await v.p.innerText('h1')).toLowerCase());
  await v.p.evaluate(() => document.getElementById('log').scrollIntoView());
  const cream = await v.p.evaluate(() => [...document.querySelectorAll('a,button')].filter(e => { const r = e.getBoundingClientRect(); const bg = getComputedStyle(e).backgroundColor; return r.bottom > 0 && r.top < innerHeight && r.width && bg === 'rgb(235, 230, 220)' && getComputedStyle(e).opacity > .5; }).length);
  ck('at most one cream primary in view (log section)', cream <= 1, String(cream));
  await v.p.fill('#target', '315');
  ck('315 lb: three 45s a side', (await v.p.innerText('#per')).replace(/\s+/g, ' ').includes('45 + 45 + 45'), await v.p.innerText('#per'));
  await v.p.click('[data-bu=kg]');
  ck('kg bar uses 20 kg', await v.p.evaluate(() => +document.getElementById('target').min === 20));
  ck('why: two of three earn a raise', /\+5 lb/.test(await v.p.innerText('#answer')));
  await v.p.click('[data-i="0"][data-k="r"][data-d="-1"]');
  ck('why: lower reps, the raise goes away and says why', /Stay at 105/.test(await v.p.innerText('#answer')) && /Mon 23 Nov/.test(await v.p.innerText('#reason')));
  await v.ctx.close();
}
console.log('1b - A VISITOR WHO ONLY SCROLLS SEES EVERYTHING (no clicks)');
{
  const v = await visit(base + '/', null, 3500);
  const go = async (sel, ms) => { await v.p.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center' }), sel); await v.p.waitForTimeout(ms); };
  ck('there is no WebGL canvas and no 3D library', await v.p.locator('canvas.stage3d').count() === 0 && !(await v.p.evaluate(() => [...document.scripts].some(x => /three|stage/.test(x.src)))));
  await go('#slotLog', 1800);
  ck('the plate loop is playing', await v.p.evaluate(() => { const x = document.getElementById('plateBake'); return !!x.src && x.readyState > 1 && !x.paused; }));
  await go('#logger', 8500);
  ck('log a set: the four rows tick themselves', await v.p.evaluate(() => [...document.querySelectorAll('.tick')].every(t => t.getAttribute('aria-pressed') === 'true')));
  ck('and the rest clock has started', /^\d:\d\d$/.test(await v.p.innerText('#restT')));
  ck('and it says what to do next', /tap a circle/i.test(await v.p.innerText('#logger')));
  await go('.bar-grid', 5500);
  ck('the bar: plates load on by themselves, to 225', await v.p.evaluate(() => document.getElementById('barCanvas').dataset.load) === '45+45' && (await v.p.inputValue('#target')) === '225');
  ck('the bar is drawn from the baked sprites with pixels in it', await v.p.evaluate(() => { const c = document.getElementById('barCanvas'); if (!document.documentElement.classList.contains('baked-bar')) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return n > 2000; }));
  await go('.why-grid', 5500);
  ck('why +5: the sessions fill in and the answer appears by itself', await v.p.evaluate(() => [...document.querySelectorAll('.sess')].every(r => +getComputedStyle(r).opacity === 1) && +getComputedStyle(document.getElementById('answer')).opacity === 1) && /\+5 lb/.test(await v.p.innerText('#answer')));
  await go('.feat', 7500);
  ck('features: the list moves on by itself', (await v.p.getAttribute('.row >> nth=0', 'aria-expanded')) === 'false' && await v.p.evaluate(() => document.querySelectorAll('.row[aria-expanded=true]').length) === 1);
  await go('#slotClose', 6500);
  ck('make it yours: it cycles through plates by itself', (await v.p.getAttribute('#cfgVideo', 'src')) !== 'video/cfg/lb-45-clear.mp4');
  await go('#finale', 4800);
  ck('the logo is the last thing and the ball has landed on it', await v.p.evaluate(() => { const s = [...document.querySelectorAll('main > section')]; const last = s[s.length - 1]; const b = document.getElementById('logoBall'); return last.id === 'finale' && getComputedStyle(b).opacity === '1' && b.style.transform === 'none'; }));
  ck('the logo reads "Element 26" to a screen reader', (await v.p.innerText('#fin-h')).includes('Element 26'));
  ck('no console errors', v.errs.filter(e => !/GL Driver|ReadPixels/.test(e)).length === 0, v.errs.join('\n'));
  ck('no request left the site', [...v.hosts].every(h => h === 'localhost'), [...v.hosts].join());
  ck('every local file loaded', v.bad404.length === 0, v.bad404.join('\n'));
  await v.ctx.close();
}
console.log('1c - TOUCH IS OPTIONAL, LABELLED, AND STOPS THE AUTO-PLAY');
{
  const v = await visit(base + '/', null, 2500);
  const go = async (sel, ms) => { await v.p.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center' }), sel); await v.p.waitForTimeout(ms); };
  const hints = await v.p.$$eval('.hint', h => h.map(x => x.textContent));
  ck('each interactive section says what you can do', hints.length >= 5 && hints.every(t => /your turn|tap|drag/i.test(t)), hints.join(' | '));
  await go('#logger', 1500); await v.p.click('.tick >> nth=2'); await v.p.waitForTimeout(4500);
  const ticks = await v.p.evaluate(() => [...document.querySelectorAll('.tick')].map(t => t.getAttribute('aria-pressed')).join());
  ck('the first touch stops the rows ticking themselves', ticks.split(',')[2] === 'true' && ticks.split(',')[3] === 'false', ticks);
  await go('.bar-grid', 700); await v.p.fill('#target', '315'); await v.p.waitForTimeout(3500);
  ck('dragging the slider stops the bar auto-play and takes over', (await v.p.inputValue('#target')) === '315' && await v.p.evaluate(() => document.getElementById('barCanvas').dataset.load) === '45+45+45');
  await go('.feat', 1500); await v.p.click('.row >> nth=4'); await v.p.waitForTimeout(4500);
  ck('tapping a feature row keeps that row open', (await v.p.getAttribute('.row >> nth=4', 'aria-expanded')) === 'true');
  await go('#slotClose', 1200); await v.p.click('[data-cu=kg]'); await v.p.click('[data-cr=amber]'); await v.p.click('[data-cw="20"]'); await v.p.waitForTimeout(4500);
  ck('choosing a plate stops the cycling and plays that plate', (await v.p.getAttribute('#cfgVideo', 'src')) === 'video/cfg/kg-20-amber.mp4');
  ck('and every loop it can ask for exists', await v.p.evaluate(async () => { const miss = []; for (const u of ['lb', 'kg']) for (const w of (u === 'lb' ? [45, 35, 25, 10, 5, 2.5] : [25, 20, 15, 10, 5, 2.5])) for (const t of ['clear', 'amber', 'cool']) { const r = await fetch(`video/cfg/${u}-${w}-${t}.mp4`, { method: 'HEAD' }); if (!r.ok) miss.push(`${u}-${w}-${t}`); } return miss.length ? miss.join() : 'ok'; }) === 'ok');
  ck('the readout says kg and the size note', /20 kg plate/.test(await v.p.innerText('#cfgOut')) && /450 mm/.test(await v.p.innerText('#cfgOut')), await v.p.innerText('#cfgOut'));
  await v.ctx.close();
  const st = await visit(base + '/?static', null, 2500);
  ck('?static: no loop plays', await st.p.evaluate(() => [...document.querySelectorAll('video')].every(x => x.paused)));
  ck('?static: the finished states are shown (sets ticked, answer visible)', await st.p.evaluate(() => [...document.querySelectorAll('.tick')].every(t => t.getAttribute('aria-pressed') === 'true') && +getComputedStyle(document.getElementById('answer')).opacity === 1));
  await st.p.evaluate(() => document.getElementById('finale').scrollIntoView({ block: 'center' })); await st.p.waitForTimeout(2000);
  ck('?static: the logo still ends it, ball in place', await st.p.evaluate(() => { const b = document.getElementById('logoBall'); return b.getBoundingClientRect().width > 20 && getComputedStyle(b).opacity === '1'; }));
  await st.ctx.close();
}
console.log('2 - REDUCED MOTION KEEPS EVERYTHING');
{
  const ctx = await br.newContext({ reducedMotion: 'reduce', viewport: { width: 393, height: 852 } }); const p = await ctx.newPage();
  await p.route(/^https?:\/\/(?!localhost)/, r => r.abort());
  await p.goto(base + '/'); await p.waitForTimeout(500);
  const hidden = await p.evaluate(() => [...document.querySelectorAll('section header h2')].filter(e => +getComputedStyle(e.closest('header')).opacity < 1).length);
  ck('nothing waits to fade in', hidden === 0, String(hidden));
  ck('no video plays', await p.evaluate(() => [...document.querySelectorAll('video')].every(v => v.paused)));
  await ctx.close();
}
console.log('3 - THE APP UNDER /app/');
{
  const v = await visit(base + '/app/', null, 2500);
  const sw = await v.p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration('/app/'); return r ? r.scope : null; });
  ck('its service worker is scoped to /app/', !!sw && sw.endsWith('/app/'), String(sw));
  const rootReg = await v.p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration('/'); return r ? r.scope : null; });
  ck('and not to the root', !rootReg || rootReg.endsWith('/app/'), String(rootReg));
  ck('the app starts', await v.p.evaluate(() => typeof S !== 'undefined'));
  const extra = [...v.hosts].filter(h => h !== 'localhost' && !ALLOWED_APP.includes(h));
  console.log('     hosts the app tried:', [...v.hosts].join(', ') || '(none)');
  ck('the app only reaches hosts that are listed (E26_APP_HOSTS)', extra.length === 0, extra.join());
  ck('no console errors in the app', v.errs.length === 0, v.errs.join('\n'));
  await v.ctx.close();
}
await br.close(); srv.close();
console.log(bad ? 'BROKEN: ' + bad : 'all good');
process.exit(bad ? 1 : 0);
