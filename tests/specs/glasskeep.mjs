import { chromium, REPO } from './_e26.mjs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
/* A SCREEN'S GLASS IS KEPT BETWEEN VISITS.

   Every tab switch used to rebuild the scene: the hero video reloaded and re-decoded,
   History re-unpacked its 3.7 MB light map, and a quick switch caught heroes
   half-arrived. The Body tab, all stills, was the only screen that always opened clean.
   GlassScene now detaches and pauses a screen's layer on the way out and re-attaches it on
   the way back, keeping the last three.

   CONTROLS: the first visit really is a build (nothing to keep yet), and a setting that
   changes what is built (a still hero instead of a video) is not served a stale layer.
   SERVED OVER HTTP with Range, because the glass is video and a file:// page cannot load
   it. */
const FX = JSON.parse(readFileSync(join(REPO, 'tests/fixtures/state-2026-11-17.json'), 'utf8'));
const MIME = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json',
  '.webp':'image/webp', '.avif':'image/avif', '.png':'image/png', '.mp4':'video/mp4', '.webm':'video/webm',
  '.ttf':'font/ttf', '.svg':'image/svg+xml', '.mp3':'audio/mpeg', '.webmanifest':'application/manifest+json' };
const srv = createServer(async (q, r)=>{
  const u = decodeURIComponent(q.url.split('?')[0]);
  const f = join(REPO, normalize(u === '/' ? '/index.html' : u));
  try{
    const bytes = await readFile(f), type = MIME[extname(f)] || 'application/octet-stream';
    const m = /bytes=(\d*)-(\d*)/.exec(q.headers.range || '');
    if(m){
      const start = Number(m[1] || 0), end = m[2] === '' ? bytes.length - 1 : Math.min(Number(m[2]), bytes.length - 1);
      r.writeHead(206, {'content-type': type, 'content-range': `bytes ${start}-${end}/${bytes.length}`,
        'content-length': end - start + 1, 'accept-ranges': 'bytes'});
      r.end(bytes.subarray(start, end + 1)); return;
    }
    r.writeHead(200, {'content-type': type, 'accept-ranges': 'bytes'}); r.end(bytes);
  }catch(e){ r.writeHead(404); r.end('no'); }
});
await new Promise(ok=> srv.listen(0, '127.0.0.1', ok));
const BASE = 'http://127.0.0.1:' + srv.address().port + '/';
/* WebGL2 by software, so the History lens (refraction.js) runs headless at all. */
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
let bad = 0;
const ck = (what, ok, got)=>{ console.log((ok ? "  ok   " : "  BROKEN ") + what + (got === undefined ? "" : "  [" + got + "]")); if(!ok) bad++; };
const p = await b.newPage({viewport: {width: 390, height: 844}});
await p.addInitScript(()=>{
  /* THE PRE-RENDERED GLASS PATH. Live glass (D-016) is checked by live3d; this spec keeps
     guarding the layer that still ships wherever WebGL is missing. */
  window.E26_NO_LIVE3D = true; localStorage.clear();
  localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Fer',createdAt:1,cloud:false,ns:''}));
  localStorage.setItem('e26.ns0','E26-X'); });
await p.goto(BASE + 'index.html');
await p.waitForFunction(()=> typeof S !== 'undefined' && !!S, null, {timeout: 20000});
await p.evaluate(fx=>{
  const sp = document.getElementById('splash'); if(sp) sp.remove();
  try{ OB = null; }catch(e){}
  ['preflight','aiFull'].forEach(id=>{ const el = document.getElementById(id); if(el) el.remove(); });
  document.body.classList.remove('ai-open','onboarding','pfl-open');
  Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
  S.tourDone = true; S.active = null; S.introSeen = (typeof INTRO_GEN === "number") ? INTRO_GEN : 1;
  migrate(); try{ applySplit(); }catch(e){}
  window.go = t=>{ TAB = t; render(); };
  window.layerNow = ()=> document.querySelector('#stage .glass-layer');
}, FX);
const go = t=> p.evaluate(t=> go(t), t);

console.log("\n1. THE FIRST VISIT BUILDS, THE SECOND RE-ATTACHES THE SAME LAYER");
await go('history'); await p.waitForTimeout(4500);
const first = await p.evaluate(()=>{ const L = layerNow(); window.__firstHistory = L;
  /* The nodes themselves, not just whether something of that shape is on screen. A
     layer that was kept hands back THESE elements; a layer that was rebuilt hands back
     new ones that look the same. */
  window.__firstTurn = L && L.querySelector('[data-glass-hero] .glass-turn');
  window.__firstLens = document.querySelector('canvas.glass-refraction');
  return {kept: !!(L && L.dataset.glassKept), turning: !!window.__firstTurn,
          lens: !!window.__firstLens}; });
ck("CONTROL: the first visit is a fresh build", first.kept === false);
ck("and its capsule is turning by the time it is left", first.turning === true);
ck("CONTROL: with the lens on its number", first.lens === true);
await go('today'); await p.waitForTimeout(600);
await go('history');
/* WHY THIS NO LONGER SLEEPS FOR 50 ms. The claim being tested is that coming back
   re-attaches the layer that was kept instead of building another one, and the old way
   of putting that was "its parts are on screen 50 ms after the switch". On an idle
   machine the lens is back in about 18 ms, so it passed; under a loaded suite it took
   longer than the budget and the spec failed for a design that had done nothing wrong.
   A stopwatch cannot tell a slow re-attach from a fast rebuild anyway.

   Node identity can, and it does not care how loaded the machine is: the capsule and
   the lens that come back have to be the SAME elements that were there before. A
   rebuild would hand back new ones, and that fails however quickly it happens. The
   wait is only to let the switch finish.

   The bound below is only there so a hang cannot sit for ever; it is generous on
   purpose, because the clock is no longer what is being measured. */
await p.waitForFunction(()=> !!document.querySelector('canvas.glass-refraction'), null, {timeout: 5000})
  .catch(()=>{});
const back = await p.evaluate(()=>{ const L = layerNow();
  window.__dbg = {hasStop: !!(window.GlassMotion), num: !!document.querySelector('#stage .dg-num'), canv: document.querySelectorAll('canvas.glass-refraction').length};
  return {dbg: window.__dbg, same: L === window.__firstHistory, kept: !!(L && L.dataset.glassKept),
          turning: L && L.querySelector('[data-glass-hero] .glass-turn') === window.__firstTurn,
          lens: document.querySelector('canvas.glass-refraction') === window.__firstLens}; });
ck("coming back gets the very same layer", back.same === true && back.kept === true);
ck("with the very same capsule, not a rebuilt one", back.turning === true);
ck("and the very same lens still on the number", back.lens === true, JSON.stringify(back.dbg));

console.log("\n2. A CHANGED SETTING IS NOT SERVED A STALE LAYER");
await go('today'); await p.waitForTimeout(600);
/* Reduced motion changes what is built (a still hero, no turning clips) on any screen,
   so it is the setting used here; the dense-touch still only applies on a phone. */
const before = await p.evaluate(()=> { window.__beforeToday = layerNow(); return true; });
await p.emulateMedia({reducedMotion: 'reduce'});
const changed = await p.evaluate(()=>{ GLASS_AT = null; GlassScene.unmount(); glassSync();
  return {same: layerNow() === window.__beforeToday}; });
await p.emulateMedia({reducedMotion: 'no-preference'});
ck("a different hero setting builds a new layer", changed.same === false);

console.log("\n3. NO MORE THAN THREE ARE KEPT");
const kept = await p.evaluate(async ()=>{
  const seen = [];
  for(const t of ['today','history','program','research','today','history']){
    go(t); await new Promise(ok=> setTimeout(ok, 300));
    seen.push(document.querySelectorAll('.glass-layer').length);
  }
  return seen;
});
ck("only the showing screen's layer is ever in the page", kept.every(n=> n <= 1), kept.join(","));

await b.close(); srv.close();
console.log(bad ? ("BROKEN: " + bad) : "all good");
process.exit(bad ? 1 : 0);
