/* WEB SCREENSHOTS OF THE DESIGN, for side-by-side comparison with the phone screens (lane V2).
   index.html at an iPhone viewport (390x844, @2x), the fixture day of tools/native/preview.mjs.
   Run:  node tools/native/web-shots2.mjs [out-dir]     (default docs/native/look; files <screen>-web.png)
         ONLY=history,body node tools/native/web-shots2.mjs                                           */
import { chromium, REPO, appFile } from '../../tests/specs/_e26.mjs';
import { readFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const OUT = process.argv[2] || join(REPO, 'docs/native/look');
mkdirSync(OUT, {recursive: true});
const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
const FEED = JSON.parse(readFileSync(appFile('tests/fixtures/research-feed.json'), 'utf8'));
const MIME = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.webp':'image/webp',
  '.png':'image/png', '.mp4':'video/mp4', '.ttf':'font/ttf', '.svg':'image/svg+xml', '.mp3':'audio/mpeg', '.webmanifest':'application/manifest+json'};
const srv = createServer(async (q, r)=>{
  const u = decodeURIComponent(q.url.split('?')[0]);
  try{ const f = join(REPO, normalize(u === '/' ? '/index.html' : u)); const bytes = await readFile(f);
    r.writeHead(200, {'content-type': MIME[extname(f)] || 'application/octet-stream'}); r.end(bytes); }
  catch(e){ r.writeHead(404); r.end('no'); }
});
await new Promise(ok=> srv.listen(0, ok));
const BASE = 'http://127.0.0.1:' + srv.address().port + '/';
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const b = await chromium.launch();

async function open({state = true, time = '2026-12-06T16:00:00Z'} = {}){
  const ctx = await b.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'reduce'});
  await ctx.clock.install({time: new Date(time)}); await ctx.clock.resume();
  const p = await ctx.newPage(); p.on('dialog', d=> d.accept());
  await p.route(/workers\.dev/, r=> r.fulfill({status: 200, contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: JSON.stringify(FEED)}));
  await p.addInitScript(()=>{ localStorage.clear();
    localStorage.setItem('e26.account', JSON.stringify({id: 'E26-X', key: 'k'.repeat(32), name: 'Fer', createdAt: 1, cloud: false, ns: ''}));
    localStorage.setItem('e26.ns0', 'E26-X'); });
  await p.goto(BASE, {waitUntil: 'domcontentloaded'});
  await p.waitForFunction(()=> typeof S !== 'undefined' && !!S, null, {timeout: 20000});
  if(state) await p.evaluate(fx=>{
    const sp = document.getElementById('splash'); if(sp) sp.remove();
    try{ OB = null; }catch(e){} try{ PF = null; }catch(e){} try{ hideModal(); }catch(e){}
    ['preflight', 'aiFull'].forEach(id=>{ const el = document.getElementById(id); if(el) el.remove(); });
    document.body.classList.remove('ai-open', 'onboarding', 'pfl-open');
    Object.keys(S).forEach(k=>{ delete S[k]; });
    Object.keys(fx).forEach(k=>{ S[k] = JSON.parse(JSON.stringify(fx[k])); });
    S.tourDone = true; S.active = null; S.introSeen = (typeof INTRO_GEN === 'number') ? INTRO_GEN : 1;
    migrate(); try{ applySplit(); }catch(e){}
    render();
  }, FX);
  return {ctx, p};
}
const go = (p, tab)=> p.evaluate(t=>{ TAB = t; render(); window.scrollTo(0, 0); }, tab);
async function shot(name, fn, full = true){
  if(only && !only.includes(name)) return;
  /* Body and Plan work in weeks, so they are shown on the fixture's own day, as preview.mjs does */
  const {ctx, p} = await open(name === 'onboarding' ? {state: false} : (name === 'body' || name === 'plan') ? {time: '2026-11-17T16:00:00Z'} : {});
  try{ await fn(p); await p.waitForTimeout(900);
    await p.screenshot({path: join(OUT, name + '-web.png')});
    if(full){ await p.evaluate(()=> window.scrollBy(0, 760)); await p.waitForTimeout(400); await p.screenshot({path: join(OUT, name + '-web-2.png')}); }
    console.log('ok  ' + name); }
  catch(e){ console.log('ERR ' + name + ' ' + String(e.message).split('\n')[0]); }
  await ctx.close();
}
await shot('history', p=> go(p, 'history'));
await shot('session', async p=>{ await go(p, 'history'); await p.locator('#app [data-sid], #app .hist-card, #app .sess').first().click(); });
await shot('body', p=> go(p, 'body'));
await shot('plan', p=> go(p, 'program'));
await shot('research', async p=>{ await go(p, 'research'); await p.waitForTimeout(1500); });
await shot('records', async p=>{ await go(p, 'history'); await p.evaluate(()=>{ RECORDS_OPEN = true; RECORDS_Q = ''; RB_EX = null; render(); window.scrollTo(0, 0); }); });
await shot('onboarding', async p=>{ await p.evaluate(()=>{ startOnboarding(); }); await p.waitForTimeout(800); }, false);
await b.close(); srv.close();
