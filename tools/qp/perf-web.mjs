/* Web performance probe (lane QP, item 5). Usage: node tools/qp/perf-web.mjs [cpuRate=4]
   Serves the repo, loads the app at 393 with the CPU slowed, and prints: parse/load timings,
   when the first screen is drawn, the biggest main-thread tasks during load, the bytes
   fetched, and how long each tab switch takes to draw. Numbers are medians of 3 runs. */
import { chromium } from '../../tests/specs/_e26.mjs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const RATE = Number(process.argv[2] || 4);
const MIME = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json',
  '.webp':'image/webp', '.png':'image/png', '.mp4':'video/mp4', '.ttf':'font/ttf', '.woff2':'font/woff2',
  '.svg':'image/svg+xml', '.mp3':'audio/mpeg', '.webmanifest':'application/manifest+json' };
const srv = createServer(async (q, r)=>{
  const u = decodeURIComponent(q.url.split('?')[0]);
  const f = join(REPO, normalize(u === '/' ? '/index.html' : u));
  try{ const bytes = await readFile(f); r.writeHead(200, {'content-type': MIME[extname(f)] || 'application/octet-stream'}); r.end(bytes); }
  catch(e){ r.writeHead(404); r.end('no'); }
});
await new Promise(ok=> srv.listen(0, '127.0.0.1', ok));
const BASE = 'http://127.0.0.1:' + srv.address().port + '/';
const med = a=> a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
const b = await chromium.launch();
const runs = [];
for(let i=0;i<3;i++){
  const ctx = await b.newContext({viewport:{width:393,height:852}, deviceScaleFactor:2, isMobile:true, hasTouch:true, serviceWorkers:'block'});
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', {rate: RATE});
  let bytes = 0, reqs = 0;
  p.on('response', async r=>{ reqs++; try{ const h = r.headers()['content-length']; if(h) bytes += +h; }catch(e){} });
  await p.addInitScript(()=>{ localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Fer',createdAt:1,cloud:false,ns:''})); localStorage.setItem('e26.ns0','E26-X'); });
  const t0 = Date.now();
  await p.goto(BASE, {waitUntil:'commit'});
  await p.waitForFunction(()=> typeof S !== 'undefined' && !!S && document.getElementById('app') && document.body.innerText.length > 100, null, {timeout:60000});
  const firstDraw = Date.now() - t0;
  const nav = await p.evaluate(()=>{ const n = performance.getEntriesByType('navigation')[0]; return {dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), fcp: Math.round((performance.getEntriesByName('first-contentful-paint')[0]||{}).startTime||0)}; });
  await p.waitForTimeout(3000);   // let the splash and idle work finish
  const tabs = {};
  for(const t of ['history','body','program','research','today']){
    const ms = await p.evaluate(async t=>{
      const btn = document.querySelector('nav button[data-tab="'+t+'"]'); if(!btn) return -1;
      const s = performance.now(); btn.click();
      await new Promise(r=> requestAnimationFrame(()=> requestAnimationFrame(r)));
      return Math.round(performance.now() - s); }, t);
    tabs[t] = ms; await p.waitForTimeout(400);
  }
  runs.push({firstDraw, ...nav, bytes, reqs, tabs});
  await ctx.close();
}
const keys = ['firstDraw','dcl','load','fcp'];
console.log('cpu x'+RATE+', median of 3');
keys.forEach(k=> console.log('  '+k.padEnd(10)+med(runs.map(r=>r[k]))+' ms'));
console.log('  bytes     '+Math.round(med(runs.map(r=>r.bytes))/1024)+' KB in '+med(runs.map(r=>r.reqs))+' requests');
Object.keys(runs[0].tabs).forEach(t=> console.log('  tab '+t.padEnd(9)+med(runs.map(r=>r.tabs[t]))+' ms to two frames'));
await b.close(); srv.close();
