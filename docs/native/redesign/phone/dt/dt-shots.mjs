/* BROWSER PREVIEWS of lane DT's "Your data" sheet (react-native-web; NOT iPhone screenshots).
   Needs a web export with the sheet mounted open: Settings has no entry row yet (the lead adds
   it), so for these shots settings.tsx was patched locally to render <DataSheet visible />,
   exported (cd mobile && EXPO_OFFLINE=1 npx expo export --platform web --output-dir
   .expo-export/web), and the patch reverted. Then: node docs/native/redesign/phone/dt/dt-shots.mjs */
import { chromium } from '../../../../../tests/specs/_e26.mjs';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../../../..');
const WEB = path.join(ROOT, 'mobile/.expo-export/web');
const OUT = path.dirname(new URL(import.meta.url).pathname);
const FX = JSON.parse(readFileSync(path.join(ROOT, 'tests/fixtures/state-2026-11-17.json'), 'utf8'));
const TYPES = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.ttf':'font/ttf', '.otf':'font/otf', '.json':'application/json'};
const srv = createServer((q, r)=>{
  let f = path.join(WEB, decodeURIComponent(q.url.split('?')[0]));
  if(!existsSync(f) || statSync(f).isDirectory()) f = path.join(WEB, 'index.html');
  r.writeHead(200, {'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream'}); r.end(readFileSync(f));
}).listen(0);
const URL0 = 'http://127.0.0.1:' + srv.address().port;
const BANNER = `(()=>{const b=document.createElement('div');b.textContent='BROWSER PREVIEW, not an iPhone screenshot';
Object.assign(b.style,{position:'fixed',left:0,right:0,bottom:0,zIndex:99999,font:'600 11px system-ui',color:'#0a0a0a',background:'#E8C547',textAlign:'center',padding:'3px 0',pointerEvents:'none'});document.body.appendChild(b);})()`;

/* a smaller phone state, and a backup file of the full fixture to restore from */
const here = {...FX, sessions: FX.sessions.slice(0, 20)};
const tmp = path.join(OUT, 'element26-sam-2026-12-01.json');
const b = await chromium.launch();
const ctx = await b.newContext({viewport: {width: 393, height: 852}, deviceScaleFactor: 2, reducedMotion: 'reduce'});
await ctx.clock.install({time: new Date('2026-12-07T12:00:00Z')}); await ctx.clock.resume();
const p = await ctx.newPage(); p.setDefaultTimeout(8000);
const errs = []; p.on('pageerror', e=> errs.push(e.message));
await p.route(/workers\.dev/, r=> r.abort());
await p.addInitScript(fx=>{ localStorage.setItem('e26.preview.state', JSON.stringify(fx));
  localStorage.setItem('e26.preview.meta', JSON.stringify({dirtyAt:0,lastOkAt:0,lastError:'',attempts:0,localOnly:true,name:'Sam'})); }, here);
await p.goto(URL0 + '/');
await p.waitForTimeout(1500);
await p.getByTestId('open-settings').click();
await p.getByTestId('dt-backup').waitFor();
await p.waitForTimeout(800);
const snap = async name=>{ await p.evaluate(BANNER); await p.waitForTimeout(200); await p.screenshot({path: path.join(OUT, name + '.png')}); console.log('ok  ' + name); };
await snap('dt-home');
/* the backup file of the full fixture, made by the web app's own format through the phone's code */
writeFileSync(tmp, JSON.stringify({...FX, e26: {app: 'Element 26', version: '2026.12.06.1', exportedAt: Date.parse('2026-12-01T09:00:00Z')}}));
const chooser = p.waitForEvent('filechooser');
await p.getByTestId('dt-restore').click();
try{
  await (await chooser).setFiles(tmp);
  await p.getByTestId('dt-go').waitFor();
  await p.waitForTimeout(600);
  await snap('dt-preview');
  await p.getByTestId('dt-mode-replace').click(); await p.waitForTimeout(400);
  await p.mouse.move(200, 500); await p.mouse.wheel(0, 900); await p.waitForTimeout(400);
  await snap('dt-preview-replace');
}catch(e){ errs.push('restore step: ' + String(e.message).split('\n')[0]); console.log('   page: ' + (await p.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 300)); }
console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
await b.close(); srv.close();
try{ (await import('node:fs')).unlinkSync(tmp); }catch(e){}
