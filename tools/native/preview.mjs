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
const srv = createServer((q, r)=>{
  let f = path.join(WEB, decodeURIComponent(q.url.split('?')[0]));
  if(!existsSync(f) || statSync(f).isDirectory()) f = path.join(WEB, 'index.html');
  r.writeHead(200, {'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream'}); r.end(readFileSync(f));
}).listen(0);
const URL0 = 'http://127.0.0.1:' + srv.address().port;

const BANNER = `(()=>{const b=document.createElement('div');b.textContent='BROWSER PREVIEW of the native code \\u2014 not an iPhone screenshot';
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
await shot('welcome', {state: false});
await shot('today');
await shot('plan', {path: '/plan'});
await shot('history', {path: '/history'});
await shot('settings', {path: '/settings'});
await shot('workout', {before: async p=>{ await p.getByTestId('start').click(); await p.waitForTimeout(1200); }});
/* a set logged heavier than ever: the WEIGHT PR badge and the rest window appear */
await shot('workout-logged', {before: async p=>{
  await p.getByTestId('start').click(); await p.waitForTimeout(1200);
  await p.getByTestId('warm-0-0').click();
  await p.getByTestId('w-0-0').fill('200'); await p.getByTestId('r-0-0').fill('8'); await p.getByTestId('p-0-0').fill('8');
  await p.getByTestId('d-0-0').click(); await p.waitForTimeout(4200);
}});
for(const extra of (process.env.EXTRA || '').split(',').filter(Boolean)) await shot(extra.replace(/\W+/g, '-'), {path: '/' + extra});
await b.close(); srv.close();
