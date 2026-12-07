/* BROWSER PREVIEWS OF THE NATIVE CODE (react-native-web), for design review only.
   These are NOT native screenshots: fonts, video, blur and shaders render through the
   browser, not iOS. Every image carries a banner saying so.

   Run:  cd mobile && EXPO_OFFLINE=1 npx expo export --platform web --output-dir .expo-export/web
         node tools/native/preview.mjs [out-dir]            (default review/native-previews) */
import { chromium } from '../../../../../tests/specs/_e26.mjs';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, unlinkSync, existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../../../..');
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
/* A deep link lands on Today: the tabs are guarded until the stored data is in, and the
   router sends an early arrival to the first screen. So a tab is reached as a person
   reaches it, by tapping it. */
const gear = async p=>{ await p.getByTestId('open-settings').click(); await p.waitForTimeout(1500); };
const tab = (label)=> async p=>{ await p.getByRole('tab', {name: label}).or(p.getByText(label, {exact: true})).first().click(); await p.waitForTimeout(1500); };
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
const stateOf = (o)=> o;
await shot('research', {setup: research, before: async p=>{ await tab('Research')(p); await p.waitForTimeout(1500); }});
await shot('research-paper', {setup: research, before: async p=>{ await tab('Research')(p); await p.waitForTimeout(1500); await p.getByTestId('research-paper-p1').click(); await p.waitForTimeout(1000); }});
await shot('research-saved', {setup: research, before: async p=>{ await tab('Research')(p); await p.waitForTimeout(1500);
  await p.getByTestId('research-save-p1').click(); await p.waitForTimeout(300); await p.getByTestId('research-saved-link').click(); await p.waitForTimeout(1000); }});
await shot('settings', {before: gear});
await shot('settings-more', {before: async p=>{ await gear(p); await p.mouse.move(200, 400); await p.mouse.wheel(0, 650); await p.waitForTimeout(500); }});
await shot('settings-training', {before: async p=>{ await gear(p); await p.getByTestId('open-training').click(); await p.waitForTimeout(1000); }});
await shot('settings-rest', {before: async p=>{ await gear(p); await p.getByTestId('open-rest').click(); await p.waitForTimeout(1000); }});
await shot('welcome', {state: false});
await shot('welcome-create', {state: false, before: async p=>{ await p.getByText('Create an account').first().click(); await p.waitForTimeout(800); }});
const fresh = {sessions: [], program: {}};
await shot('onboarding-units', {state: false, before: async p=>{ await p.getByText('Use on this phone only').first().click(); await p.waitForTimeout(1200); }});
await shot('onboarding-plan', {fx: fresh});
await shot('onboarding-q1', {fx: fresh, before: async p=>{ await p.getByTestId('ob-build').click(); await p.waitForTimeout(900); }});
await b.close(); srv.close();
