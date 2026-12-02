/* Turn the app into one self-contained file per screen.

   The requirement is zero network requests, and the app reaches the network four
   different ways. Each needs its own answer:

     <link> to Google Fonts     — replaced with @font-face over base64 woff2
     <link>/<script> to glass/  — inlined as <style>/<script>
     url(...) inside CSS        — rewritten to data URIs (only three, all static)
     img.src / video.src = ...  — BUILT AT RUNTIME from template strings, so no text
                                  substitution can reach them. Patched instead: the
                                  src setter on the three element prototypes consults
                                  an inlined path→dataURI map before the browser ever
                                  sees a URL.
     fetch('....rays')          — same map, via a fetch shim.

   The map holds only what the screen actually asked for when probed, because the asset
   folder is 79 MB and no screen touches more than about ten of it.
*/
import { readFileSync, existsSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const REPO = join(HERE, '..', '..');
const KIT = join(HERE, '..');

const MIME = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.avif': 'image/avif', '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg',
  '.json': 'application/json', '.rays': 'application/octet-stream' };

const dataURI = (abs) => {
  const b = readFileSync(abs);
  return `data:${MIME[extname(abs)] || 'application/octet-stream'};base64,${b.toString('base64')}`;
};

/* ---------------------------------------------------------------- fonts */
export function fontFaceCSS() {
  /* fonts/plex.css declares the exact families, weights and subsets index.html asks
     Google for, with the woff2 files beside it; each url() is replaced by the bytes
     themselves so the page asks for nothing. Instrument Sans is added the same way,
     because glass/tokens.css reaches for it by url() too. All three are SIL OFL 1.1 —
     see fonts/OFL.txt. */
  const css = readFileSync(join(KIT, 'fonts', 'plex.css'), 'utf8');
  const out = css.replace(/url\(([A-Za-z0-9._-]+\.woff2)\)/g, (m, file) => {
    const f = join(KIT, 'fonts', file);
    if (!existsSync(f)) throw new Error('ad-kit: fonts/plex.css names a missing file: ' + file);
    return `url(${dataURI(f)})`;
  });
  const inst = dataURI(join(KIT, 'fonts', 'InstrumentSans.ttf'));
  return out + `\n@font-face{font-family:'Instrument Sans';src:url(${inst}) format('truetype');` +
    `font-weight:100 900;font-display:block}\n`;
}

/* ----------------------------------------------------- the research feed, offline */
/* The feed is fetched from a worker and kept in localStorage; with the network blocked
   there is nothing to fetch, so the screen correctly shows its "try again" state. The
   kit's own snapshot is seeded instead: real papers taken from the live feed, with
   their real journals and DOIs, so the card on screen cites something that exists. */
export function researchCache() {
  const fx = JSON.parse(readFileSync(join(KIT, 'fixture/research-feed.json'), 'utf8'));
  return { papers: fx.papers, at: fx.at };
}

/* ------------------------------------------------- what the probe cannot know */
/* The probe records what one run actually requested, and two things make that run's
   list narrower than the page's needs.

   THE DAY. Hero art is named after the day in the cycle (hero-today-{day}), and the
   probe ran on the real clock while the kit runs on a frozen epoch. A different day
   means a different file, so every day's art is included.

   THE FORMAT. glass-motion picks between .avif, .mp4 and .webm by what the browser
   says it can play, and the kit records over file:// where that answer differs. The
   siblings of each probed file — same folder, same basename, the extensions the app
   swaps between — are included for the same reason.

   This is still far from inlining the 79 MB folder: it adds the handful of variants of
   files a screen already asked for, not the rest of the library. */
const DAYS = ['push-a', 'push-b', 'pull-a', 'pull-b', 'legs-a', 'legs-b'];
const SIBLING_EXT = ['.webp', '.avif', '.png', '.mp4', '.webm'];

/* The app's own manifest of its art. layout.js is a plain script that assigns
   window.GLASS_LAYOUT, so it is evaluated against a stub rather than parsed: every
   string in it that names a file under assets/ is art this screen's tab may ask for,
   whatever codec the browser picks and whatever day it is. Probing alone missed these
   — a single run chooses one variant of each — which is how a screen ended up
   recording with its hero poster absent. */
let LAYOUT = null;
function layoutArt() {
  if (LAYOUT) return LAYOUT;
  const src = readFileSync(join(REPO, 'glass/layout.js'), 'utf8');
  const win = {};
  new Function('window', src)(win);
  const L = win.GLASS_LAYOUT || {};
  const walk = (node, into) => {
    if (typeof node === 'string') { if (node.startsWith('assets/')) into.add(node.split('?')[0]); return; }
    if (node && typeof node === 'object') for (const v of Object.values(node)) walk(v, into);
  };
  const shapes = new Set(); walk(L.shapes, shapes);
  const screens = {};
  for (const [k, v] of Object.entries(L.screens || {})) {
    const set = new Set(shapes); walk(v, set); screens[k] = set;
  }
  LAYOUT = { shapes, screens };
  return LAYOUT;
}

/* Which screens still draw glass. The 2026.12.02 redesign cut it back to these; every
   other tab is a compact title with no hero and no shapes. layout.js still carries art
   for all of them, so taking its word for it inlined tens of megabytes of hero video
   into pages that never ask for a frame of it. Read from the app rather than listed,
   so the kit follows the app if the set changes again. */
let LIVE = null;
function liveGlassScreens() {
  if (LIVE) return LIVE;
  const m = readFileSync(join(REPO, 'index.html'), 'utf8')
    .match(/window\.GLASS_LIVE_SCREENS\s*=\s*\[([^\]]*)\]/);
  if (!m) throw new Error('ad-kit: GLASS_LIVE_SCREENS has moved; the asset list depends on it');
  LIVE = new Set(m[1].split(',').map(x => x.trim().replace(/^["']|["']$/g, '')).filter(Boolean));
  return LIVE;
}

export function expandAssets(assets, tab, alsoArt = []) {
  const out = new Set();
  const art = layoutArt();
  const live = liveGlassScreens();
  /* A screen whose interaction leaves it needs the art of where it lands: Today ends by
     pressing Start workout, so the session's hero and turns are part of its page. */
  for (const t of [tab, ...alsoArt]) {
    if (!live.has(t)) continue;
    for (const a of (art.screens[t] || art.shapes)) out.add(a);
  }
  for (const rel of assets) {
    out.add(rel.replace(/^\//, '').split('?')[0]);
  }
  /* layout.js writes the day into the path as a literal {day}; the app substitutes it
     at render time. Every day of the cycle is included, because the hero the frozen
     clock lands on is not known here and the poster warmer asks for all six anyway. */
  for (const rel of [...out]) {
    if (!rel.includes('{day}')) continue;
    out.delete(rel);
    for (const d of DAYS) out.add(rel.split('{day}').join(d));
  }
  for (const rel of [...out]) {
    const dot = rel.lastIndexOf('.');
    if (dot < 0) continue;
    const stem = rel.slice(0, dot);
    for (const e of SIBLING_EXT) out.add(stem + e);
    out.add(stem + '-mask.png');
    /* hero-today-pull-b -> every day of the cycle */
    for (const d of DAYS) {
      if (!rel.includes(d)) continue;
      for (const d2 of DAYS) for (const e of SIBLING_EXT) out.add(stem.split(d).join(d2) + e);
    }
  }
  return [...out].filter(r => existsSync(join(REPO, r)));
}

/* ---------------------------------------------------------------- the page */
export function buildScreenHTML({ assets, harness, tab, alsoArt }) {
  let html = readFileSync(join(REPO, 'index.html'), 'utf8');

  /* 1. fonts: drop the preconnects and the Google stylesheet, add the inline faces */
  html = html.replace(/<link rel="preconnect"[^>]*>\s*/g, '');
  html = html.replace(/<link href="https:\/\/fonts\.googleapis\.com[^"]*"[^>]*>/g,
                      `<style id="adkit-fonts">${fontFaceCSS()}</style>`);

  /* 2. the manifest and the PNG icon links: a kit page is not an installable app and
        every one of these is a request. The inline SVG favicon stays — it is a data
        URI already and costs nothing. */
  html = html.replace(/<link rel="manifest"[^>]*>\s*/g, '');
  html = html.replace(/<link rel="(apple-touch-icon|icon)"[^>]*href="icon\d+v\d+\.png"[^>]*>\s*/g, '');

  /* 3. glass/*.css and glass/*.js, with their own url() refs resolved on the way in */
  html = html.replace(/<link rel="stylesheet" href="(glass\/[^"]+)">/g, (m, p) => {
    let css = readFileSync(join(REPO, p), 'utf8');
    css = css.replace(/url\(([^)'"]+\.(?:webp|png|ttf|svg|woff2))\)/g, (mm, rel) => {
      const abs = join(REPO, rel.replace(/^\.\.\//, ''));
      return existsSync(abs) ? `url(${dataURI(abs)})` : mm;
    });
    return `<style data-from="${p}">${css}</style>`;
  });
  /* The two assignments in glass-motion.js that build a CSS url() out of a template
     string. They cannot be intercepted at runtime, so they are rewritten here to ask
     the asset map first. A miss throws rather than quietly leaking a request: if the
     source moves, the build should stop, not ship a page that hits the network. */
  const GLASS_JS_PATCHES = {
    'glass/glass-motion.js': [
      ['img.style.backgroundImage = `url(${base}.webp)`;',
       "img.style.backgroundImage = 'url(\"' + (window.__adkitLook && window.__adkitLook(base + '.webp') || base + '.webp') + '\")';"],
      ['blur.style.webkitMaskImage = blur.style.maskImage = `url(${base}-mask.png)`;',
       "blur.style.webkitMaskImage = blur.style.maskImage = 'url(\"' + (window.__adkitLook && window.__adkitLook(base + '-mask.png') || base + '-mask.png') + '\")';"],
    ],
  };
  function patchGlassJS(p, js) {
    for (const [from, to] of GLASS_JS_PATCHES[p] || []) {
      if (!js.includes(from))
        throw new Error(`ad-kit: ${p} no longer contains the line the build rewrites:\n  ${from}`);
      js = js.split(from).join(to);
    }
    return js;
  }

  html = html.replace(/<script src="(glass\/[^"]+)"([^>]*)><\/script>/g, (m, p, attrs) => {
    let js = patchGlassJS(p, readFileSync(join(REPO, p), 'utf8'));
    if (p.endsWith('refraction.js')) {
      /* new URL('refraction-data.js', document.currentScript.src) cannot work once the
         script is inline: currentScript.src is ''. The worker's source is inlined as a
         Blob instead, which is also the only way a Worker loads at all from file://. */
      const workerSrc = readFileSync(join(REPO, 'glass/refraction-data.js'), 'utf8');
      js = js.replace("const workerUrl = new URL('refraction-data.js', document.currentScript.src);",
        'const workerUrl = URL.createObjectURL(new Blob([' + JSON.stringify(workerSrc) +
        "], {type:'text/javascript'}));");
    }
    return `<script data-from="${p}"${attrs}>${js}</script>`;
  });

  /* 4. any remaining url() in the page's own <style> blocks */
  html = html.replace(/url\((assets\/[^)'"]+)\)/g, (m, rel) => {
    const abs = join(REPO, rel);
    return existsSync(abs) ? `url(${dataURI(abs)})` : m;
  });

  /* 4b. src attributes written straight into the markup. The runtime hook cannot help
         here: the parser fetches them before a single script has executed. */
  html = html.replace(/src="(assets\/[^"$]+)"/g, (m, rel) => {
    const abs = join(REPO, rel);
    return existsSync(abs) ? `src="${dataURI(abs)}"` : m;
  });

  /* 4c. The one src built inside a template literal and written through innerHTML.
         The HTML parser sets that attribute itself, so neither the src property hook
         nor setAttribute() ever sees it — the request is already in flight by the time
         any script could look. Rewritten to ask the asset map while the string is
         still being built. Throws if the source moves, for the reason above. */
  {
    const from = 'src="assets/shapes/${art}.webp"';
    const to = 'src="${(window.__adkitLook && window.__adkitLook(\'assets/shapes/\' + art + \'.webp\'))'
             + ' || (\'assets/shapes/\' + art + \'.webp\')}"';
    if (!html.includes(from))
      throw new Error('ad-kit: index.html no longer contains the templated src the build rewrites: ' + from);
    html = html.split(from).join(to);
  }

  /* 5. the asset map plus the shims, injected BEFORE the app's own scripts so no
        request can slip out ahead of them */
  const map = {};
  for (const rel of expandAssets(assets, tab, alsoArt)) {
    const clean = rel.replace(/^\//, '');
    if (!/^(assets|sound)\//.test(clean)) continue;
    const abs = join(REPO, clean);
    if (existsSync(abs)) map[clean] = dataURI(abs);
  }
  const shim = `<script id="adkit-assets">
(function(){
  /* An account, written before the app's own scripts run.

     Without one the app shows the account-creation gate on every tab, which is what it
     is for: the screens behind it are private. The app reads localStorage once at
     startup (loadAccount), so this has to be in place by then — a harness that runs at
     the end of the body is already too late, and every screen records the signup form
     instead of itself. Same shape as the app's own specs use. */
  try{
    localStorage.setItem('e26.account', JSON.stringify(
      {id:'E26-7K4Q-2M18', key:'k'.repeat(32), name:'Fer', createdAt:1, cloud:false, ns:''}));
    localStorage.setItem('e26.ns0', 'E26-7K4Q-2M18');
    localStorage.setItem('e26.research.v1', ${JSON.stringify(JSON.stringify(researchCache()))});
  }catch(e){}

  var MAP = ${JSON.stringify(map)};
  /* Accept every spelling the app uses for the same file: bare, "./", or absolute. */
  function look(u){
    if(typeof u !== 'string') return null;
    if(u.slice(0,5) === 'data:') return null;
    var k = u.replace(/^\\.\\//,'').replace(/^\\//,'').split('?')[0].split('#')[0];
    var i = k.indexOf('assets/'); if(i > 0) k = k.slice(i);
    var j = k.indexOf('sound/');  if(j > 0 && i < 0) k = k.slice(j);
    return MAP[k] || null;
  }
  /* Video must not be served as a data: URI. Chromium will not play a multi-megabyte
     one in a <video>, so every turn quietly fell back to the animated AVIF still -
     which looks right but cannot be seeked, so the hero sat at whatever point of its
     loop it happened to reach and the same t drew two different pictures. A blob: URL
     plays, and a playing video is one pinAll can pause and position. Converted lazily
     and cached, because decoding every turn up front costs seconds per page. */
  var BLOBS = {};
  function asBlob(uri){
    if(BLOBS[uri]) return BLOBS[uri];
    var comma = uri.indexOf(',');
    var type = uri.slice(5, uri.indexOf(';'));
    var bin = atob(uri.slice(comma + 1));
    var buf = new Uint8Array(bin.length);
    for(var i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    return (BLOBS[uri] = URL.createObjectURL(new Blob([buf], {type: type})));
  }
  var look0 = look;
  look = function(u){
    var hit = look0(u);
    if(hit && hit.slice(0, 11) === 'data:video/') return asBlob(hit);
    return hit;
  };
  window.__adkitLook = look;
  /* Element sources are assigned at runtime from template strings, so the only place
     to intercept them is the property itself. */
  /* HTMLMediaElement is the one that matters for video and audio: 'src' is defined on
     it, not on HTMLVideoElement or HTMLAudioElement, so hooking only the subclasses
     found no descriptor and silently installed nothing — every turn video went
     straight to the network. */
  /* 'poster' is its own attribute on HTMLVideoElement, not a kind of src, so hooking
     src alone let every hero poster go to the network. */
  [['HTMLImageElement','src'],['HTMLMediaElement','src'],['HTMLSourceElement','src'],
   ['HTMLSourceElement','srcset'],['HTMLImageElement','srcset'],['HTMLVideoElement','poster']]
  .forEach(function(pair){
    var P = window[pair[0]] && window[pair[0]].prototype; if(!P) return;
    var d = Object.getOwnPropertyDescriptor(P, pair[1]); if(!d || !d.set) return;
    Object.defineProperty(P, pair[1], {
      configurable: true, enumerable: d.enumerable,
      get: function(){ return d.get.call(this); },
      set: function(v){ d.set.call(this, look(v) || v); }
    });
  });
  /* No hook for element.style: in Blink each CSS property is an own data property
     of the CSSStyleDeclaration instance, not an accessor on the prototype, so there is
     no setter to wrap. setProperty() can be wrapped and is; assignments like
     el.style.backgroundImage = ... are handled instead by rewriting the two places in
     glass-motion.js that make them (see patchGlassJS). */
  function swapUrls(v){
    return (typeof v === 'string' && v.indexOf('url(') >= 0)
      ? v.replace(new RegExp('url\\(([^)]+)\\)', 'g'), function(m, u){
          var hit = look(u.replace(/^['"]|['"]$/g, ''));
          return hit ? 'url("' + hit + '")' : m; })
      : v;
  }
  var setProp = CSSStyleDeclaration.prototype.setProperty;
  CSSStyleDeclaration.prototype.setProperty = function(n, v, pri){
    return setProp.call(this, n, swapUrls(v), pri);
  };

  var setAttr = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function(name, value){
    if(name === 'src' || name === 'href' || name === 'poster' || name === 'srcset'){
      var hit = look(value); if(hit) value = hit; }
    else if(name === 'style'){ value = swapUrls(value); }
    return setAttr.call(this, name, value);
  };
  var realFetch = window.fetch;
  window.fetch = function(input, init){
    var u = (typeof input === 'string') ? input : (input && input.url);
    var hit = look(u);
    if(hit){
      var bin = atob(hit.slice(hit.indexOf(',') + 1));
      var buf = new Uint8Array(bin.length);
      for(var i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      return Promise.resolve(new Response(buf, {status: 200}));
    }
    /* Nothing else may leave the page. A kit screen that quietly reaches the network
       would pass a visual check and fail the one that matters. */
    if(typeof u === 'string' && !/^data:|^blob:/.test(u))
      return Promise.reject(new Error('ad-kit: blocked network request ' + u));
    return realFetch.apply(this, arguments);
  };
  /* The service worker would fetch the shell on its own schedule. */
  if(navigator.serviceWorker){
    try{ Object.defineProperty(navigator, 'serviceWorker',
      {configurable:true, get:function(){ return {register:function(){ return Promise.reject(new Error('ad-kit: no sw')); },
        ready:new Promise(function(){}), addEventListener:function(){}, controller:null}; }}); }catch(e){}
  }
})();
</script>`;
  /* The first '</head>' in this file is inside a JS string (the app builds an export
     document as text), so replacing it injects the shim into a string literal. '<head>'
     at offset 33 is the real one and comes first, and right after it is where the shim
     has to run anyway — before any element with a src attribute is parsed. */
  html = html.replace('<head>', '<head>\n' + shim);

  /* 6. the harness and the scenario, last, so the app is fully defined */
  const endBody = html.lastIndexOf('</body>');
  html = html.slice(0, endBody) + harness + '\n' + html.slice(endBody);
  return html;
}
