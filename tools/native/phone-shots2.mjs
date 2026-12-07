/* (lane V2: same server as preview.mjs, but 390x844 and the screens of lane V2, written as <screen>-phone.png)
   BROWSER PREVIEWS OF THE NATIVE CODE (react-native-web), for design review only.
   These are NOT native screenshots: fonts, video, blur and shaders render through the
   browser, not iOS. Every image carries a banner saying so.

   Run:  cd mobile && EXPO_OFFLINE=1 npx expo export --platform web --output-dir .expo-export/web
         node tools/native/preview.mjs [out-dir]            (default review/native-previews) */
import { chromium } from '../../tests/specs/_e26.mjs';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, unlinkSync, existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const WEB = path.join(ROOT, 'mobile/.expo-export/web');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'docs/native/look'));
const FX = JSON.parse(readFileSync(path.join(ROOT, 'tests/fixtures/state-2026-11-17.json'), 'utf8'));
mkdirSync(OUT, {recursive: true});
const TYPES = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.webp':'image/webp',
  '.mp4':'video/mp4', '.ttf':'font/ttf', '.json':'application/json', '.wasm':'application/wasm'};
/* SKIA IN THE BROWSER. The live glass draws with Skia; on the web that is CanvasKit (Skia
   compiled to WebAssembly: the same drawing code as the phone, run on the computer's GPU by
   WebGL). It has to be loaded before the app starts, so the page is served with the app's
   scripts held back until CanvasKit is in. Without it the app shows the plain word. */
const CK = path.join(ROOT, 'mobile/node_modules/canvaskit-wasm/bin/full');
function page(){
  const html = readFileSync(path.join(WEB, 'index.html'), 'utf8');
  const srcs = [...html.matchAll(/<script src="([^"]+)" defer><\/script>/g)].map(m=> m[1]);
  const boot = `<script src="/__ck/canvaskit.js"></script><script>CanvasKitInit({locateFile: f=> '/__ck/' + f}).then(ck=>{
    globalThis.CanvasKit = ck; (function next(i){ if(i >= ${JSON.stringify(srcs)}.length) return;
      const s = document.createElement('script'); s.src = ${JSON.stringify(srcs)}[i]; s.onload = ()=> next(i + 1); document.body.appendChild(s); })(0); });</script>`;
  return html.replace(/<script src="[^"]+" defer><\/script>/g, '').replace('</body>', boot + '</body>');
}
const srv = createServer((q, r)=>{
  const u = decodeURIComponent(q.url.split('?')[0]);
  if(u.startsWith('/__ck/')){ const f = path.join(CK, path.basename(u)); r.writeHead(200, {'Content-Type': TYPES[path.extname(f)]}); return r.end(readFileSync(f)); }
  let f = path.join(WEB, u);
  if(!existsSync(f) || statSync(f).isDirectory()){ r.writeHead(200, {'Content-Type': 'text/html'}); return r.end(page()); }
  r.writeHead(200, {'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream'}); r.end(readFileSync(f));
}).listen(0);
const URL0 = 'http://127.0.0.1:' + srv.address().port;


const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const b = await chromium.launch();
const FEED = JSON.parse(readFileSync(path.join(ROOT, 'tests/fixtures/research-feed.json'), 'utf8'));
async function shot(name, {state = true, before, time = '2026-12-06T16:00:00Z', second = true} = {}){
  if(only && !only.includes(name)) return;
  const ctx = await b.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 2, reducedMotion: 'reduce'});
  await ctx.clock.install({time: new Date(time)}); await ctx.clock.resume();
  const p = await ctx.newPage(); p.setDefaultTimeout(6000);
  const errs = []; p.on('pageerror', e=> errs.push(e.message));
  await p.route(/workers\.dev/, r=> r.fulfill({status: 200, contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: JSON.stringify(FEED)}));
  await p.addInitScript(([fx, st])=>{ if(st){ localStorage.setItem('e26.preview.state', JSON.stringify(fx));
    localStorage.setItem('e26.preview.meta', JSON.stringify({dirtyAt:0,lastOkAt:0,lastError:'',attempts:0,localOnly:true})); } }, [FX, state]);
  await p.goto(URL0 + '/'); await p.waitForTimeout(1500);
  if(before) try{ await before(p); }catch(e){ errs.push('STEP FAILED: ' + String(e.message).split('\n')[0]); }
  await p.waitForTimeout(500);
  await p.screenshot({path: path.join(OUT, name + '-phone.png')});
  if(second){ await p.mouse.move(200, 500); await p.mouse.wheel(0, 760); await p.waitForTimeout(600); await p.screenshot({path: path.join(OUT, name + '-phone-2.png')}); }
  console.log((errs.length ? 'ERR ' : 'ok  ') + name + (errs.length ? '  ' + errs.join(' | ').slice(0, 200) : ''));
  await ctx.close();
}
const tab = label=> async p=>{ await p.getByRole('tab', {name: label}).or(p.getByText(label, {exact: true})).first().click(); await p.waitForTimeout(1500); };
const BT = {time: '2026-11-17T16:00:00Z'};
await shot('history', {before: tab('History')});
await shot('session', {before: async p=>{ await tab('History')(p); await p.locator('[data-testid^="history-row-"]').first().click(); await p.waitForTimeout(1500); }});
await shot('body', {...BT, before: tab('Body')});
await shot('plan', {...BT, before: tab('Plan')});
await shot('research', {before: async p=>{ await tab('Research')(p); await p.waitForTimeout(1500); }});
await shot('records', {before: async p=>{ await tab('History')(p); await p.getByTestId('open-records').click(); await p.waitForTimeout(1500); }});
const accounts = async p=>{};
await shot('onboarding', {state: false, second: false, before: async p=>{ await p.getByText('Create an account', {exact: true}).first().click(); await p.waitForTimeout(500); await p.getByText('Create', {exact: true}).first().click(); await p.waitForTimeout(1500); await p.getByTestId('made-continue').click(); await p.waitForTimeout(1500); }});
await b.close(); srv.close();
