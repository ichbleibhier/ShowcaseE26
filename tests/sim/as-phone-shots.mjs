/* LANE AS: BROWSER PREVIEWS of the phone's scheduling screens (react-native-web), for review only. They are
   NOT iPhone screenshots; every image carries a banner saying so. Same server and setup as lane RM's
   docs/native/redesign/phone/rm/rm-shots.mjs.

   Run:  cd mobile && EXPO_OFFLINE=1 npx expo export --platform web --output-dir .expo-export/web
         node tests/sim/as-phone-shots.mjs      (writes docs/native/scheduling/shots/phone-*.png) */
import { chromium } from '../specs/_e26.mjs';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, unlinkSync, existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const WEB = path.join(ROOT, 'mobile/.expo-export/web');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'docs/native/scheduling/shots'));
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
async function shot(name, {state = true, path: route = '/', before, motion = 'reduce', fx = FX, setup, local, perm, time = '2026-12-06T16:00:00Z'} = {}){
  if(shots && !shots.includes(name)) return;
  const ctx = await b.newContext({viewport: {width: 393, height: 852}, deviceScaleFactor: 2, reducedMotion: motion});
  await ctx.clock.install({time: new Date(time)}); await ctx.clock.resume();   // the app's own tests pin the clock the same way
  if(perm) await ctx.grantPermissions(perm === 'granted' ? ['notifications'] : []);
  const p = await ctx.newPage();
  if(perm) await p.addInitScript((v)=>{ try{ Object.defineProperty(Notification, 'permission', {get: ()=> v}); Notification.requestPermission = async ()=> v; }catch(e){} }, perm); p.setDefaultTimeout(6000);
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


/* the reported case: a plan pinned to weekdays, Push and Pull done, Legs missed on Wednesday, Thursday 09:00 */
const PLAN = { name: "Pinned week", custom: true, startDow: 1,
  days: [{id:"push",name:"Push",short:"PU"},{id:"pull",name:"Pull",short:"PL"},{id:"legs",name:"Legs",short:"LG"},
         {id:"upper",name:"Upper",short:"UP"},{id:"lower",name:"Lower",short:"LO"}],
  layout: ["push","pull","legs","rest","upper","lower","rest"] };
const PROGRAM = {
  push: [{name:"Barbell Bench Press", sets:4, reps:"6-8", weight:80}, {name:"Overhead Press", sets:3, reps:"8", weight:40}, {name:"Triceps Pushdown", sets:3, reps:"12", weight:25}],
  pull: [{name:"Barbell Row", sets:4, reps:"8", weight:70}, {name:"Lat Pulldown", sets:3, reps:"10", weight:60}, {name:"Dumbbell Curl", sets:3, reps:"12", weight:12}],
  legs: [{name:"Back Squat", sets:4, reps:"6", weight:100}, {name:"Leg Press", sets:3, reps:"10", weight:150}, {name:"Standing Calf Raise", sets:3, reps:"12", weight:60}],
  upper: [{name:"Incline Dumbbell Press", sets:3, reps:"10", weight:30}, {name:"Cable Row", sets:3, reps:"10", weight:60}],
  lower: [{name:"Romanian Deadlift", sets:3, reps:"8", weight:90}, {name:"Leg Curl", sets:3, reps:"12", weight:40}] };
const T = (s)=> Date.parse(s);
const sess = (id, wid, d)=> ({id, workoutId: wid, date: d, startedAt: T(d + "T17:00:00Z"), finishedAt: T(d + "T18:00:00Z"),
  entries: PROGRAM[wid].map((e)=> ({name: e.name, sets: [1, 2, 3].map(()=> ({reps: "8", weight: String(e.weight), done: true}))}))});
const STATE = Object.assign(JSON.parse(JSON.stringify(FX)), {customSplit: PLAN, splitLayout: null, program: PROGRAM, active: null,
  sessions: [sess("s1", "push", "2026-11-30"), sess("s2", "pull", "2026-12-01")], cycleStart: T("2026-11-30T06:00:00Z"), cycleV2: true,
  lastCycle: {start: T("2026-11-23T06:00:00Z"), end: T("2026-11-30T06:00:00Z")}, cycleManual: false, cycleDone: [0, 1], pointer: 2,
  restDays: [], restLog: [], skipLog: ["2026-11-09", "2026-11-16", "2026-11-23"], restDeleted: [], override: null, schedLog: [], checkins: {}, hurts: []});
STATE.prefs = Object.assign({}, STATE.prefs, {sleepPrompt: false});
const THU = '2026-12-03T09:00:00Z';
const click = async (p, id)=>{ await p.getByTestId(id).first().click(); await p.waitForTimeout(700); };
const scrollTo = async (p, id)=>{ await p.getByTestId(id).first().scrollIntoViewIfNeeded(); await p.waitForTimeout(500); };
await shot('phone-1-rest-day-offer', {fx: STATE, time: THU, before: async p=>{ await scrollTo(p, 'sched-card'); }});
await shot('phone-2-why-this', {fx: STATE, time: THU, before: async p=>{ await click(p, 'sched-why'); await scrollTo(p, 'sched-why-2'); }});
await shot('phone-3-preview', {fx: STATE, time: THU, before: async p=>{ await click(p, 'sched-makeup'); await p.waitForTimeout(800); }});
await shot('phone-4-applied-with-undo', {fx: STATE, time: THU, before: async p=>{ await click(p, 'sched-makeup'); await click(p, 'sched-apply'); await p.waitForTimeout(800); await scrollTo(p, 'sched-done'); }});
await shot('phone-5-settings-week', {fx: STATE, time: THU, before: async p=>{ await click(p, 'open-settings'); await p.waitForTimeout(1000); await click(p, 'open-week'); }});
await shot('phone-6-settings-coverage', {fx: STATE, time: THU, before: async p=>{ await click(p, 'open-settings'); await p.waitForTimeout(1000); await click(p, 'open-week'); await p.mouse.move(196, 600); await p.mouse.wheel(0, 1400); await p.waitForTimeout(700); }});
await b.close(); srv.close();
