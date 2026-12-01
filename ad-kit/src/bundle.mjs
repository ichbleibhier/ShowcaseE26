/* Turning the real app into one standalone page per screen.

   serve()     a static server over the repository, with byte ranges (video needs them),
               that logs every path a page asks for.
   discover()  plays a screen's scenario once over that server, in discovery mode, and
               returns exactly the files it used: those, and only those, are inlined.
   bundle()    writes screens/<id>/index.html: the app's index.html with its stylesheets,
               scripts and fonts inlined, the runtime and the scenario in front of it,
               and the fixture and the assets it used carried in __ADK_CFG.

   Nothing in the project outside ad-kit/ is changed: the app's files are read, and the
   copy that goes into the page is what is adjusted. */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join, normalize, dirname } from 'node:path';
import { chromium } from '../../tests/specs/_e26.mjs';

export const REPO = new URL('../../', import.meta.url).pathname.replace(/\/$/, '');
export const KIT = join(REPO, 'ad-kit');
export const VIEW = {width: 393, height: 852, deviceScaleFactor: 3};
export const GL_ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'];

const MIME = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.webm': 'video/webm', '.ttf': 'font/ttf', '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg', '.rays': 'application/octet-stream', '.webmanifest': 'application/manifest+json'};
export const mimeOf = f=> MIME[extname(f)] || 'application/octet-stream';

/* ---------- scenarios ---------- */
export function readScenario(file){
  const src = readFileSync(file, 'utf8');
  const m = src.match(/\/\*\s*@adk\s*(\{[\s\S]*?\})\s*\*\//);
  if(!m) throw new Error('no @adk header in ' + file);
  return Object.assign({file, src}, JSON.parse(m[1]));
}

/* ---------- the server ---------- */
export async function serve(pages = {}){
  const log = new Set();
  const srv = createServer(async (q, r)=>{
    const u = decodeURIComponent(q.url.split('?')[0]);
    // generated pages are served at the root, so the app's relative paths resolve
    if(pages[u]){ r.writeHead(200, {'content-type': 'text/html'}); r.end(pages[u]); return; }
    const rel = u === '/' ? 'index.html' : u.replace(/^\//, '');
    const f = join(REPO, normalize(rel));
    if(!f.startsWith(REPO)){ r.writeHead(403); r.end(); return; }
    try{
      const bytes = await readFile(f);
      log.add(rel);
      const type = mimeOf(f);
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
  return {base: 'http://127.0.0.1:' + srv.address().port + '/', log, close: ()=> srv.close()};
}

/* ---------- the page ---------- */
const read = p=> readFileSync(join(REPO, p), 'utf8');
const b64 = p=> readFileSync(join(REPO, p)).toString('base64');
const dataUri = p=> 'data:' + mimeOf(p) + ';base64,' + b64(p);

/* Stylesheets: every url() resolved against the sheet's own folder and inlined. */
function inlineCss(css, fromDir){
  return css.replace(/url\((['"]?)([^)'"]+)\1\)/g, (m, q, u)=>{
    if(/^(data:|https?:|#)/.test(u)) return m;
    const p = normalize(join(fromDir, u.replace(/[?#].*$/, '')));
    return existsSync(join(REPO, p)) ? 'url(' + q + dataUri(p) + q + ')' : m;
  });
}

function plexCss(){
  const dir = 'ad-kit/fonts';
  return read(join(dir, 'plex.css')).replace(/url\(([^)]+)\)/g, (m, f)=> 'url(' + dataUri(join(dir, f)) + ')');
}

/* The head and body of the app, made standalone. */
export function appHtml(){
  let h = read('index.html');
  const drop = [
    /<link rel="apple-touch-icon"[^>]*>\n?/, /<link rel="icon" type="image\/png"[^>]*>\n?/g, /<link rel="manifest"[^>]*>\n?/,
    /<link rel="preconnect"[^>]*>\n?/g,
    /<link href="https:\/\/fonts\.googleapis\.com[^>]*>\n?/, /<noscript><link href="https:\/\/fonts\.googleapis\.com[^<]*<\/noscript>\n?/
  ];
  for(const re of drop){
    const before = h; h = h.replace(re, '');
    if(before === h) throw new Error('bundle: expected to find ' + re + ' in index.html');
  }
  h = h.replace(/<link rel="stylesheet" href="(glass\/[^"]+\.css)">/g, (m, p)=>
    '<style data-from="' + p + '">\n' + inlineCss(read(p), dirname(p)) + '\n</style>');
  h = h.replace(/<script src="(glass\/[^"]+\.js)"><\/script>/g, (m, p)=>{
    let js = read(p);
    if(p === 'glass/refraction.js'){
      const a = "new URL('refraction-data.js', document.currentScript.src)";
      if(!js.includes(a)) throw new Error('bundle: refraction.js worker URL changed');
      js = js.replace(a, "'glass/refraction-data.js'");          // an inline script has no src
    }
    return '<script data-from="' + p + '">\n' + js.replace(/<\/script/gi, '<\\/script') + '\n</script>';
  });
  // the app's own <style> block: its @font-face and any url() it carries
  h = h.replace(/<style>([\s\S]*?)<\/style>/, (m, css)=> '<style>' + inlineCss(css, '.') + '</style>');
  // parsed markup asks for these before any script can map them
  h = h.replace(/(\b(?:src|href|poster)=)"((?:assets|glass)\/[^"]+)"/g, (m, a, p)=>
    existsSync(join(REPO, p.replace(/[?#].*$/, ''))) ? a + '"' + dataUri(p.replace(/[?#].*$/, '')) + '"' : m);
  return h;
}

export function pageHtml(sc, {fixture, research, assets, discover}){
  const cfg = {id: sc.id, title: sc.title, duration: sc.duration, still: sc.still, seed: sc.seed || 26026,
    now: fixture.now, fixture: fixture.state, research: research || null, keepSplash: !!sc.keepSplash,
    keepImporter: !!sc.keepImporter, discover: !!discover, assets: {}};
  for(const p of assets || []){
    if(!existsSync(join(REPO, p))) continue;
    cfg.assets[p] = {type: mimeOf(p), b64: b64(p)};
  }
  const head = '<script>window.__ADK_CFG = ' + JSON.stringify(cfg).replace(/<\/script/gi, '<\\/script') + ';</script>\n'
    + '<script data-from="ad-kit/src/runtime.js">\n' + read('ad-kit/src/runtime.js') + '\n</script>\n'
    + '<script data-from="' + sc.file.slice(REPO.length + 1) + '">\n' + sc.src + '\n</script>\n'
    + '<style data-from="ad-kit/fonts/plex.css">\n' + plexCss() + '\n</style>\n';
  return appHtml().replace(/<head>/, '<head>\n' + head);
}

/* ---------- discovery ---------- */
export async function discover(sc, ctx){
  const srv = await serve({'/__adk-discover.html': pageHtml(sc, Object.assign({}, ctx, {assets: [], discover: true}))});
  const rel = '__adk-discover.html';
  const b = await chromium.launch({args: GL_ARGS});
  const p = await b.newPage({viewport: {width: VIEW.width, height: VIEW.height}, deviceScaleFactor: 1});
  const errors = [];
  p.on('pageerror', e=> errors.push(e.message));
  await p.goto(srv.base + rel);
  await p.waitForFunction(()=> document.documentElement.dataset.adkReady === '1', null, {timeout: 120000});
  await p.evaluate(d=> window.seek(d), sc.duration);
  await p.evaluate(()=> window.seek(0)).catch(()=>{});       // a reload, to see what boot asks for
  await p.waitForFunction(()=> document.documentElement.dataset.adkReady === '1', null, {timeout: 120000}).catch(()=>{});
  await b.close();
  srv.close();
  const used = [...srv.log].filter(p=> /^(assets|glass)\//.test(p) && !/\.(css)$/.test(p));
  // the worker's script is always needed where the lens is
  if(used.some(p=> /glass-refraction\//.test(p)) && !used.includes('glass/refraction-data.js')) used.push('glass/refraction-data.js');
  return {used: used.sort(), errors};
}
