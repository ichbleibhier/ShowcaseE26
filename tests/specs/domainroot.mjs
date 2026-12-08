import { chromium, REPO } from './_e26.mjs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
/* THE APP WORKS AT A DOMAIN ROOT AS WELL AS UNDER /ShowcaseE26/ (owner decision 21).

   Today the site is served from a GitHub project path, https://ichbleibhier.github.io/ShowcaseE26/.
   It is moving to https://getelement26.com/, where it sits at the root. Everything the page and
   the service worker ask for is meant to be relative, so the same files work in both places.
   This serves the repository both ways, over HTTP (a service worker does not run on file://),
   and checks, for each: the page loads, every same-origin request stays inside the app's own
   folder and is answered, the service worker's scope is that folder and it takes control, the
   shell is cached under that folder, the manifest's start_url, scope and icons resolve there,
   and a coach share link is built on that folder.

   The sub-path server answers NOTHING outside /ShowcaseE26/, the way github.io answers a
   different site there, so a root-absolute "/icon.png" shows up as a failure (section 3 checks
   that the control can fail). */
const MIME = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json',
  '.webp':'image/webp', '.avif':'image/avif', '.png':'image/png', '.mp4':'video/mp4', '.webm':'video/webm',
  '.ttf':'font/ttf', '.svg':'image/svg+xml', '.mp3':'audio/mpeg', '.webmanifest':'application/manifest+json' };

function serve(prefix){
  const srv = createServer(async (q, r)=>{
    let u = decodeURIComponent(q.url.split('?')[0]);
    if(!u.startsWith(prefix)){ r.writeHead(404); r.end('not this site'); return; }
    u = '/' + u.slice(prefix.length);
    const f = join(REPO, normalize(u.endsWith('/') ? u + 'index.html' : u));
    if(!f.startsWith(REPO)){ r.writeHead(404); r.end('no'); return; }
    try{
      const bytes = await readFile(f);
      r.writeHead(200, {'content-type': MIME[extname(f)] || 'application/octet-stream'});
      r.end(bytes);
    }catch(e){ r.writeHead(404); r.end('no'); }
  });
  return new Promise(ok=> srv.listen(0, '127.0.0.1', ()=> ok(srv)));
}

let bad = 0;
const ck = (what, ok, got)=>{ console.log((ok ? "  ok   " : "  BROKEN ") + what + (ok || got === undefined ? "" : "  [" + got + "]")); if(!ok) bad++; };

const b = await chromium.launch();
const servers = [];
try{
  for(const prefix of ['/', '/ShowcaseE26/']){
    const srv = await serve(prefix); servers.push(srv);
    const origin = 'http://127.0.0.1:' + srv.address().port;
    const BASE = origin + prefix;
    console.log("\n" + (prefix === '/' ? "1 - AT A DOMAIN ROOT (getelement26.com/)" : "2 - UNDER A SUB-PATH (github.io/ShowcaseE26/)") + "  " + BASE);

    const ctx = await b.newContext();
    /* Nothing leaves the machine: other hosts (fonts, Workers) are answered empty. */
    await ctx.route(url=> !String(url).startsWith(origin), route=> route.fulfill({status: 204, body: ''}));
    const p = await ctx.newPage();
    const failed = [], outside = [];
    p.on('response', res=>{
      const u = res.url();
      if(!u.startsWith(origin)) return;
      if(!u.startsWith(BASE)) outside.push(u.slice(origin.length));
      else if(res.status() >= 400) failed.push(res.status() + " " + u.slice(origin.length));
    });
    await p.goto(BASE, {waitUntil: 'load'});
    await p.waitForFunction(()=> navigator.serviceWorker && navigator.serviceWorker.controller, null, {timeout: 20000}).catch(()=> null);
    if(!(await p.evaluate(()=> !!navigator.serviceWorker.controller))){
      await p.reload({waitUntil: 'load'});
      await p.waitForFunction(()=> !!navigator.serviceWorker.controller, null, {timeout: 20000}).catch(()=> null);
    }
    await p.waitForTimeout(1500);

    const info = await p.evaluate(async ()=>{
      const reg = await navigator.serviceWorker.getRegistration();
      const names = await caches.keys();
      const shell = names.find(n=> n.indexOf('e26-shell-') === 0);
      const keys = shell ? (await (await caches.open(shell)).keys()).map(r=> r.url) : [];
      const link = document.querySelector('link[rel="manifest"]');
      const mUrl = link ? new URL(link.getAttribute('href'), location.href).href : '';
      const m = mUrl ? await (await fetch(mUrl)).json() : {};
      const res = u=> new URL(u, mUrl).href;
      const icons = await Promise.all((m.icons || []).map(async i=> ({u: res(i.src), s: (await fetch(res(i.src))).status})));
      const touch = document.querySelector('link[rel="apple-touch-icon"]');
      const touchUrl = touch ? new URL(touch.getAttribute('href'), location.href).href : '';
      return {
        scope: reg ? reg.scope : '', script: reg && reg.active ? reg.active.scriptURL : '',
        controlled: !!navigator.serviceWorker.controller, keys,
        start: m.start_url ? res(m.start_url) : '', mscope: m.scope ? res(m.scope) : '', icons,
        touchUrl, touchStatus: touchUrl ? (await fetch(touchUrl)).status : 0,
        share: typeof shareUrlFor === 'function' ? shareUrlFor('a'.repeat(32)) : '',
      };
    });

    ck("the page loaded with no failed same-origin request", failed.length === 0, failed.slice(0, 6).join(", "));
    ck("no request left the app's folder (nothing root-absolute)", outside.length === 0, outside.slice(0, 6).join(", "));
    ck("the service worker is registered with the app's folder as its scope", info.scope === BASE, info.scope);
    ck("its script is the folder's own sw.js", info.script === BASE + 'sw.js', info.script);
    ck("and it controls the page", info.controlled, String(info.controlled));
    ck("the shell is cached under the folder (index.html and the icons)",
       info.keys.includes(BASE + 'index.html') && info.keys.includes(BASE + 'icon192v3.png'), info.keys.slice(0, 4).join(" "));
    ck("every shell entry is inside the folder", info.keys.length > 5 && info.keys.every(k=> k.startsWith(BASE)), info.keys.filter(k=> !k.startsWith(BASE)).join(" "));
    ck("the manifest's start_url is the folder", info.start === BASE, info.start);
    ck("the manifest's scope is the folder", info.mscope === BASE, info.mscope);
    ck("every manifest icon resolves inside the folder and loads",
       info.icons.length > 0 && info.icons.every(i=> i.u.startsWith(BASE) && i.s === 200), JSON.stringify(info.icons));
    ck("the home-screen icon (apple-touch-icon) loads from the folder", info.touchUrl.startsWith(BASE) && info.touchStatus === 200, info.touchUrl + " " + info.touchStatus);
    ck("a coach share link is built on the folder", info.share === BASE + '#share=' + 'a'.repeat(32), info.share);

    if(prefix !== '/'){
      console.log("\n3 - CONTROL: the sub-path server really refuses the root, so section 2 can fail");
      const st = await p.evaluate(async ()=> (await fetch('/icon192v3.png')).status);
      ck("a root-absolute /icon192v3.png is a 404 there", st === 404, st);
      ck("and that request was counted as leaving the folder", outside.includes('/icon192v3.png'), outside.join(" "));
    }
    await ctx.close();
  }
}finally{
  await b.close();
  servers.forEach(s=> s.close());
}
console.log(bad ? "BROKEN: " + bad : "all good");
process.exit(bad ? 1 : 0);
