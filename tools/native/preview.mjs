/* BROWSER PREVIEWS OF THE NATIVE CODE (react-native-web), for design review only.
   These are NOT native screenshots: fonts, video, blur and shaders render through the
   browser, not iOS. Every image carries a banner saying so.

   Run:  cd mobile && EXPO_OFFLINE=1 npx expo export --platform web --output-dir .expo-export/web
         node tools/native/preview.mjs [out-dir]            (default review/native-previews) */
import { chromium } from '../../tests/specs/_e26.mjs';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const WEB = path.join(ROOT, 'mobile/.expo-export/web');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'review/native-previews'));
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

const BANNER = `(()=>{const b=document.createElement('div');b.textContent='BROWSER PREVIEW, not an iPhone screenshot';
Object.assign(b.style,{position:'fixed',left:0,right:0,bottom:0,zIndex:99999,font:'600 11px system-ui',color:'#0a0a0a',background:'#E8C547',
textAlign:'center',padding:'3px 0',pointerEvents:'none'});document.body.appendChild(b);})()`;

const shots = process.env.ONLY ? process.env.ONLY.split(',') : null;
const b = await chromium.launch();
async function shot(name, {state = true, path: route = '/', before} = {}){
  if(shots && !shots.includes(name)) return;
  const ctx = await b.newContext({viewport: {width: 393, height: 852}, deviceScaleFactor: 2, reducedMotion: 'reduce'});
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e=> errs.push(e.message));
  await p.route(/workers\.dev/, r=> r.abort());
  await p.addInitScript(([fx, st])=>{
    if(st){ localStorage.setItem('e26.preview.state', JSON.stringify(fx));
      localStorage.setItem('e26.preview.meta', JSON.stringify({dirtyAt:0,lastOkAt:0,lastError:'',attempts:0,localOnly:true})); }
  }, [FX, state]);
  await p.goto(URL0 + route);
  await p.waitForTimeout(1500);
  if(before) await before(p);
  await p.evaluate(BANNER);
  await p.waitForTimeout(300);
  await p.screenshot({path: path.join(OUT, name + '.png')});
  console.log((errs.length ? 'ERR ' : 'ok  ') + name + (errs.length ? '  ' + errs.join(' | ').slice(0, 200) : ''));
  await ctx.close();
}
/* A deep link lands on Today: the tabs are guarded until the stored data is in, and the
   router sends an early arrival to the first screen. So a tab is reached as a person
   reaches it, by tapping it. */
const tab = (label)=> async p=>{ await p.getByRole('tab', {name: label}).or(p.getByText(label, {exact: true})).first().click(); await p.waitForTimeout(1500); };
await shot('welcome', {state: false});
await shot('today');
await shot('plan', {before: tab('Plan')});
await shot('history', {before: tab('History')});
await shot('settings', {before: tab('Settings')});
/* The live glass under a finger: a drag across the torus turns it (Reduce Motion is on, so
   nothing else moves it). Whether a swipe beside it still scrolls the list is a question
   for the phone: the browser scrolls by its own rules, not iOS's. */
await shot('history-dragged', {before: async p=>{
  await tab('History')(p);
  const box = await p.locator('canvas').nth(1).boundingBox();
  const before = await p.screenshot({clip: box});
  await p.waitForTimeout(500);
  const control = await p.screenshot({clip: box});
  console.log('    glass still when untouched: ' + before.equals(control));
  /* where the ring is: the app's own placement for this band */
  const {live3dPlace} = await import(path.join(ROOT, 'mobile/src/ui/glass/glass.generated.ts'));
  const {heroBand} = await import(path.join(ROOT, 'mobile/src/ui/glass/figure.ts'));
  const hb = heroBand('history', box.width);
  const pl = live3dPlace('history', {left: 0, top: 0, width: box.width, height: hb, bottom: hb});
  const x = box.x + pl.x, y = box.y + pl.y;
  await p.mouse.move(x - 40, y); await p.mouse.down();
  for(let i = 1; i <= 12; i++){ await p.mouse.move(x - 40 + i * 8, y + i * 3); await p.waitForTimeout(16); }
  await p.waitForTimeout(200); await p.mouse.up(); await p.waitForTimeout(400);
  const after = await p.screenshot({clip: box});
  console.log('    glass changed under the drag: ' + !before.equals(after));
}});
await shot('workout', {before: async p=>{ await p.getByTestId('start').click(); await p.waitForTimeout(1200); }});
/* a set logged heavier than ever: the WEIGHT PR badge and the rest window appear */
await shot('workout-logged', {before: async p=>{
  await p.getByTestId('start').click(); await p.waitForTimeout(1200);
  await p.getByTestId('warm-0-0').click();
  await p.getByTestId('w-0-0').fill('200'); await p.getByTestId('r-0-0').fill('8'); await p.getByTestId('p-0-0').fill('8');
  await p.getByTestId('d-0-0').click(); await p.waitForTimeout(4200);
}});

/* Screens added since R19 (review entry R20). Same fixture, same banner. */
const logSet = async p=>{
  await p.getByTestId('start').click(); await p.waitForTimeout(1200);
  await p.getByTestId('w-0-0').fill('200'); await p.getByTestId('r-0-0').fill('8'); await p.getByTestId('p-0-0').fill('8');
  await p.getByTestId('d-0-0').click(); await p.waitForTimeout(800);
};
const finish = async p=>{ await logSet(p); await p.getByTestId('finish').scrollIntoViewIfNeeded(); await p.getByTestId('finish').click(); await p.waitForTimeout(1800); };
const scrollTo = (id)=> async p=>{ await p.getByTestId(id).first().scrollIntoViewIfNeeded(); await p.waitForTimeout(500); };
await shot('finished', {before: finish});
await shot('finished-more', {before: async p=>{ await finish(p); await p.mouse.move(200, 400); await p.mouse.wheel(0, 700); await p.waitForTimeout(500); }});
await shot('records', {before: async p=>{ await tab('History')(p); await p.getByTestId('open-records').click(); await p.waitForTimeout(1500); }});
await shot('today-cycle', {before: scrollTo('cycle-strip')});
await shot('settings-units', {before: async p=>{ await tab('Settings')(p); await scrollTo('units-line')(p); }});
await shot('settings-report', {before: async p=>{ await tab('Settings')(p); await p.getByText('Report a problem').first().scrollIntoViewIfNeeded(); await p.waitForTimeout(500); }});
await shot('history-graded', {before: async p=>{ await finish(p); await p.getByText('Done', {exact: true}).first().click().catch(()=>{}); await p.waitForTimeout(800); await tab('History')(p); }});
for(const extra of (process.env.EXTRA || '').split(',').filter(Boolean)) await shot(extra.replace(/\W+/g, '-'), {path: '/' + extra});
await b.close(); srv.close();
