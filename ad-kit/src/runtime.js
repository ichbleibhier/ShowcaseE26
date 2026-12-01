/* ELEMENT 26 AD KIT RUNTIME. Runs before any of the app's own code, in every screen page.

   The screens are the real app: index.html with its scripts, styles and art inlined, and
   this file in front of it. This file does four things.

   1. VIRTUAL TIME. Date, performance.now, setTimeout/setInterval, requestAnimationFrame
      and Math.random are replaced. Time only moves when seek() moves it, in fixed 1/60 s
      ticks from zero, so the state at t is the same however t was reached. Math.random
      is seeded and reset on every load.
   2. PINNING. Every CSS animation and transition is paused when it first appears and
      then driven from the virtual clock; videos are kept paused and their currentTime is
      set from the clock before each frame is drawn.
   3. NO RACES. Work the browser does in real time (image loads, video seeks, a worker
      unpacking History's light map, fonts) is tracked, and a tick does not end until it
      has finished, so it lands on the same tick every run. IntersectionObserver and
      ResizeObserver are replaced by versions that run inside the tick.
   4. NO NETWORK. Every asset path the app asks for is answered from the bundle (blob:
      URLs made from inlined data). The research feed is answered from the snapshot in
      the fixture. Anything else is refused and recorded in window.__adk.blocked.

   window.seek(t)  -> Promise: draws the exact state at t seconds.
   ?t=<seconds>    -> one frozen frame.
   window.__adk    -> {ready, t, duration, still, blocked, errors}
*/
(function(){
  "use strict";
  const CFG = window.__ADK_CFG || {};
  const realSetTimeout = window.setTimeout.bind(window);
  const realClearTimeout = window.clearTimeout.bind(window);
  const RealDate = window.Date;
  const realFetch = window.fetch.bind(window);
  const realRAF = window.requestAnimationFrame.bind(window);
  const FPS_TICK = 60;
  const T0 = CFG.now || RealDate.UTC(2026, 10, 30, 17, 30);
  const ADK = window.__adk = {ready: null, t: 0, tick: 0, duration: CFG.duration || 8,
    still: CFG.still || 0, blocked: [], errors: [], frozen: false, scenario: CFG.id || ""};
  addEventListener("error", e=> ADK.errors.push(String(e.message || e)));
  addEventListener("unhandledrejection", e=> ADK.errors.push("rejection: " + String(e.reason && e.reason.message || e.reason)));

  /* ---------- storage: a clean, known profile on every load ---------- */
  const seekAfterReload = (()=>{ try{ return sessionStorage.getItem("adk-seek"); }catch(e){ return null; } })();
  try{ sessionStorage.removeItem("adk-seek"); }catch(e){}
  try{
    localStorage.clear();
    localStorage.setItem("e26.account", JSON.stringify({id: "E26-SAMP-LE26", key: "s".repeat(32), name: "Sam", createdAt: 1, cloud: false, ns: ""}));
    localStorage.setItem("e26.ns0", "E26-SAMP-LE26");
  }catch(e){}

  /* ---------- 1. virtual time ---------- */
  let tick = 0;                                  // the clock, in 1/60 s ticks
  let nowMs = 0;                                 // ms since t=0, moved by timers within a tick
  const vNow = ()=> T0 + nowMs;
  class VDate extends RealDate {
    constructor(...a){ if(a.length === 0) super(vNow()); else super(...a); }
    static now(){ return vNow(); }
  }
  VDate.UTC = RealDate.UTC; VDate.parse = RealDate.parse;
  window.Date = VDate;
  try{ Object.defineProperty(performance, "now", {value: ()=> 1000 + nowMs, configurable: true}); }catch(e){}

  let seq = 1;
  const timers = new Map();                     // id -> {due, fn, args, every, order}
  window.setTimeout = (fn, ms, ...args)=>{
    const id = seq++;
    timers.set(id, {due: nowMs + Math.max(0, +ms || 0), fn, args, every: 0, order: id});
    return id;
  };
  window.setInterval = (fn, ms, ...args)=>{
    const id = seq++;
    const every = Math.max(1, +ms || 1);
    timers.set(id, {due: nowMs + every, fn, args, every, order: id});
    return id;
  };
  window.clearTimeout = window.clearInterval = id=>{ timers.delete(id); };
  const rafs = new Map();
  window.requestAnimationFrame = fn=>{ const id = seq++; rafs.set(id, fn); return id; };
  window.cancelAnimationFrame = id=>{ rafs.delete(id); };
  window.requestIdleCallback = fn=> window.setTimeout(()=> fn({didTimeout: false, timeRemaining: ()=> 50}), 1);
  window.cancelIdleCallback = id=> window.clearTimeout(id);

  let rngState = 0;
  const reseed = ()=>{ rngState = (CFG.seed || 26026) >>> 0; };
  reseed();
  Math.random = ()=>{
    rngState |= 0; rngState = rngState + 0x6D2B79F5 | 0;
    let t = Math.imul(rngState ^ rngState >>> 15, 1 | rngState);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };

  /* ---------- 3. tracking real async work ---------- */
  let pending = 0;
  const track = p=>{
    pending++;
    let done = false;
    const end = ()=>{ if(!done){ done = true; pending--; } };
    Promise.resolve(p).then(end, end);
    realSetTimeout(end, 4000);                  // nothing may hold the clock for ever
    return p;
  };
  const settle = async ()=>{
    for(let i = 0; i < 400 && pending > 0; i++) await new Promise(r=> realSetTimeout(r, 5));
    await new Promise(r=> realSetTimeout(r, 0));
  };

  /* ---------- 4. the bundle and the network ---------- */
  const ASSETS = CFG.assets || {};               // path -> {type, b64}
  const urls = {};
  const keyOf = u=>{
    if(typeof u !== "string" || !u) return null;
    if(/^(data|blob):/.test(u)) return null;
    let s = u;
    try{ const x = new URL(u, location.href);
      if(x.protocol === "file:" || x.origin === location.origin) s = x.pathname; else return null; }catch(e){}
    s = s.replace(/[?#].*$/, "");
    const m = s.match(/(?:^|\/)((?:assets|glass|sound|icon)[^]*)$/);
    const k = m ? m[1] : s.replace(/^\.?\//, "");
    return ASSETS[k] ? k : null;
  };
  const mapUrl = u=>{
    const k = keyOf(u);
    if(!k) return u;
    if(!urls[k]){
      const a = ASSETS[k], bin = atob(a.b64), n = bin.length, bytes = new Uint8Array(n);
      for(let i = 0; i < n; i++) bytes[i] = bin.charCodeAt(i);
      urls[k] = URL.createObjectURL(new Blob([bytes], {type: a.type}));
    }
    return urls[k];
  };
  ADK.mapUrl = mapUrl;
  /* A worker started from a file:// page cannot load blob: or file: URLs, so the
     worker's script, and anything handed to it to fetch, go as data: URLs instead. */
  const mapData = u=>{
    const k = keyOf(u);
    return k ? "data:" + ASSETS[k].type + ";base64," + ASSETS[k].b64 : u;
  };
  const mapCss = v=> typeof v === "string" ? v.replace(/url\((['"]?)([^)'"]+)\1\)/g, (m, q, u)=> "url(" + q + mapUrl(u) + q + ")") : v;
  const mapHtml = v=> typeof v === "string"
    ? v.replace(/(\b(?:src|href|poster)=)(["'])((?:assets|glass|sound)\/[^"']+)\2/g, (m, a, q, u)=> a + q + mapUrl(u) + q)
       .replace(/url\((['"]?)((?:assets|glass)\/[^)'"]+)\1\)/g, (m, q, u)=> "url(" + q + mapUrl(u) + q + ")")
    : v;
  ADK.mapHtml = mapHtml;
  const hook = (proto, prop, map)=>{
    const d = Object.getOwnPropertyDescriptor(proto, prop);
    if(!d || !d.set) return;
    Object.defineProperty(proto, prop, {configurable: true, enumerable: d.enumerable,
      get(){ return d.get.call(this); }, set(v){ d.set.call(this, map(v, this)); }});
  };
  hook(HTMLImageElement.prototype, "src", (v, el)=>{
    const m = mapUrl(v);
    if(m && m !== el.getAttribute("src")){
      track(new Promise(r=>{ el.addEventListener("load", r, {once: true}); el.addEventListener("error", r, {once: true}); }));
    }
    return m;
  });
  hook(HTMLMediaElement.prototype, "src", v=> mapUrl(v));
  hook(HTMLVideoElement.prototype, "poster", v=> mapUrl(v));
  hook(HTMLSourceElement.prototype, "src", v=> mapUrl(v));
  hook(Element.prototype, "innerHTML", v=> mapHtml(v));
  const iah = Element.prototype.insertAdjacentHTML;
  Element.prototype.insertAdjacentHTML = function(pos, html){ return iah.call(this, pos, mapHtml(html)); };
  const sa = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function(n, v){
    if(/^(src|href|poster)$/i.test(n)) v = mapUrl(String(v));
    else if(n === "style") v = mapCss(String(v));
    return sa.call(this, n, v);
  };
  for(const p of ["backgroundImage", "background", "maskImage", "webkitMaskImage", "cssText"]){
    hook(CSSStyleDeclaration.prototype, p, v=> mapCss(v));
  }
  const sp = CSSStyleDeclaration.prototype.setProperty;
  CSSStyleDeclaration.prototype.setProperty = function(n, v, pr){ return sp.call(this, n, mapCss(v), pr); };

  const RESEARCH = CFG.research || null;
  window.fetch = function(input, init){
    const u = typeof input === "string" ? input : (input && input.url) || "";
    if(/\/research\/feed/.test(u) && RESEARCH){
      return track(Promise.resolve(new Response(JSON.stringify(RESEARCH), {status: 200, headers: {"Content-Type": "application/json"}})));
    }
    const k = keyOf(u);
    if(k) return track(realFetch(mapUrl(u), init));
    if(/^(data|blob):/.test(u)) return track(realFetch(input, init));
    if(CFG.discover) return track(realFetch(input, init));     // the build's discovery pass
    ADK.blocked.push(u);
    return Promise.reject(new TypeError("ad kit: no network (" + u + ")"));
  };
  const RealWorker = window.Worker;
  window.Worker = function(url, opts){
    const w = new RealWorker(mapData(String(url)), opts);
    const post = w.postMessage.bind(w);
    let open = 0;
    w.postMessage = (...a)=>{
      if(typeof a[0] === "string") a[0] = mapData(a[0]);
      open++; pending++;
      const done = ()=>{ if(open > 0){ open--; pending--; } };
      w.addEventListener("message", done, {once: true});
      w.addEventListener("error", done, {once: true});
      return post(...a);
    };
    return w;
  };
  try{
    if(navigator.serviceWorker){
      Object.defineProperty(navigator.serviceWorker, "register", {value: ()=> Promise.reject(new Error("ad kit")), configurable: true});
      Object.defineProperty(navigator.serviceWorker, "controller", {get: ()=> null, configurable: true});
    }
  }catch(e){}
  window.AudioContext = window.webkitAudioContext = undefined;     // the ad has its own sound
  window.open = ()=> null;
  try{ navigator.vibrate = ()=> false; }catch(e){}

  /* ---------- 2. pinning media ---------- */
  const MP = HTMLMediaElement.prototype;
  const realPlay = MP.play, realPause = MP.pause;
  const ctDesc = Object.getOwnPropertyDescriptor(MP, "currentTime");
  const media = new Set();
  MP.play = function(){
    const v = this;
    media.add(v);
    if(!v.__adkPlaying){ v.__adkPlaying = true; v.__adkAt = nowMs; v.__adkBase = v.__adkBase || 0; }
    realPause.call(v);
    const ready = new Promise(res=>{
      if(v.readyState >= 2) return res();
      const go = ()=>{ v.removeEventListener("loadeddata", go); v.removeEventListener("error", go); res(); };
      v.addEventListener("loadeddata", go); v.addEventListener("error", go);
    });
    return track(ready);
  };
  MP.pause = function(){
    const v = this;
    if(v.__adkPlaying){ v.__adkBase = mediaTimeOf(v); v.__adkPlaying = false; }
    return realPause.call(v);
  };
  Object.defineProperty(MP, "paused", {configurable: true, get(){ return !this.__adkPlaying; }});
  Object.defineProperty(MP, "currentTime", {configurable: true,
    get(){ return media.has(this) ? mediaTimeOf(this) : ctDesc.get.call(this); },
    set(x){ this.__adkBase = +x || 0; this.__adkAt = nowMs; media.add(this); ctDesc.set.call(this, +x || 0); }});
  function mediaTimeOf(v){
    const base = v.__adkBase || 0;
    const t = v.__adkPlaying ? base + (nowMs - (v.__adkAt || 0)) / 1000 * (v.playbackRate || 1) : base;
    const d = v.duration;
    return isFinite(d) && d > 0 ? (v.loop ? t % d : Math.min(t, d)) : t;
  }
  const vfc = new Map();
  if(HTMLVideoElement.prototype.requestVideoFrameCallback){
    HTMLVideoElement.prototype.requestVideoFrameCallback = function(cb){
      const id = seq++; vfc.set(id, {v: this, cb}); return id;
    };
    HTMLVideoElement.prototype.cancelVideoFrameCallback = function(id){ vfc.delete(id); };
  }
  async function pinMedia(){
    const jobs = [];
    for(const v of media){
      if(!v.isConnected){ continue; }
      const want = mediaTimeOf(v);
      const have = ctDesc.get.call(v);
      if(v.readyState >= 1 && Math.abs(have - want) > 1e-4){
        jobs.push(new Promise(res=>{
          const done = ()=>{ v.removeEventListener("seeked", done); res(); };
          v.addEventListener("seeked", done);
          ctDesc.set.call(v, want);
          realSetTimeout(done, 1500);
        }));
      }
    }
    await Promise.all(jobs);
    // the frame callbacks the app asked for, answered with the frame now showing
    const due = [...vfc.entries()];
    vfc.clear();
    for(const [, {v, cb}] of due){
      try{ cb(1000 + nowMs, {mediaTime: ctDesc.get.call(v), presentationTime: 1000 + nowMs, expectedDisplayTime: 1000 + nowMs,
        width: v.videoWidth, height: v.videoHeight, presentedFrames: tick}); }catch(e){ ADK.errors.push("vfc: " + e.message); }
    }
  }

  /* ---------- observers, inside the tick ---------- */
  const ios = new Set();
  window.IntersectionObserver = class {
    constructor(cb, opts){ this.cb = cb; this.margin = parseFloat((opts && opts.rootMargin) || "0") || 0;
      this.root = (opts && opts.root) || null; this.els = new Map(); ios.add(this); }
    observe(el){ if(!this.els.has(el)) this.els.set(el, null); }
    unobserve(el){ this.els.delete(el); }
    disconnect(){ this.els.clear(); }
    takeRecords(){ return []; }
    _check(){
      const out = [];
      const vw = innerWidth, vh = innerHeight, m = this.margin;
      for(const [el, was] of this.els){
        const r = el.getBoundingClientRect();
        const on = el.isConnected && r.bottom > -m && r.top < vh + m && r.right > -m && r.left < vw + m && (r.width > 0 || r.height > 0);
        if(on !== was){
          this.els.set(el, on);
          out.push({target: el, isIntersecting: on, intersectionRatio: on ? 1 : 0, boundingClientRect: r,
            intersectionRect: on ? r : new DOMRect(), rootBounds: new DOMRect(0, 0, vw, vh), time: 1000 + nowMs});
        }
      }
      if(out.length) try{ this.cb(out, this); }catch(e){ ADK.errors.push("io: " + e.message); }
    }
  };
  const ros = new Set();
  window.ResizeObserver = class {
    constructor(cb){ this.cb = cb; this.els = new Map(); ros.add(this); }
    observe(el){ if(!this.els.has(el)) this.els.set(el, ""); }
    unobserve(el){ this.els.delete(el); }
    disconnect(){ this.els.clear(); }
    _check(){
      const out = [];
      for(const [el, was] of this.els){
        const r = el.getBoundingClientRect();
        const k = r.width + "x" + r.height;
        if(k !== was){ this.els.set(el, k); out.push({target: el, contentRect: r,
          borderBoxSize: [{inlineSize: r.width, blockSize: r.height}], contentBoxSize: [{inlineSize: r.width, blockSize: r.height}]}); }
      }
      if(out.length) try{ this.cb(out, this); }catch(e){ ADK.errors.push("ro: " + e.message); }
    }
  };

  /* smooth scrolling runs on the wall clock; everything scrolls instantly */
  const instant = o=> (o && typeof o === "object") ? Object.assign({}, o, {behavior: "instant"}) : o;
  for(const [obj, name] of [[Element.prototype, "scrollIntoView"], [Element.prototype, "scrollTo"], [Element.prototype, "scrollBy"],
                            [window, "scrollTo"], [window, "scrollBy"]]){
    const f = obj[name];
    if(typeof f === "function") obj[name] = function(a, ...rest){ return f.call(this, instant(a), ...rest); };
  }

  /* ---------- 2. pinning CSS animations and transitions ---------- */
  const born = new WeakMap();
  function pinAnimations(){
    let all;
    try{ all = document.getAnimations(); }catch(e){ return; }
    for(const a of all){
      let b = born.get(a);
      if(b == null){ b = nowMs; born.set(a, b); try{ a.pause(); }catch(e){} }
      const timing = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming() : {};
      const ct = (nowMs - b) * (a.playbackRate || 1);
      const end = timing.endTime;
      try{
        if(isFinite(end) && ct >= end){ if(a.playState !== "finished") a.finish(); }
        else a.currentTime = ct;
      }catch(e){}
    }
  }

  /* ---------- the scenario ---------- */
  const steps = [];
  let stepAt = 0;
  ADK.at = (t, fn)=>{ steps.push({ms: Math.round(t * 1000), fn, i: steps.length}); };
  const $ = sel=> typeof sel === "string" ? document.querySelector(sel) : sel;
  ADK.q = $;
  /* A finger: pointerdown, a short press, pointerup and click, with a soft ripple at
     the spot so the ad can show where the tap landed (?touches=0 hides it). The ripple
     is a CSS animation, so it is pinned to the virtual clock like everything else. */
  const showTouches = new URLSearchParams(location.search).get("touches") !== "0" && CFG.touches !== false;
  ADK.tap = (sel, opts = {})=>{
    const el = $(sel);
    if(!el){ ADK.errors.push("tap: nothing at " + sel); return null; }
    const r = el.getBoundingClientRect();
    const x = opts.x != null ? r.left + opts.x : r.left + r.width / 2;
    const y = opts.y != null ? r.top + opts.y : r.top + r.height / 2;
    if(showTouches && opts.ripple !== false){
      const dot = document.createElement("div");
      dot.className = "adk-touch";
      dot.style.left = x + "px"; dot.style.top = y + "px";
      document.body.appendChild(dot);
      window.setTimeout(()=> dot.remove(), 700);
    }
    const ev = (type, C)=> el.dispatchEvent(new C(type, {bubbles: true, cancelable: true, clientX: x, clientY: y,
      pointerType: "touch", isPrimary: true, view: window}));
    ev("pointerdown", PointerEvent); ev("touchstart", Event); ev("mousedown", MouseEvent);
    ev("pointerup", PointerEvent); ev("touchend", Event); ev("mouseup", MouseEvent);
    el.click();
    return el;
  };
  ADK.type = (sel, text, t0, per = 0.12)=>{
    [...String(text)].forEach((ch, i)=> ADK.at(t0 + i * per, ()=>{
      const el = $(sel); if(!el) return;
      el.focus && el.focus({preventScroll: true});
      el.value = String(el.value || "") + ch;
      el.dispatchEvent(new Event("input", {bubbles: true}));
    }));
    ADK.at(t0 + String(text).length * per, ()=>{ const el = $(sel); if(el) el.dispatchEvent(new Event("change", {bubbles: true})); });
  };
  ADK.scrollTo = (y, sel)=>{ const el = sel ? $(sel) : document.scrollingElement; if(el) el.scrollTop = y; };

  function runTimersUntil(limit){
    for(let guard = 0; guard < 10000; guard++){
      let next = null;
      for(const [id, tm] of timers){
        if(tm.due <= limit && (!next || tm.due < next[1].due || (tm.due === next[1].due && tm.order < next[1].order))) next = [id, tm];
      }
      if(!next) return;
      const [id, tm] = next;
      nowMs = Math.max(nowMs, tm.due);
      if(tm.every){ tm.due += tm.every; tm.order = seq++; } else timers.delete(id);
      try{ typeof tm.fn === "function" ? tm.fn(...tm.args) : (0, eval)(String(tm.fn)); }
      catch(e){ ADK.errors.push("timer: " + (e && e.message)); }
    }
  }
  async function step(){
    const limit = Math.round((tick + 1) * 1000 / FPS_TICK);
    runTimersUntil(limit);
    nowMs = limit;
    tick++;
    steps.sort((a, b)=> a.ms - b.ms || a.i - b.i);
    while(stepAt < steps.length && steps[stepAt].ms <= nowMs){
      try{ await steps[stepAt].fn(); }catch(e){ ADK.errors.push("step: " + (e && e.message)); }
      stepAt++;
    }
    const cbs = [...rafs.values()]; rafs.clear();
    for(const fn of cbs){ try{ fn(1000 + nowMs); }catch(e){ ADK.errors.push("raf: " + (e && e.message)); } }
    for(const o of ios) o._check();
    for(const o of ros) o._check();
    pinAnimations();
    await settle();
  }

  let busy = Promise.resolve();
  window.seek = t=>{
    busy = busy.then(async ()=>{
      await ADK.ready;
      const target = Math.max(0, Math.round((+t || 0) * FPS_TICK));
      if(target < tick){
        try{ sessionStorage.setItem("adk-seek", String(t)); }catch(e){}
        location.reload();
        return new Promise(()=>{});
      }
      while(tick < target) await step();
      pinAnimations();
      await pinMedia();
      await settle();
      ADK.t = tick / FPS_TICK;
      // two real frames so the compositor has drawn what was just set
      await new Promise(r=> realRAF(()=> realRAF(r)));
      return ADK.t;
    });
    return busy;
  };

  /* ---------- boot: the fixture, the screen, then the scenario's own setup ---------- */
  ADK.ready = new Promise(resolve=>{
    addEventListener("DOMContentLoaded", async ()=>{
      try{
        const css = document.createElement("style");
        css.textContent = "html,body{scroll-behavior:auto!important} *{caret-color:transparent!important}"
          + " .adk-touch{position:fixed;z-index:100000;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;"
          + "pointer-events:none;background:radial-gradient(circle,rgba(255,255,255,.55),rgba(255,255,255,.18) 60%,transparent 72%);"
          + "animation:adkTouch .6s cubic-bezier(.2,.8,.3,1) both}"
          + " @keyframes adkTouch{0%{transform:scale(.4);opacity:0}18%{opacity:1}100%{transform:scale(1.5);opacity:0}}"
          + (CFG.hideScrollbars !== false ? " ::-webkit-scrollbar{display:none}" : "");
        document.head.appendChild(css);
        // the app's own boot has run by now; plant the fixture the way the specs do
        if(CFG.keepSplash !== true){ const sp = document.getElementById("splash"); if(sp) sp.remove(); }
        if(CFG.fixture && typeof S !== "undefined"){
          try{ OB = null; }catch(e){}
          document.body.classList.remove("ai-open", "onboarding", "pfl-open");
          ["preflight", "aiFull"].forEach(id=>{ const el = document.getElementById(id); if(el && CFG.keepImporter !== true) el.hidden = true; });
          Object.keys(S).forEach(k=> delete S[k]);
          Object.assign(S, JSON.parse(JSON.stringify(CFG.fixture)));
          S.tourDone = true; S.active = null;
          S.introSeen = (typeof INTRO_GEN === "number") ? INTRO_GEN : 1;
          try{ S.seenNews = NEWS_FOR; }catch(e){}
          migrate(); try{ applySplit(); }catch(e){}
          try{ save(); }catch(e){}
        }
        await document.fonts.ready;
        // every image in the bundle decoded up front, so nothing arrives late
        await Promise.all(Object.keys(ASSETS).filter(k=> /^image\//.test(ASSETS[k].type)).map(k=>{
          const im = new Image(); im.src = mapUrl(k); return im.decode().catch(()=>{});
        }));
        const sc = window.__ADK_SCENARIO;
        if(sc && sc.setup) await sc.setup(ADK);
        if(sc && sc.steps) sc.steps(ADK);
        await settle();
      }catch(e){ ADK.errors.push("boot: " + (e && e.stack || e)); }
      resolve();
      const q = new URLSearchParams(location.search).get("t");
      const want = seekAfterReload != null ? seekAfterReload : q;
      if(want != null){ await window.seek(+want); ADK.frozen = q != null; document.documentElement.dataset.adkFrozen = "1"; }
      else await window.seek(0);
      document.documentElement.dataset.adkReady = "1";
    });
  });
})();
