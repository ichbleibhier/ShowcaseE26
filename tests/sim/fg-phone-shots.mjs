/* LANE FG: BROWSER PREVIEWS (393 x 852) of the features FG adds to the phone (react-native-web), for review
   only. They are NOT iPhone screenshots; every image carries a banner saying so. Same server and setup as lane
   AS's tests/sim/as-phone-shots.mjs.

   Run:  cd mobile && EXPO_OFFLINE=1 npx expo export --platform web --output-dir .expo-export/web
         node tests/sim/fg-phone-shots.mjs      (writes docs/native/features/shots/*.png; ONLY=a,b for some) */
import { chromium } from '../specs/_e26.mjs';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, unlinkSync, existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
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


const T = (s)=> Date.parse(s);
const click = async (p, id)=>{ await p.getByTestId(id).first().click(); await p.waitForTimeout(700); };
const scrollTo = async (p, id)=>{ await p.getByTestId(id).first().scrollIntoViewIfNeeded(); await p.waitForTimeout(500); };
const clone = (x)=> JSON.parse(JSON.stringify(x));

/* 1. THE SORENESS CHECK AND THE WEIGH-IN LINE ON TODAY. The fixture's newest session moved to two days
   before a Wednesday evening, so its muscles' recovery windows end today; its last weigh-in is weeks old. */
const EVE = '2026-12-09T18:30:00';
function trained(){
  const s = clone(FX); const last = clone(s.sessions[s.sessions.length - 1]);
  last.id = 'fg-shot'; last.date = '2026-12-07'; last.startedAt = last.finishedAt = T('2026-12-07T18:00:00');
  s.sessions.push(last); s.active = null; delete s.sore; delete s.soreSkip; delete s.soreBy; delete s.domsCheckTime;
  s.prefs = Object.assign({}, s.prefs, {sleepPrompt: false}); s.tourGen = 2;
  return s;
}
await shot('fg-1-today-checks', {fx: trained(), time: EVE, before: async p=>{ await scrollTo(p, 'today-due'); }});
await shot('fg-1-soreness-sheet', {fx: trained(), time: EVE, before: async p=>{ await click(p, 'due-sore'); await p.waitForTimeout(600); }});

/* 2. FIXING A PAST SESSION: the fixture's newest session, its page and the editor over it */
const LAST = FX.sessions[FX.sessions.length - 1].id;
const fxNoPrompt = Object.assign(clone(FX), {tourGen: 2, prefs: Object.assign({}, FX.prefs, {sleepPrompt: false})});
const openLast = async (p)=>{ await p.getByRole('tab', {name: /history/i}).first().click(); await p.waitForTimeout(1200); await click(p, 'history-row-' + LAST); await p.waitForTimeout(900); };
await shot('fg-2-session-fix-row', {fx: fxNoPrompt, before: async p=>{ await openLast(p); await scrollTo(p, 'session-fix'); }});
await shot('fg-2-session-editor', {fx: fxNoPrompt, before: async p=>{ await openLast(p); await click(p, 'session-fix'); await p.waitForTimeout(900); }});
await shot('fg-2-session-editor-sets', {fx: fxNoPrompt, before: async p=>{ await openLast(p); await click(p, 'session-fix'); await p.waitForTimeout(900); await scrollTo(p, 'se-entry-1'); }});

/* 3. THE LIFT PAGE'S CHART: History > Records > the first lift */
await shot('fg-3-lift-chart', {fx: fxNoPrompt, before: async p=>{
  await p.getByRole('tab', {name: /history/i}).first().click(); await p.waitForTimeout(1200);
  await click(p, 'open-records'); await p.waitForTimeout(1000);
  await p.locator('[data-testid^="records-row-"]').first().click(); await p.waitForTimeout(1000);
  await scrollTo(p, 'lift-sessions'); }});

/* 5. THE FIRST-RUN TOUR: somebody who has not seen this generation of it (the fixture has only the old flag) */
const fxTour = Object.assign(clone(FX), {prefs: Object.assign({}, FX.prefs, {sleepPrompt: false})});
await shot('fg-5-tour-first', {fx: fxTour, before: async p=>{ await p.getByTestId('tour').first().waitFor(); }});
await shot('fg-5-tour-last', {fx: fxTour, before: async p=>{ for(let i = 0; i < 4; i++) await click(p, 'tour-next'); }});

/* 6. THE PLAN AS A DOCUMENT: the entry on the Plan tab, and the document itself (the engine's buildPlanHTML, the
   file the share sheet receives) opened at phone width */
await shot('fg-6-plan-doc-entry', {fx: fxNoPrompt, before: async p=>{
  await p.getByRole('tab', {name: /plan/i}).first().click(); await p.waitForTimeout(1200); await scrollTo(p, 'plan-doc'); }});
if(!shots || shots.includes('fg-6-plan-document')){
  const { createEngine } = await import('../../packages/core/src/engine.generated.js');
  const e = createEngine({profileName: ()=> 'Sam'}, {nowMs: ()=> T('2026-12-09T12:00:00')}); e.setState(clone(fxNoPrompt));
  const ctx = await b.newContext({viewport: {width: 393, height: 852}, deviceScaleFactor: 2});
  const p = await ctx.newPage(); await p.setContent(e.buildPlanHTML()); await p.evaluate(BANNER.replace('BROWSER PREVIEW, not an iPhone screenshot', 'The shared document, opened at phone width'));
  await p.screenshot({path: path.join(OUT, 'fg-6-plan-document.png')}); await ctx.close(); console.log('ok  fg-6-plan-document');
}

/* 7. RELEVANT TO YOUR TRAINING: the Research tab with the fixture feed in its offline copy (the network is blocked) */
const FEED = JSON.parse(readFileSync(path.join(ROOT, 'tests/fixtures/research-feed.json'), 'utf8'));
await shot('fg-7-research-picks', {fx: fxNoPrompt, local: {'e26.research.v1': JSON.stringify({papers: FEED.papers || FEED, at: Date.parse('2026-12-06T15:00:00Z')})},
  before: async p=>{ await p.getByRole('tab', {name: /research/i}).first().click(); await p.waitForTimeout(1500); await scrollTo(p, 'research-picks'); }});

/* 8. THE BUILDER'S LIBRARY, NOW THE WEB'S WHOLE LIST: Plan > Build a plan by hand > Add lifts > "row" */
await shot('fg-8-library-search', {fx: fxNoPrompt, before: async p=>{
  await p.getByRole('tab', {name: /plan/i}).first().click(); await p.waitForTimeout(1200);
  await click(p, 'plan-build'); await p.waitForTimeout(900); await click(p, 'pb-next'); await p.waitForTimeout(700);
  await p.getByTestId('pb-search').first().fill('row'); await p.waitForTimeout(800); await p.keyboard.press('Tab'); }});

/* 9. LOW POWER MODE: a browser cannot turn it on, so this is the frame it shows, the still, which is also what
   Reduce Motion shows (this script runs with reduced motion). The switch itself is proved in lowpower.test.tsx. */
await shot('fg-9-lowpower-still-body', {fx: fxNoPrompt, before: async p=>{ await p.getByRole('tab', {name: /body/i}).first().click(); await p.waitForTimeout(1500); }});

await b.close(); srv.close();
