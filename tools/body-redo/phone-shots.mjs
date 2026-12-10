/* Body tab on the phone's own code, in a browser (react-native-web), at 393 wide, 2x: the first screen and the whole page.
   NOT native screenshots (fonts, shaders and blur go through the browser). Same server as tools/native/preview.mjs.
   Run: cd mobile && EXPO_OFFLINE=1 npx expo export --platform web --output-dir .expo-export/web
        WEB=<export dir> node tools/body-redo/phone-shots.mjs <out dir> <name>      (writes <name>-first.png, <name>-full.png) */
import { chromium } from '../../tests/specs/_e26.mjs';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const WEB = path.resolve(process.env.WEB || path.join(ROOT, 'mobile/.expo-export/web'));
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'docs/native/body-redo/build')); const NAME = process.argv[3] || 'phone';
const FX = JSON.parse(readFileSync(path.join(ROOT, 'tests/fixtures/state-2026-11-17.json'), 'utf8'));
mkdirSync(OUT, {recursive: true});
const TYPES = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.webp':'image/webp', '.mp4':'video/mp4', '.ttf':'font/ttf', '.json':'application/json', '.wasm':'application/wasm'};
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
  const f = path.join(WEB, u);
  if(!existsSync(f) || statSync(f).isDirectory()){ r.writeHead(200, {'Content-Type': 'text/html'}); return r.end(page()); }
  r.writeHead(200, {'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream'}); r.end(readFileSync(f));
}).listen(0);
const URL0 = 'http://127.0.0.1:' + srv.address().port;
const b = await chromium.launch();
for(const [suffix, h] of [['first', 852], ['full', 7600]]){
  const ctx = await b.newContext({viewport: {width: 393, height: h}, deviceScaleFactor: 2, reducedMotion: 'reduce'});
  await ctx.clock.install({time: new Date('2026-11-17T16:00:00Z')}); await ctx.clock.resume();
  const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  p.on('pageerror', e=> console.log('PAGEERROR', e.message));
  await p.addInitScript(fx=>{ localStorage.setItem('e26.preview.state', JSON.stringify({...fx, tourDone: true}));
    localStorage.setItem('e26.preview.meta', JSON.stringify({dirtyAt:0,lastOkAt:0,lastError:'',attempts:0,localOnly:true})); }, FX);
  await p.goto(URL0 + '/'); await p.waitForTimeout(1500);
  await p.getByText('Skip', {exact: true}).first().click({timeout: 3000}).catch(()=>{}); await p.waitForTimeout(800);
  await p.getByRole('tab', {name: 'Body'}).or(p.getByText('Body', {exact: true})).first().click({timeout: 20000}); await p.waitForTimeout(2500);
  await p.screenshot({path: path.join(OUT, NAME + '-' + suffix + '.png')});
  await ctx.close();
}
await b.close(); srv.close();
