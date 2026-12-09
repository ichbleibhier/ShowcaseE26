/* THE WEB APP OPENS AND WORKS WITH NO NETWORK AFTER ONE ONLINE LOAD (lane QP, item 3).

   Real service worker over http (it needs a secure origin; localhost is one): load once,
   wait for the worker to control the page, cut the network, reload, and check that the app
   is up, draws a screen, and that no same-origin file the shell needs failed. Then a set is
   logged through the app's own session code and is still there after another offline
   reload. Nothing here may ask a font host for anything. */
import { chromium, REPO } from './_e26.mjs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const MIME = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json',
  '.webp':'image/webp', '.png':'image/png', '.mp4':'video/mp4', '.ttf':'font/ttf', '.woff2':'font/woff2',
  '.svg':'image/svg+xml', '.mp3':'audio/mpeg', '.webmanifest':'application/manifest+json' };
const srv = createServer(async (q, r)=>{
  const u = decodeURIComponent(q.url.split('?')[0]);
  const f = join(REPO, normalize(u === '/' ? '/index.html' : u));
  try{ const bytes = await readFile(f);
    r.writeHead(200, {'content-type': MIME[extname(f)] || 'application/octet-stream'}); r.end(bytes); }
  catch(e){ r.writeHead(404); r.end('no'); }
});
await new Promise(ok=> srv.listen(0, '127.0.0.1', ok));
const BASE = 'http://127.0.0.1:' + srv.address().port + '/';
let bad = 0;
const ck = (what, ok, got)=>{ console.log((ok?"  ok   ":"  BROKEN ")+what+(got===undefined?"":"  ["+got+"]")); if(!ok) bad++; };

const b = await chromium.launch();
const ctx = await b.newContext({viewport:{width:393,height:852}, isMobile:true, hasTouch:true});
const p = await ctx.newPage();
const external = new Set(), failed = [], errs = [];
p.on('request', r=>{ const u = new URL(r.url()); if(u.hostname !== '127.0.0.1') external.add(u.hostname); });
p.on('pageerror', e=> errs.push(e.message));
await p.addInitScript(()=>{ if(!localStorage.getItem('qp.seeded')){ localStorage.setItem('qp.seeded','1');
  localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Fer',createdAt:1,cloud:false,ns:''}));
  localStorage.setItem('e26.ns0','E26-X'); } });

console.log("\n1. FIRST LOAD, ONLINE");
await p.goto(BASE, {waitUntil:'load'});
await p.waitForFunction(()=> navigator.serviceWorker && navigator.serviceWorker.controller || false, null, {timeout:20000}).catch(()=>{});
if(!await p.evaluate(()=> !!navigator.serviceWorker.controller)){
  await p.reload({waitUntil:'load'});
  await p.waitForFunction(()=> !!navigator.serviceWorker.controller, null, {timeout:20000}).catch(()=>{});
}
ck("the service worker controls the page", await p.evaluate(()=> !!navigator.serviceWorker.controller));
await p.waitForTimeout(2500);  /* let the shell finish caching */
ck("a font host was never asked", ![...external].some(h=> /fonts\.g/.test(h)), [...external].join(',') || 'none');

console.log("\n2. NETWORK OFF, RELOAD");
await ctx.setOffline(true);
p.on('requestfailed', r=>{ const u = new URL(r.url()); if(u.hostname === '127.0.0.1') failed.push(u.pathname); });
await p.reload({waitUntil:'load'});
await p.waitForFunction(()=> typeof S !== 'undefined' && !!S, null, {timeout:20000}).catch(()=>{});
ck("the app starts with no network", await p.evaluate(()=> typeof S !== 'undefined' && !!S));
await p.waitForFunction(()=> (document.getElementById('app')||{}).innerText && document.getElementById('app').innerText.trim().length > 20, null, {timeout:20000}).catch(()=>{});
const drawn = await p.evaluate(()=> ({app:(document.getElementById('app')||{}).innerText||'', body:document.body.innerText.replace(/\s+/g,' ').slice(0,60), len:document.body.innerText.length, splash:!!document.getElementById('splash')}));
ck("a screen is drawn (not a blank page)", drawn.len > 200 /* a new account lands on the first-run screen, drawn over an empty #app */, JSON.stringify(drawn).slice(0,160));
ck("no page error while offline", errs.length === 0, errs[0]);
ck("no same-origin file failed to load offline", failed.length === 0, failed.slice(0,5).join(' '));

console.log("\n3. A LOG SURVIVES, OFFLINE");
const wrote = await p.evaluate(()=>{
  try{ S.qpProbe = {sets:[{w:100,r:5}]}; if(typeof save === 'function') save(); else if(typeof persist === 'function') persist(); return true; }
  catch(e){ return String(e); } });
ck("the app can save with no network", wrote === true, wrote);
await p.reload({waitUntil:'load'});
await p.waitForFunction(()=> typeof S !== 'undefined' && !!S, null, {timeout:20000}).catch(()=>{});
ck("and it is still there after another offline reload", await p.evaluate(()=> !!(S.qpProbe && S.qpProbe.sets && S.qpProbe.sets[0].r === 5)));

await b.close(); srv.close();
console.log('\n' + (bad ? 'BROKEN: ' + bad : 'all good'));
process.exit(bad ? 1 : 0);
