/* BROWSER PREVIEWS OF THE NATIVE CODE (react-native-web), for design review only.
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
async function shot(name, {state = true, path: route = '/', before, motion = 'reduce', fx = FX, setup, local} = {}){
  if(shots && !shots.includes(name)) return;
  const ctx = await b.newContext({viewport: {width: 393, height: 852}, deviceScaleFactor: 2, reducedMotion: motion});
  const p = await ctx.newPage(); p.setDefaultTimeout(6000);
  const errs = []; p.on('pageerror', e=> errs.push(e.message)); p.on('console', m=>{ if(m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.route(/workers\.dev/, r=> r.abort());
  if(setup) await setup(p);
  if(local) await p.addInitScript(l=>{ for(const k in l) localStorage.setItem(k, l[k]); }, local);
  await p.addInitScript(([fx, st])=>{
    if(st){ localStorage.setItem('e26.preview.state', JSON.stringify(fx));
      localStorage.setItem('e26.preview.meta', JSON.stringify({dirtyAt:0,lastOkAt:0,lastError:'',attempts:0,localOnly:true})); }
  }, [fx, state]);
  await p.goto(URL0 + route);
  await p.waitForTimeout(1500);
  if(before) try{ await before(p); }catch(e){ errs.push('STEP FAILED: ' + String(e.message).split('\n')[0]); }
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

/* Screens added since R20 (review entry R21). Same fixture, same banner. Only made-up data:
   the research service and the account service are answered by this script, never called. */
const clone = o=> JSON.parse(JSON.stringify(o));
const MOTION = {motion: 'no-preference'};
const pressFinish = async p=>{ await logSet(p); await p.getByTestId('finish').scrollIntoViewIfNeeded(); await p.getByTestId('finish').click(); };
/* one workout left in the cycle (Push A is today), so finishing it completes the cycle */
const FX_CYCLE = (()=>{ const f = clone(FX), last = clone(f.sessions[f.sessions.length - 1]);   // the app works the cycle out from the sessions
  Object.assign(last, {id: 'preview-legsb', workoutId: 'legsB', date: '2026-11-17', startedAt: last.startedAt + 864e5, finishedAt: last.finishedAt ? last.finishedAt + 864e5 : last.finishedAt});
  f.sessions.push(last); f.cycleDone = [0, 1, 2, 3, 5]; f.pointer = 4; return f; })();
await shot('r21-cele-workout', {...MOTION, before: async p=>{ await pressFinish(p); await p.waitForTimeout(1500); }});
await shot('r21-cele-cycle', {...MOTION, fx: FX_CYCLE, before: async p=>{ await pressFinish(p); await p.waitForTimeout(2600); }});
await shot('r21-cycle-finished-card', {...MOTION, fx: FX_CYCLE, before: async p=>{ await pressFinish(p); await p.waitForTimeout(800); await p.getByTestId('celebrate-tap').click(); await p.waitForTimeout(1500); }});
const toReview = async p=>{ await pressFinish(p); await p.waitForTimeout(800); await p.getByTestId('celebrate-tap').click(); await p.waitForTimeout(1200);
  await p.getByTestId('finished-done').scrollIntoViewIfNeeded(); await p.getByTestId('finished-done').click(); await p.waitForTimeout(1500); };
const nextSlide = async (p, n = 1)=>{ for(let i = 0; i < n; i++){ await p.getByTestId('review-next').first().click(); await p.waitForTimeout(250); } await p.waitForTimeout(1800); };
await shot('r21-review-1', {...MOTION, fx: FX_CYCLE, before: async p=>{ await toReview(p); await p.waitForTimeout(500); }});
await shot('r21-review-3', {...MOTION, fx: FX_CYCLE, before: async p=>{ await toReview(p); await nextSlide(p, 2); }});
await shot('r21-review-6', {...MOTION, fx: FX_CYCLE, before: async p=>{ await toReview(p); await nextSlide(p, 5); }});
await shot('r21-review-last', {...MOTION, fx: FX_CYCLE, before: async p=>{ await toReview(p);
  for(let i = 0; i < 30 && !(await p.getByTestId('wr-done').count()); i++){ await p.getByTestId('review-next').first().click(); await p.waitForTimeout(150); } await p.waitForTimeout(1500); }});
/* Reduce Motion: the web's plain review, no celebration */
await shot('r21-review-plain', {fx: FX_CYCLE, before: async p=>{ await pressFinish(p); await p.waitForTimeout(1500);
  await p.getByTestId('finished-done').scrollIntoViewIfNeeded(); await p.getByTestId('finished-done').click(); await p.waitForTimeout(1500); }});
/* the yes/no sheet: asked after the celebration when a load looks far too high */
await shot('r21-ask', {before: async p=>{ await p.getByTestId('start').click(); await p.waitForTimeout(1200);
  for(let e = 0; e < 3; e++){ const w = p.getByTestId(`w-${e}-0`); if(!(await w.count())) break;
    await w.fill('2000'); await p.getByTestId(`r-${e}-0`).fill('8'); await p.getByTestId(`p-${e}-0`).fill('8'); await p.getByTestId(`d-${e}-0`).click(); await p.waitForTimeout(300); }
  await p.getByTestId('finish').scrollIntoViewIfNeeded(); await p.getByTestId('finish').click(); await p.waitForTimeout(1800); }});
/* Research: papers made up here, served in place of the live service */
const PAPERS = [
  ['p1', 'meta', ['hypertrophy', 'programming'], 'Training close to failure builds about as much muscle as stopping a few reps short', 'Example Journal of Strength Science', 3],
  ['p2', 'rct', ['strength'], 'Two heavy sessions a week matched four lighter ones for squat strength', 'Example Sports Medicine Review', 9],
  ['p3', 'systematic', ['recovery', 'sleep'], 'Sleeping under six hours was linked with slower recovery between sessions', 'Example Journal of Recovery', 15],
  ['p4', 'controlled', ['nutrition'], 'Spreading protein over four meals did not beat three for lean mass', 'Example Nutrition Letters', 24],
  ['p5', 'observational', ['injury'], 'Lifters who warmed up with lighter sets reported fewer shoulder niggles', 'Example Orthopaedic Notes', 40],
].map(([id, type, topics, title, journal, ago])=>({id, type, topics, title, journal, authors: ['A. Example', 'B. Sample'],
  published: new Date(Date.parse('2026-12-06') - ago * 864e5).toISOString().slice(0, 10), publishedAt: Date.parse('2026-12-06') - ago * 864e5,
  addedAt: Date.parse('2026-12-06') - ago * 864e5, url: 'https://example.org/paper/' + id,
  quickTakeaway: 'Made-up summary for this preview: ' + title.toLowerCase() + '.',
  whatTheyStudied: 'A made-up description of what was studied.', participants: '48 trained adults (made up)',
  whatTheyFound: 'A made-up description of the result, with no real numbers.', forLifters: 'A made-up note on what this could mean for your training.',
  limitations: ['Made-up limit one', 'Made-up limit two']}));
const research = async p=>{ await p.route(/research\/feed/, r=> r.fulfill({status: 200, contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: JSON.stringify({papers: PAPERS})})); };
await shot('r21-research-feed', {setup: research, before: async p=>{ await tab('Research')(p); await p.waitForTimeout(1500); }});
await shot('r21-research-paper', {setup: research, before: async p=>{ await tab('Research')(p); await p.waitForTimeout(1500); await p.getByTestId('research-paper-p1').click(); await p.waitForTimeout(1000); }});
await shot('r21-research-saved', {setup: research, before: async p=>{ await tab('Research')(p); await p.waitForTimeout(1500);
  await p.getByTestId('research-save-p1').click(); await p.waitForTimeout(300); await p.getByTestId('research-save-p3').click(); await p.waitForTimeout(300);
  await p.getByTestId('research-saved-link').click(); await p.waitForTimeout(1000); }});
/* Settings: units switch. The confirm question is an iPhone alert and does not draw in the browser, so
   this is the state AFTER the switch, made with the app's own switchUnits(), with its backup stored. */
/* the app's own file, with its package name pointed at the repo copy so plain node can load it */
const usrc = readFileSync(path.join(ROOT, 'mobile/src/lib/unitswitch.ts'), 'utf8').replace('"@element26/core"', JSON.stringify('file://' + path.join(ROOT, 'packages/core/src/index.ts')));
const ufile = path.join(OUT, '.unitswitch.tmp.ts'); writeFileSync(ufile, usrc);
const {switchUnits} = await import(ufile); unlinkSync(ufile);
const sw = switchUnits(clone(FX), 'kg', Date.parse('2026-12-06T12:00:00Z'));
await shot('r21-settings-units', {fx: sw.state, local: {'e26.preview.e26.unitBackup': JSON.stringify(sw.backup)}, before: async p=>{ await tab('Settings')(p); await scrollTo('units-undo')(p); }});
await shot('r21-settings-units-before', {before: async p=>{ await tab('Settings')(p); await scrollTo('units-line')(p); }});
/* Welcome: Create, with the account service answered here. The ID and key are made up. */
await shot('r21-welcome-made', {state: false, setup: async p=>{
  await p.route(/element26-accounts/, r=> r.fulfill({status: 200, contentType: 'application/json', headers: {'access-control-allow-origin': '*'},
    body: JSON.stringify({id: 'E26-TEST-0000', key: 'made-up-key-for-preview-only', name: ''})}));
}, before: async p=>{ await p.getByText('Create an account', {exact: true}).first().click(); await p.waitForTimeout(500);
  await p.getByText('Create', {exact: true}).first().click(); await p.waitForTimeout(1500); }});
await shot('r21-history-set', {before: async p=>{ await finish(p); await p.getByText('Done', {exact: true}).first().click().catch(()=>{}); await p.waitForTimeout(800); await tab('History')(p); }});
for(const extra of (process.env.EXTRA || '').split(',').filter(Boolean)) await shot(extra.replace(/\W+/g, '-'), {path: '/' + extra});
await b.close(); srv.close();
