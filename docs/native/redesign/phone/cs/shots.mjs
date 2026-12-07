/* BROWSER PREVIEWS of the "Share with a coach" sheet (lane CS). Not iPhone screenshots: blur and fonts come from the browser.
   The account service is a Playwright route stub: no real network. Run after
   `cd mobile && EXPO_OFFLINE=1 npx expo export --platform web --output-dir .expo-export/web`:
   node docs/native/redesign/phone/cs/shots.mjs */
import { chromium } from '../../../../../tests/specs/_e26.mjs';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../../../..');
const WEB = path.join(ROOT, 'mobile/.expo-export/web');
const OUT = path.dirname(new URL(import.meta.url).pathname);
const FX = JSON.parse(readFileSync(path.join(ROOT, 'tests/fixtures/state-2026-11-17.json'), 'utf8'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.ttf': 'font/ttf', '.otf': 'font/otf', '.json': 'application/json' };
const srv = createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]); let f = path.join(WEB, u);
  if (!existsSync(f) || statSync(f).isDirectory()) f = path.join(WEB, 'index.html');
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f));
}).listen(0);
const URL0 = 'http://127.0.0.1:' + srv.address().port;
const BANNER = `(()=>{const b=document.createElement('div');b.textContent='BROWSER PREVIEW, not an iPhone screenshot';Object.assign(b.style,{position:'fixed',left:0,right:0,bottom:0,zIndex:99999,font:'600 11px system-ui',color:'#0a0a0a',background:'#E8C547',textAlign:'center',padding:'3px 0',pointerEvents:'none'});document.body.appendChild(b);})()`;
const CRED = { id: 'E26-AB12-CD34', key: 'a'.repeat(40) };
const day = 864e5, now = new Date('2026-12-06T16:00:00Z').getTime();
const live = [{ token: 'a'.repeat(32), at: now - day, expiresAt: now + 29 * day, label: '' }, { token: 'b'.repeat(32), at: now - 9 * day, expiresAt: now + 5 * day, label: '' }];
const b = await chromium.launch();
async function shot(name, { cred = true, stub, before, scrollDown } = {}) {
  const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  await ctx.clock.install({ time: new Date('2026-12-06T16:00:00Z') }); await ctx.clock.resume();   // the same pinned day as tools/native/preview.mjs
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  await p.route(/workers\.dev/, stub || (r => r.abort()));
  await p.addInitScript(([fx, c, cr]) => {
    localStorage.setItem('e26.preview.state', JSON.stringify(fx));
    localStorage.setItem('e26.preview.meta', JSON.stringify({ dirtyAt: 0, lastOkAt: 0, lastError: '', attempts: 0, localOnly: !c }));
    if (c) sessionStorage.setItem('e26.preview.cred', JSON.stringify(cr));
  }, [FX, cred, CRED]);
  await p.goto(URL0 + '/'); await p.waitForTimeout(1500);
  await p.getByTestId('open-settings').click(); await p.waitForTimeout(1200);
  await p.getByTestId('open-share').click(); await p.waitForTimeout(1200);
  if (before) await before(p);
  await p.evaluate(BANNER); await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(OUT, name + '.png') });
  console.log('ok ' + name); await ctx.close();
}
const json = (status, body) => r => r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
const ok = (r) => {
  const q = r.request();
  if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
  if (q.method() === 'POST') return json(201, { token: 'c'.repeat(32), expiresAt: now + 30 * day, days: 30 })(r);
  return json(200, { shares: live })(r);
};
await shot('1-signed-out', { cred: false });
await shot('2-defaults', { stub: json(200, { shares: [] }) });
await shot('3-live-links', { stub: ok, before: async p => { await p.getByTestId('share-live-0').scrollIntoViewIfNeeded(); await p.waitForTimeout(400); } });
await shot('4-offline', { stub: r => r.abort() });
await shot('5-server-error', { stub: json(500, { error: 'x' }) });
await b.close(); srv.close();
