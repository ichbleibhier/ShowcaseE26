/* LANE FW: 393-wide browser previews of the workout screen's new pieces, written as
   docs/native/features/shots/fw-*.png. Same server as tools/native/preview.mjs (react-native-web,
   CanvasKit for the glass); NOT iPhone screenshots, and every image says so.
   Run:  cd mobile && EXPO_OFFLINE=1 npx expo export --platform web --output-dir .expo-export/web
         node docs/native/features/fw-shots.mjs            (ONLY=fw-bw,... for some) */
import { chromium } from '../../../tests/specs/_e26.mjs';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, unlinkSync, existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const WEB = path.join(ROOT, 'mobile/.expo-export/web');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'docs/native/features/shots'));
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
const clone = (x)=> JSON.parse(JSON.stringify(x));
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const b = await chromium.launch();
async function shot(name, {before, fx = FX, time = '2026-11-17T16:00:00Z', motion = 'reduce'} = {}){
  if(only && !only.includes(name)) return;
  const ctx = await b.newContext({viewport: {width: 393, height: 852}, deviceScaleFactor: 2, reducedMotion: motion});
  await ctx.clock.install({time: new Date(time)}); await ctx.clock.resume();
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  const errs = []; p.on('pageerror', e=> errs.push(e.message));
  await p.route(/workers\.dev/, r=> r.abort());
  await p.addInitScript((fx)=>{ localStorage.setItem('e26.preview.state', JSON.stringify(fx));
    localStorage.setItem('e26.preview.meta', JSON.stringify({dirtyAt:0,lastOkAt:0,lastError:'',attempts:0,localOnly:true})); }, fx);
  await p.goto(URL0 + '/'); await p.waitForTimeout(1500);
  if(before) try{ await before(p); }catch(e){ errs.push('STEP FAILED: ' + String(e.message).split('\n')[0]); }
  await p.evaluate(BANNER); await p.waitForTimeout(300);
  await p.screenshot({path: path.join(OUT, name + '.png')});
  console.log((errs.length ? 'ERR ' : 'ok  ') + name + (errs.length ? '  ' + errs.join(' | ').slice(0, 300) : ''));
  await ctx.close();
}
const start = async p=>{ await p.getByText('Skip', {exact: true}).first().click({timeout: 2500}).catch(()=>{}); await p.waitForTimeout(800); await p.getByTestId('start').click(); await p.getByTestId('w-0-0').waitFor({timeout: 15000}); await p.waitForTimeout(800); };
const click = (id, ms = 900)=> async p=>{ await p.getByTestId(id).first().click(); await p.waitForTimeout(ms); };
const scrollTo = (id)=> async p=>{ await p.getByTestId(id).first().scrollIntoViewIfNeeded(); await p.waitForTimeout(500); };
const seq = (...fns)=> async p=>{ for(const f of fns) await f(p); };
/* Push A, a new weigh-in of 138.4 lb under dips planned at 154.8 (139.8 + a 15 lb belt) */
const FX_BW = (()=>{ const f = clone(FX); f.bodyLog['2026-11-16'] = {w: 138.4, t: '07:30'}; return f; })();
const skip = async p=>{ await p.getByText('Skip', {exact: true}).first().click({timeout: 4000}).catch(()=>{}); await p.waitForTimeout(900); };
const toEnd = async p=>{ await p.mouse.move(200, 500); await p.mouse.wheel(0, 2400); await p.waitForTimeout(700); };
const SHOTS = {
  'fw-gym': {before: async p=>{ await p.getByTestId('start').click(); await p.waitForTimeout(2500); }},
  'fw-bw': {fx: FX_BW, before: seq(start, skip, click('lift-2', 900))},
  'fw-plates': {before: seq(start, skip)},
  'fw-plates-sheet': {before: seq(start, skip, async p=>{ await p.getByText('Plates', {exact: true}).first().click(); await p.waitForTimeout(1200); })},
  'fw-move': {before: seq(start, skip, click('lift-2', 900), toEnd)},
  'fw-add': {before: seq(start, skip, toEnd, async p=>{ await p.getByText('+ Add an exercise', {exact: true}).first().click(); await p.waitForTimeout(900);
    await p.getByLabel('Movement to add').fill('Cable Crossover'); await p.waitForTimeout(900); })},
  'fw-travel': {before: seq(start, skip, toEnd, async p=>{ await p.getByText('Somewhere else today', {exact: true}).first().click(); await p.waitForTimeout(900);
    await p.getByText('Dumbbells only', {exact: true}).first().click(); await p.waitForTimeout(900); })},
  'fw-rest': {before: seq(start, skip, async p=>{ await p.getByTestId('r-0-0').fill('10'); await p.getByTestId('p-0-0').fill('8');
    await p.getByTestId('d-0-0').click(); await p.waitForTimeout(1500); })},
};
for(const [k, v] of Object.entries(SHOTS)) await shot(k, v);
await b.close(); srv.close();
