/* BROWSER PREVIEWS of the manual plan builder (lane PB). Needs a LOCAL, uncommitted patch that mounts
   <BuildPlanSheet visible/> at the top of mobile/src/app/(tabs)/plan.tsx (plan.tsx is not this lane's file).
   BROWSER PREVIEWS OF THE NATIVE CODE (react-native-web), for design review only.
   These are NOT native screenshots: fonts, video, blur and shaders render through the
   browser, not iOS. Every image carries a banner saying so.

   Run:  cd mobile && EXPO_OFFLINE=1 npx expo export --platform web --output-dir .expo-export/web
         node tools/native/preview.mjs [out-dir]            (default review/native-previews) */
import { chromium } from '/home/user/ShowcaseE26/tests/specs/_e26.mjs';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, unlinkSync, existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('/home/user/ShowcaseE26');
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
async function shot(name, {state = true, path: route = '/', before, motion = 'reduce', fx = FX, setup, local, time = '2026-12-06T16:00:00Z'} = {}){
  if(shots && !shots.includes(name)) return;
  const ctx = await b.newContext({viewport: {width: 393, height: 852}, deviceScaleFactor: 2, reducedMotion: motion});
  await ctx.clock.install({time: new Date(time)}); await ctx.clock.resume();   // the app's own tests pin the clock the same way
  const p = await ctx.newPage(); p.setDefaultTimeout(6000);
  const errs = []; p.on('pageerror', e=> errs.push(e.message)); p.on('console', m=>{ if(process.env.DEBUG) console.log('   console', m.type(), m.text().slice(0, 300)); if(m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.route(/workers\.dev/, r=> r.abort());
  if(setup) await setup(p);
  if(local) await p.addInitScript(l=>{ for(const k in l) localStorage.setItem(k, l[k]); }, local);
  await p.addInitScript(([fx, st])=>{
    if(st){ localStorage.setItem('e26.preview.state', JSON.stringify(fx));
      localStorage.setItem('e26.preview.meta', JSON.stringify({dirtyAt:0,lastOkAt:0,lastError:'',attempts:0,localOnly:true})); }
  }, [fx, state]);
  await p.goto(URL0 + route);
  await p.waitForTimeout(1500);
  if(before) try{ await before(p); }catch(e){ errs.push('STEP FAILED: ' + String(e.message).split('\n')[0]); if(process.env.DEBUG) console.log('   page text: ' + (await p.locator('body').innerText().catch(()=> '?')).replace(/\s+/g, ' ').slice(0, 400)); }
  await p.evaluate(BANNER);
  await p.waitForTimeout(300);
  await p.screenshot({path: path.join(OUT, name + '.png')});
  console.log((errs.length ? 'ERR ' : 'ok  ') + name + (errs.length ? '  ' + errs.join(' | ').slice(0, 200) : ''));
  await ctx.close();
}

const tid = (id)=> p=> p.getByTestId(id);
const click = async (p, id)=>{ await p.getByTestId(id).first().click(); await p.waitForTimeout(350); };
const fill = async (p, id, v)=>{ await p.getByTestId(id).first().fill(v); await p.waitForTimeout(350); };
const plan = async p=>{ await p.getByRole('tab', {name: /Plan/}).or(p.getByText('Plan', {exact: true})).first().click(); await p.waitForTimeout(1800); };
const lifts = async p=>{ await plan(p); await fill(p, 'pb-name', 'Upper and lower, my way'); await click(p, 'pb-starter-ppl3'); await click(p, 'pb-next'); };
const addTo = async (p, i, q, pick)=>{ await click(p, 'pb-day-' + i); await fill(p, 'pb-search', q); await click(p, pick); };
await shot('pb-1-start', {before: async p=>{ await plan(p); await click(p, 'pb-starter-ppl3'); await fill(p, 'pb-name', 'Upper and lower, my way'); }});
await shot('pb-2-lifts', {before: async p=>{ await lifts(p); await addTo(p, 0, 'bench', 'pb-add-Barbell Bench Press'); await fill(p, 'pb-search', 'lateral'); await p.getByTestId('pb-add-Dumbbell Lateral Raise').click(); await fill(p, 'pb-search', 'press'); }});
await shot('pb-3-review-problems', {before: async p=>{ await lifts(p); await addTo(p, 0, 'bench', 'pb-add-Barbell Bench Press'); await click(p, 'pb-review'); }});
await shot('pb-4-review-ready', {before: async p=>{ await lifts(p); await addTo(p, 0, 'bench', 'pb-add-Barbell Bench Press'); await addTo(p, 1, 'seated cable row', 'pb-add-Seated Cable Row'); await addTo(p, 2, 'barbell back squat', 'pb-add-Barbell Back Squat'); await click(p, 'pb-review'); }});
await shot('pb-5-done', {before: async p=>{ await lifts(p); await addTo(p, 0, 'bench', 'pb-add-Barbell Bench Press'); await addTo(p, 1, 'seated cable row', 'pb-add-Seated Cable Row'); await addTo(p, 2, 'barbell back squat', 'pb-add-Barbell Back Squat'); await click(p, 'pb-review'); await click(p, 'pb-use'); await p.waitForTimeout(800); }});
await b.close(); srv.close();
