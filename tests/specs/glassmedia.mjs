import { chromium, REPO } from './_e26.mjs';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
/* THE GLASS VIDEOS COME FROM THE PHONE AFTER THE FIRST TIME.

   Every tab switch rebuilds the scene, and the clips were left to the browser's HTTP
   cache, which on iOS does not reliably keep video. So each visit downloaded the clip
   again and the shape sat still until it arrived: sometimes a second, sometimes minutes.

   The service worker now keeps a whole copy of each clip in its own cache and answers
   the byte ranges a <video> asks for out of it. Safari will not play a clip whose range
   request is answered with the whole file, so the bytes have to be exactly right.

   SERVED OVER HTTP, by a server of this spec's own that honours Range, because a service
   worker does not run on file:// and a clip is only ever asked for in ranges. */
const MIME = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json',
  '.webp':'image/webp', '.avif':'image/avif', '.png':'image/png', '.mp4':'video/mp4', '.webm':'video/webm',
  '.ttf':'font/ttf', '.svg':'image/svg+xml', '.mp3':'audio/mpeg', '.webmanifest':'application/manifest+json' };
let mediaHits = 0;
const srv = createServer(async (q, r)=>{
  const u = decodeURIComponent(q.url.split('?')[0]);
  const f = join(REPO, normalize(u === '/' ? '/index.html' : u));
  try{
    const bytes = await readFile(f);
    const type = MIME[extname(f)] || 'application/octet-stream';
    if(/\.(mp4|webm)$/.test(f)) mediaHits++;
    const m = /bytes=(\d*)-(\d*)/.exec(q.headers.range || '');
    if(m){
      const start = m[1] === '' ? bytes.length - Number(m[2]) : Number(m[1]);
      const end = m[2] === '' || m[1] === '' ? bytes.length - 1 : Math.min(Number(m[2]), bytes.length - 1);
      r.writeHead(206, {'content-type': type, 'content-range': `bytes ${start}-${end}/${bytes.length}`,
        'content-length': end - start + 1, 'accept-ranges': 'bytes'});
      r.end(bytes.subarray(start, end + 1));
      return;
    }
    r.writeHead(200, {'content-type': type, 'accept-ranges': 'bytes'});
    r.end(bytes);
  }catch(e){ r.writeHead(404); r.end('no'); }
});
await new Promise(ok=> srv.listen(0, '127.0.0.1', ok));
const BASE = 'http://127.0.0.1:' + srv.address().port + '/';

const b = await chromium.launch();
let bad = 0;
const ck = (what, ok, got)=>{ console.log((ok ? "  ok   " : "  BROKEN ") + what + (got === undefined ? "" : "  [" + got + "]")); if(!ok) bad++; };

const CLIP = 'assets/glass-turns/capsule-xs.mp4';
const real = readFileSync(join(REPO, CLIP));

const ctx = await b.newContext();
const p = await ctx.newPage();
await p.goto(BASE + 'index.html');
await p.waitForFunction(()=> navigator.serviceWorker && navigator.serviceWorker.controller, null, {timeout: 30000})
  .catch(()=> null);
if(!(await p.evaluate(()=> !!navigator.serviceWorker.controller))){
  await p.reload();
  await p.waitForFunction(()=> !!navigator.serviceWorker.controller, null, {timeout: 30000});
}

console.log("\n1. THE FIRST REQUEST STREAMS FROM THE NETWORK AND A WHOLE COPY IS KEPT");
const first = await p.evaluate(async clip=>{
  const r = await fetch(clip, {headers: {Range: 'bytes=0-1'}});
  return {status: r.status, len: (await r.arrayBuffer()).byteLength};
}, CLIP);
ck("CONTROL: the first range request is answered (by the network)", first.status === 206 && first.len === 2, first.status + " / " + first.len);
const cached = await p.evaluate(async clip=>{
  for(let i = 0; i < 80; i++){
    const c = await caches.open('e26-media-v1');
    const hit = await c.match(new URL(clip, location.href).href);
    if(hit) return (await hit.arrayBuffer()).byteLength;
    await new Promise(ok=> setTimeout(ok, 100));
  }
  return 0;
}, CLIP);
ck("the whole clip lands in the media cache", cached === real.length, cached + " of " + real.length);

console.log("\n2. AFTER THAT, RANGES ARE ANSWERED FROM THE PHONE, BYTE FOR BYTE");
const before = mediaHits;
const ranges = await p.evaluate(async clip=>{
  const out = [];
  for(const range of ['bytes=0-1', 'bytes=1000-4999', 'bytes=-512', 'bytes=50000-']){
    const r = await fetch(clip, {headers: {Range: range}});
    const buf = new Uint8Array(await r.arrayBuffer());
    out.push({range, status: r.status, cr: r.headers.get('content-range'), len: buf.length,
      head: Array.from(buf.slice(0, 8)), tail: Array.from(buf.slice(-8))});
  }
  return out;
}, CLIP);
const want = (range)=>{
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  const start = m[1] === '' ? real.length - Number(m[2]) : Number(m[1]);
  const end = m[2] === '' || m[1] === '' ? real.length - 1 : Number(m[2]);
  return real.subarray(start, end + 1);
};
for(const r of ranges){
  const w = want(r.range);
  const same = r.status === 206 && r.len === w.length
    && JSON.stringify(r.head) === JSON.stringify(Array.from(w.subarray(0, 8)))
    && JSON.stringify(r.tail) === JSON.stringify(Array.from(w.subarray(-8)));
  ck("range " + r.range + " is a 206 with exactly the right bytes", same, r.status + " " + r.cr + " len " + r.len);
}
ck("and none of them went to the network", mediaHits === before, (mediaHits - before) + " network requests");

console.log("\n3. A RELEASE DOES NOT THROW THE CLIPS AWAY");
const sw = readFileSync(join(REPO, 'sw.js'), 'utf8');
ck("activate's sweep spares the media cache", /n !== MEDIA/.test(sw) && /const MEDIA = "e26-media-v1"/.test(sw));
ck("CONTROL: the media cache name carries no version, so it survives a bump", !/MEDIA = .*VERSION/.test(sw));

console.log("\n4. THE SHAPES WAIT LONG ENOUGH, RETRY, AND RESUME ON A TOUCH");
const gm = readFileSync(join(REPO, 'glass/glass-motion.js'), 'utf8');
ck("a clip gets 8 s to start, not 2.5", /TURN_WAIT_MS = 8000/.test(gm) && /setTimeout\(next, TURN_WAIT_MS\)/.test(gm));
ck("a shape whose every format failed tries again", /turnFails <= TURN_RETRIES/.test(gm));
ck("each screen starts at full quality", /qualityLimit = 3;\s+\/\/ each screen/.test(gm));
ck("a touch restarts refused clips", /addEventListener\('pointerdown', resumeOnTouch/.test(gm));

ck("a few slow frames no longer stop a shape: 12 frames over 34 ms out of 48",
   /SLOW_FRAME_MS = 34/.test(gm) && /SLOW_FRAMES_TO_DROP = 12/.test(gm));
const sc = readFileSync(join(REPO, 'glass/scene.js'), 'utf8');
ck("Today's day posters are warmed too, not skipped for naming the day",
   /const days = \['push-a'/.test(sc));

console.log("\n5. THE SPLASH LOADS THE GLASS AND CANNOT BE SKIPPED");
const fresh = await (await b.newContext({viewport: {width: 390, height: 844}})).newPage();
const t0 = Date.now();
await fresh.goto(BASE + 'index.html');
await fresh.waitForTimeout(1200);
await fresh.mouse.click(195, 420);
const held = await fresh.evaluate(()=>{ const sp = document.getElementById('splash'); return !!sp && !sp.classList.contains('bye'); });
ck("CONTROL: a tap on the splash no longer skips it", held === true);
await fresh.waitForFunction(()=>{ const b = document.querySelector('.splash-load');
  return b && parseFloat(b.style.getPropertyValue('--p')) >= 1; }, null, {timeout: 9000}).catch(()=>{});
const p100 = await fresh.evaluate(()=>{ const b = document.querySelector('.splash-load');
  return b ? parseFloat(b.style.getPropertyValue('--p')) : -1; });
ck("the loading bar fills as the glass decodes", p100 >= 1, p100);
await fresh.waitForFunction(()=> !document.getElementById('splash'), null, {timeout: 15000}).catch(()=>{});
const gone = Date.now() - t0;
/* 2.6 s for the mark to write itself, then as soon as the glass is ready, capped at 6 s. */
ck("the splash closes after its 2.6 s and never later than its cap", gone >= 2600 && gone < 7500, gone + " ms");

await b.close(); srv.close();
console.log(bad ? ("BROKEN: " + bad) : "all good");
process.exit(bad ? 1 : 0);
