/**
 * Element 26 — offline service worker
 *
 * WHY THIS EXISTS. Every workout you log is already written to localStorage on the
 * device and nothing about logging needs a network. But without a service worker the
 * browser still has to FETCH the app before it can run it, so a gym with no signal meant
 * a blank ERR_INTERNET_DISCONNECTED page and no way to log the session sitting in front
 * of you. The data was never the problem; loading the thing that reads it was.
 *
 * WHAT IS CACHED, AND WHAT IS DELIBERATELY NOT
 *
 *   the app shell   index.html, the icons, the manifest. Precached on install, so the
 *                   very first launch after an update is already good for the next
 *                   session even if that one happened over wifi you no longer have.
 *   the fonts       Google's CSS and the font files behind it, cached as they are used.
 *                   The CSS variables all carry real fallback stacks, so a cold cache
 *                   offline degrades to system fonts rather than breaking; caching them
 *                   just means it looks right rather than merely working.
 *   NOT the APIs    The plan reader and the account service go straight to the network,
 *                   untouched. Both already fail gracefully and say so in words, and a
 *                   cached answer from either would be actively wrong: a stale training
 *                   plan, or somebody else's sync state.
 *
 * CACHE-FIRST, NOT NETWORK-FIRST, and that is the whole design decision. Network-first
 * would keep you on the newest build at the cost of waiting for the network on every
 * single launch — which is exactly the moment this is meant to protect, in a basement
 * gym on one bar. So the cached copy is served immediately and a fresh one is fetched in
 * the background for next time. The cost is that an update lands one launch late, which
 * is why the page is told when that happens instead of being left to wonder.
 */
/* THE SAME STRING AS THE APP'S APP_VERSION, and it did not use to be: this was its own
   count and had reached 53.6 while the app was on 60.6, so neither number could be read
   against the other. See the note on APP_VERSION in index.html for the scheme. The cache
   names below are compared with !== and swept by prefix, so nothing here parses it. */
const VERSION = "2026.12.17.3";
const SHELL = "e26-shell-v" + VERSION;
const RUNTIME = "e26-runtime-v" + VERSION;
/* THE GLASS VIDEOS GET A CACHE OF THEIR OWN, AND IT OUTLIVES A RELEASE.

   They were left to the browser's HTTP cache, which on iOS does not reliably keep video.
   Every tab switch tears the scene down, so every visit downloaded the clip again (half a
   megabyte to three) and the shape sat still until it arrived: a second on wifi, much
   longer on a weak signal, and sometimes never within the time the app waits. The files
   do not change between releases, so the name carries no version and the sweep on
   activate leaves it alone. A changed clip would need a new file name or a bump here. */
const MEDIA = "e26-media-v1";

/* Relative, deliberately: this app is served from a project subpath
   (…github.io/ShowcaseE26/) and these resolve against the worker's own scope, so the
   same file works there, at a domain root, and on localhost with no edit. */
const SHELL_URLS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon180v3.png",
  "./icon192v3.png",
  "./icon512v3.png",
  "./assets/ui/mark-sphere.webp",
  /* The interface sounds. Small, four of them, and precached for the same reason the shell
     is: a click that arrives a beat late because it is being fetched is worse than silence,
     and a basement gym with no signal must not turn the app mute. */
  "./sound/intro.mp3",
  "./sound/press.mp3",
  "./sound/press-today.mp3",
  "./sound/press-workout.mp3",
  "./sound/press-history.mp3",
  "./sound/press-body.mp3",
  "./sound/press-program.mp3",
  "./sound/tap.mp3",
  "./sound/pop.mp3",
  "./sound/notice.mp3",
  /* THE DARK GLASS DESIGN: its code and its typeface, and deliberately nothing else.

     These nine are 250 KB together and the app cannot draw a screen correctly without
     them, so they belong in the shell beside index.html: a first launch with no signal
     has to come up looking like Element 26, not like unstyled HTML in a fallback font.

     THE ART IS NOT HERE, and that is the decision. assets/ is 17 MB — videos, 36-frame
     spin sheets, heroes. Precaching it would mean an install that fails on a bad
     connection, and it would put 17 MB into a storage budget this app has a whole
     screen about. Every same-origin request already falls through to
     staleWhileRevalidate below, so each piece of art is cached the first time it is
     actually shown, on the screens that actually show it, and is offline from then on.
     A screen seen once works in the basement; one never opened costs nothing. */
  "./glass/tokens.css",
  "./glass/glass.css",
  "./glass/intro.css",
  "./glass/glass-config.js",
  "./glass/layout.js",
  "./glass/refraction.js",
  "./glass/refraction-data.js",
  "./glass/glass-motion.js",
  "./glass/scene.js",
  "./glass/glass3d.js",
  "./glass/intro.js",
  /* FE. Two small scripts, 13 KB together, that index.html loads on every launch. The art
     is NOT here and follows the rule the videos and heroes follow: it is 4 MB, it is
     fetched by the player only when a figure is actually drawn, and staleWhileRevalidate
     below keeps each portrait from the first time it is shown. The scripts have to be in
     the shell because a launch with no signal that cannot read them throws at the script
     tag rather than quietly going without a companion (tests/specs/offlinelaunch.mjs). */
  "./fe/fe.js",
  "./fe/movement.js",
  /* The splash's liquid: it plays on every launch, so it is part of the shell. */
  "./assets/fonts/InstrumentSans.ttf",
  /* Phase W3: the editorial display face (display words and figures). */
  "./assets/fonts/InterDisplay-Bold.woff2",
  "./assets/fonts/InterDisplay-ExtraBold.woff2"
];

/* Hosts whose responses must always come from the network. Checked by hostname rather
   than by matching the whole URL, so a Worker moving to a custom domain is one line. */
const NEVER_CACHE = [
  "element26-gemini.ferbyablon.workers.dev",
  "element26-accounts.ferbyablon.workers.dev",
  "generativelanguage.googleapis.com"
];
/* Kept only so a stale page from an older build that still asks Google for type is served
   from cache; the current build makes no font-host request at all. */
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", event=>{
  event.waitUntil((async ()=>{
    const cache = await caches.open(SHELL);
    /* Individually rather than cache.addAll, because addAll is atomic: one 404 on one
       icon and the entire install rejects, leaving no offline support at all rather than
       slightly incomplete offline support. */
    await Promise.all(SHELL_URLS.map(u=>
      cache.add(new Request(u, {cache:"reload"})).catch(()=>{})
    ));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event=>{
  event.waitUntil((async ()=>{
    const names = await caches.keys();
    const stale = names.filter(n=> n.startsWith("e26-") && n !== SHELL && n !== RUNTIME && n !== MEDIA);
    await Promise.all(stale.map(n=> caches.delete(n)));
    await self.clients.claim();
    /* Tell any open page that this was an UPDATE rather than a first install — the
       presence of an older cache is the only reliable signal of that from in here. */
    if(stale.length){
      const clients = await self.clients.matchAll({type:"window"});
      clients.forEach(c=> c.postMessage({type:"e26-updated", version:VERSION}));
    }
  })());
});

self.addEventListener("message", event=>{
  if(!event.data) return;
  if(event.data.type === "e26-skip-waiting") self.skipWaiting();
  /* THE SPLASH ASKS FOR THE GLASS VIDEOS. One at a time, so a phone on a weak signal is
     not asked to open a dozen downloads at once, and only same-origin clips, so a message
     cannot make this worker fetch anything else. Clips already cached cost one lookup. */
  /* THE ART THE FIRST VISIT ALREADY SHOWED. A page's very first load happens before this
     worker controls it, so the heroes and shapes it drew went straight to the network and
     were never cached; with the signal gone the same screen came back without its art. The
     page lists the stills it has already loaded and they are stored here, once, as images
     only (the clips go through e26-warm-media), same-origin under assets/, a bounded few. */
  if(event.data.type === "e26-warm-art" && Array.isArray(event.data.urls)){
    const urls = event.data.urls.filter(u=>{
      try{ const x = new URL(u, self.location.href);
        return x.origin === self.location.origin && /\/assets\/.*\.(webp|png|jpg|svg)$/.test(x.pathname); }
      catch(e){ return false; }
    }).slice(0, 60).map(u=> new URL(u, self.location.href).href);
    event.waitUntil((async ()=>{
      const cache = await caches.open(SHELL);
      for(const u of urls){
        try{ if(await cache.match(u)) continue;
          const res = await fetch(u, {credentials:"same-origin"});
          if(res && res.status === 200) await cache.put(u, res);
        }catch(e){}
      }
    })());
  }
  if(event.data.type === "e26-warm-media" && Array.isArray(event.data.urls)){
    const urls = event.data.urls.filter(u=>{
      try{ const x = new URL(u, self.location.href);
        return x.origin === self.location.origin && /\.(mp4|webm)$/.test(x.pathname); }
      catch(e){ return false; }
    }).slice(0, 40).map(u=> new URL(u, self.location.href).href);
    event.waitUntil((async ()=>{ for(const u of urls) await fillMedia(u); })());
  }
  /* WHICH BUILD IS ACTUALLY SERVING. Not always the one the page thinks: a cached shell
     is one launch behind by design, so "the app says 8.9 and the worker says 7.2" is the
     explanation for a whole class of "I updated and nothing changed". A bug report is
     exactly where that belongs, so the page can ask. */
  if(event.data.type === "e26-version"){
    /* Down the supplied port first. On a FIRST load there is no controller yet — the
       worker is active but has not taken over the page — so a reply addressed to
       event.source arrives nowhere, and the one launch where a version mismatch is most
       likely is the one launch that could not report it. A MessageChannel does not care
       whether anybody is controlling anything. */
    const reply = {type:"e26-version", version:VERSION};
    if(event.ports && event.ports[0]) event.ports[0].postMessage(reply);
    else if(event.source) event.source.postMessage(reply);
  }
});

/* =====================================================================
   PUSH

   WHY THE PUSH CARRIES NO PAYLOAD. An encrypted Web Push payload is aes128gcm keyed off
   the subscription's p256dh/auth pair, and getting that wrong fails silently at the
   browser rather than at the sender. It is also the only part of this that would need
   the account service to hold key material belonging to a device. A payload-less push is
   a plain signed POST with no body: the push service wakes this worker, and the worker
   asks the account service what the notification actually says. The text therefore lives
   on the server for the few seconds between the two, and nowhere else.

   THE TOKEN IS NOT THE ACCOUNT KEY. The page writes a random per-subscription token into
   a Cache entry that only this worker's origin can read. It buys exactly one thing —
   "read and clear the notification waiting for me" — and it is minted and thrown away
   with the subscription. The recovery key never comes in here, so a worker that leaks
   cannot read a training log.

   A PUSH EVENT MUST END IN A NOTIFICATION. Every browser that implements this treats a
   push handled without showing one as abuse, and Safari in particular will drop the
   subscription for it. So every path below ends at showNotification(), including the
   ones where the fetch failed and we genuinely do not know what to say. */
const PUSH_API = "https://element26-accounts.ferbyablon.workers.dev";
const PUSH_TOKEN_CACHE = "e26-push";
const PUSH_TOKEN_URL = "./__e26_push_token";

async function pushToken(){
  try{
    const cache = await caches.open(PUSH_TOKEN_CACHE);
    const hit = await cache.match(PUSH_TOKEN_URL);
    if(!hit) return "";
    return (await hit.text()).trim();
  }catch(e){ return ""; }
}

/* WHAT THE APP ALREADY KNEW, kept where this worker can reach it.

   The reminder's words are worked out by the app when it posts its schedule — the day's
   name, the opening lift and its load, whether this is the last session of the cycle. The
   only way in here used to be asking the server at delivery time, so any failure of that
   one request produced the generic line below instead. This reads the copy the app left
   in the cache and picks the reminder nearest to now.

   Deliberately tolerant about time and deliberately bounded: a push can be held by Do Not
   Disturb or a sleeping phone for a while, so anything within three hours either side
   counts, and anything older than a day is treated as stale and ignored rather than
   announcing a session from last week. */
const PUSH_PLAN_URL = "./__e26_push_plan";
const PLAN_NEAR_MS = 3 * 60 * 60 * 1000;
const PLAN_STALE_MS = 24 * 60 * 60 * 1000;
async function plannedNotification(){
  try{
    const cache = await caches.open(PUSH_TOKEN_CACHE);
    const hit = await cache.match(PUSH_PLAN_URL);
    if(!hit) return null;
    const plan = await hit.json();
    if(!plan || !Array.isArray(plan.items) || !plan.items.length) return null;
    if(Date.now() - Number(plan.at || 0) > PLAN_STALE_MS) return null;
    const now = Date.now();
    let best = null, bestGap = Infinity;
    plan.items.forEach(it=>{
      if(!it || !it.title) return;
      const gap = Math.abs(Number(it.at || 0) - now);
      if(gap < bestGap){ bestGap = gap; best = it; }
    });
    if(!best || bestGap > PLAN_NEAR_MS) return null;
    return {title: best.title, body: best.body || "", tag: best.tag || ("e26-" + (best.kind || "reminder"))};
  }catch(e){ return null; }
}

async function pendingNotification(){
  const t = await pushToken();
  if(!t) return null;
  try{
    const res = await fetch(PUSH_API + "/push/pending?t=" + encodeURIComponent(t), {cache:"no-store"});
    if(!res.ok) return null;
    const j = await res.json();
    if(j && j.title) return j;
  }catch(e){}
  return null;
}

self.addEventListener("push", event=>{
  event.waitUntil((async ()=>{
    let n = null;
    /* Nothing sends a payload today, but honouring one costs three lines and means a
       future sender can skip the round trip without another worker release. */
    try{ if(event.data) n = event.data.json(); }catch(e){ n = null; }
    if(!n || !n.title) n = await pendingNotification();
    /* The server is asked first, because it knows which of several reminders is actually
       due. This is the same text by another route, for when that request cannot be made
       or the queue has already expired. */
    if(!n || !n.title) n = await plannedNotification();
    /* THE LAST-RESORT TEXT, and it says something rather than saying the app's name.
       The device already tells you which app a notification came from — that line is the
       operating system's and cannot be removed — so spending the title on the same word
       is a notification whose entire content is "Element 26. Element 26." */
    if(!n || !n.title) n = {title:"Your next session is up", body:""};
    await self.registration.showNotification(String(n.title), {
      body: String(n.body || ""),
      /* One tag for the lot: a reminder that arrives while yesterday's is still on the
         lock screen should replace it, not stack. */
      tag: String(n.tag || "e26-reminder"),
      /* AND IT HAS TO BE FELT, not just seen. The rest alert is the whole reason this path
         exists for somebody whose phone is in their pocket between sets, and a silent entry
         on a lock screen is not an alert. renotify goes with the tag: a replacement should
         still buzz rather than swapping itself in quietly. */
      renotify: true,
      vibrate: [120, 80, 120],
      icon: "./icon192v3.png",
      badge: "./icon192v3.png",
      data: {url: String(n.url || "./")}
    });
  })());
});

self.addEventListener("notificationclick", event=>{
  event.notification.close();
  const want = (event.notification.data && event.notification.data.url) || "./";
  event.waitUntil((async ()=>{
    /* THE URL COMES FROM WHOEVER SENT THE PUSH, so it is resolved and then checked
       against this worker's own scope rather than trusted. A notification that can
       navigate somebody anywhere is a redirect with a badge on it; and the honest case
       is duller than the malicious one — the app is served from a project subpath, so a
       sender that innocently says "/" means the domain root, which is not the app. */
    let target = self.registration.scope;
    try{
      const u = new URL(want, self.registration.scope);
      if(u.href.indexOf(self.registration.scope) === 0) target = u.href;
    }catch(e){}
    const clients = await self.clients.matchAll({type:"window", includeUncontrolled:true});
    /* Focus what is already open rather than opening a second copy. On iOS a Home Screen
       app has exactly one window and reopening it would restart an in-progress workout's
       view for no reason. */
    for(const c of clients){
      if(c.url.indexOf(self.registration.scope) === 0 && "focus" in c) return c.focus();
    }
    if(self.clients.openWindow) return self.clients.openWindow(target);
  })());
});

/* Serve from cache, then refresh the cache in the background for next time.
   The FetchEvent is passed in rather than closed over so the background refresh can be
   handed to event.waitUntil(): returning the cached hit ends the event, and without
   waitUntil the browser is entitled to kill the worker before the refresh lands, which
   would quietly turn stale-while-revalidate into stale-forever. */
/* GLASS VIDEO, FROM THE CACHE, IN THE PIECES SAFARI ASKS FOR.

   A <video> asks for byte ranges, and Safari will not play a clip whose range request
   is answered with the whole file. So a cached clip is answered with exactly the bytes
   asked for, as a 206. The first time a clip is seen it streams from the network as
   before, untouched, while one whole copy is fetched alongside it for next time.
   Cache Storage cannot hold a partial response, which is why the copy is fetched whole. */
const MEDIA_FILLING = new Map();
function fillMedia(url){
  if(MEDIA_FILLING.has(url)) return MEDIA_FILLING.get(url);
  const job = (async ()=>{
    const cache = await caches.open(MEDIA);
    if(await cache.match(url)) return;
    const res = await fetch(url, {credentials: "same-origin"});
    if(res && res.status === 200) await cache.put(url, res);
  })().catch(()=>{}).finally(()=> MEDIA_FILLING.delete(url));
  MEDIA_FILLING.set(url, job);
  return job;
}
async function mediaResponse(event, req){
  const cache = await caches.open(MEDIA);
  const hit = await cache.match(req.url);
  if(!hit){
    event.waitUntil(fillMedia(req.url));
    return fetch(req);
  }
  const range = req.headers.get("range");
  if(!range) return hit;
  const blob = await hit.blob();
  const size = blob.size;
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  if(!m) return hit;
  let start, end;
  if(m[1] === ""){                       // "bytes=-500": the last 500 bytes
    start = Math.max(0, size - Number(m[2] || 0));
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if(start >= size || start > end){
    return new Response(null, {status: 416, headers: {"Content-Range": "bytes */" + size}});
  }
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": hit.headers.get("Content-Type") || "video/mp4",
      "Content-Range": "bytes " + start + "-" + end + "/" + size,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes"
    }
  });
}

async function staleWhileRevalidate(event, request, cacheName){
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  const fetching = fetch(request).then(res=>{
    // opaque cross-origin responses are cacheable and still usable for fonts
    if(res && (res.ok || res.type === "opaque")) return cache.put(request, res.clone()).then(()=>res);
    return res;
  }).catch(()=> null);
  if(hit){ event.waitUntil(fetching); return hit; }
  const fresh = await fetching;
  if(fresh) return fresh;
  throw new Error("offline and not cached");
}

self.addEventListener("fetch", event=>{
  const req = event.request;
  if(req.method !== "GET") return;
  let url;
  try{ url = new URL(req.url); }catch(e){ return; }
  if(url.protocol !== "http:" && url.protocol !== "https:") return;

  // the plan reader and the account service are never intercepted
  if(NEVER_CACHE.indexOf(url.hostname) > -1) return;
  // Glass video: served from the media cache, by range (see mediaResponse).
  const video = /\.(mp4|webm)$/.test(url.pathname);
  if(video && url.origin === self.location.origin){
    event.respondWith(mediaResponse(event, req).catch(()=> fetch(req)));
    return;
  }

  /* A navigation is the one request that MUST resolve to something, or the person gets
     the browser's offline page instead of their training log. Cache-first against the
     precached shell, with index.html as the fallback for any in-app URL. */
  if(req.mode === "navigate"){
    event.respondWith((async ()=>{
      const cache = await caches.open(SHELL);
      const cached = await cache.match("./index.html") || await cache.match("./");
      if(cached){
        /* TELL THE PAGE WHEN A NEW ONE ARRIVES.

           Cache-first means the version you are looking at is always the one from last
           launch, and the fresh copy this fetch stores only becomes visible the NEXT
           time the app is opened. That is the right trade for an app you use in a gym
           with no signal — but done silently it looks exactly like a change that never
           shipped, which is how "it didn't push" gets said about a push that worked.

           So the shell is compared with the one already cached, and when it differs the
           open page is told. It is not reloaded from under you: doing that mid-session
           would tear down an in-progress workout to deliver a cosmetic change. The page
           says a new version is ready and leaves the moment to you. */
        /* THE SNAPSHOT IS TAKEN HERE, NOT INSIDE THE FETCH, and that is the whole fix
           for "it says there is an update every single launch".

           `cached` is about to be handed to respondWith, and the browser consumes its
           body to render the page. The comparison below used to clone it AFTER the
           network round trip had come back — by which time the body was already spent,
           so the clone threw, the catch swallowed it, and `changed` kept its optimistic
           default of true. Every launch, on every build, the app announced an update to
           itself. Cloning before the response leaves this scope costs nothing and is the
           only moment the body is still untouched. */
        const snapshot = cached.clone();
        event.waitUntil(fetch(req).then(async res=>{
          if(!res || !res.ok) return;
          /* Copies for the cache, taken before anything reads a body: put() consumes the
             response it is given, and so does text(). */
          const forIndex = res.clone(), forRoot = res.clone();
          /* NOT BEING ABLE TO TELL IS NOT EVIDENCE OF AN UPDATE. If either body cannot be
             read the honest answer is silence — a notice that fires when the check fails
             is indistinguishable from one that fires when the check succeeds, which is
             how this got shipped in the first place. */
          let changed = false;
          try{
            const [was, now] = await Promise.all([snapshot.text(), res.text()]);
            changed = was !== now;
          }catch(e){ changed = false; }
          await cache.put("./index.html", forIndex);
          /* Both keys the lookup above will try, so the next launch cannot compare a
             fresh shell against a copy of the directory URL left over from install. */
          await cache.put("./", forRoot).catch(()=>{});
          if(changed){
            const clients = await self.clients.matchAll({type:"window"});
            clients.forEach(c=> c.postMessage({type:"e26-shell-updated"}));
          }
        }).catch(()=>{}));
        return cached;
      }
      try{ return await fetch(req); }
      catch(e){
        return new Response(
          "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'>"
          + "<style>body{background:#0e0e10;color:#e8e6e1;font:16px/1.5 -apple-system,system-ui,sans-serif;"
          + "display:grid;place-items:center;height:100dvh;margin:0;text-align:center;padding:24px}</style>"
          + "<div><p>Element 26 hasn't finished saving itself for offline use yet.</p>"
          + "<p style='color:#9b9892'>Open it once with a connection and it will work without one after that.</p></div>",
          {headers:{"Content-Type":"text/html; charset=utf-8"}});
      }
    })());
    return;
  }

  if(FONT_HOSTS.indexOf(url.hostname) > -1){
    event.respondWith(staleWhileRevalidate(event, req, RUNTIME).catch(()=> fetch(req)));
    return;
  }
  if(url.origin === self.location.origin){
    event.respondWith(staleWhileRevalidate(event, req, SHELL).catch(()=> fetch(req)));
  }
});
