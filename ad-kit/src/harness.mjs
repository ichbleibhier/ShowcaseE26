/* The deterministic playback harness.

   seek(t) must draw exactly the same pixels every time it is asked for t, in any
   order, so frames can be rendered one at a time and the result is a film rather than
   a flicker. Four things in the app are otherwise free to differ between two calls at
   the same t:

     THE CLOCK. Date.now(), new Date() and performance.now() all feed numbers that get
     rendered — the brief says "done by 5:28", the rest timer counts, the heatmap is
     relative to today. They are pinned to a fixed epoch plus the virtual time.

     RANDOM. Seeded, and reseeded on every seek, so the n-th call always returns the
     same number.

     CSS ANIMATIONS AND TRANSITIONS. These run on the document timeline, which is wall
     time. Every animation is paused and its currentTime set explicitly to how long it
     should have been running at t — which requires knowing when it started, so each
     step records the virtual time at which the animations it created came into being.

     VIDEO. Paused, with currentTime derived the same way.

   THE MODEL IS REPLAY, NOT SCRUB. seek(t) rebuilds the screen from the fixture and
   re-applies every step whose time has passed, rather than trying to move forward or
   backward from wherever it happens to be. That is slower and it is the only way the
   out-of-order requirement can hold: there is no state left over from the previous
   seek to leak into this one.
*/
export function harnessScript({ fixture, scenarioSrc, duration, screenId, epoch, globals = [] }) {
  return `<script id="adkit-harness">
(function(){
"use strict";
var FX = ${JSON.stringify(fixture)};
var DURATION = ${duration};
var SCREEN = ${JSON.stringify(screenId)};

/* The fixture's own "today", carried in the fixture rather than written here. Every
   relative figure on screen — the heatmap's weeks, "9 weeks into this block", the
   injury-load window — is measured back from this, so it is part of the data, not the
   environment. */
var EPOCH = ${JSON.stringify(epoch)};
var VT = 0;                                   // virtual seconds since the screen opened

/* ---- clock ---------------------------------------------------------------- */
var RealDate = Date;
function nowMs(){ return EPOCH + VT * 1000; }
var FakeDate = function(){
  if(arguments.length === 0) return new RealDate(nowMs());
  if(arguments.length === 1) return new RealDate(arguments[0]);
  return new (Function.prototype.bind.apply(RealDate, [null].concat([].slice.call(arguments))))();
};
FakeDate.prototype = RealDate.prototype;
FakeDate.now = nowMs;
FakeDate.parse = RealDate.parse;
FakeDate.UTC = RealDate.UTC;
window.Date = FakeDate;
var realPerfNow = performance.now.bind(performance);
performance.now = function(){ return VT * 1000; };

/* ---- random --------------------------------------------------------------- */
var seed = 1;
Math.random = function(){ seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
function reseed(){ seed = 20261117; }

/* ---- the app's own UI state ------------------------------------------------ */
/* Which body measure is shown, whether the record book is open, which paper is being
   read: the app keeps these in module-level variables, not in S. loadFixture() replaces
   S and changes none of them, so a step that switched the body map to "growth" left it
   on growth for every later seek, including seeks to a moment before the switch. The
   same t then drew two different screens depending on what had been drawn before.

   Rather than hunt them one at a time, every top-level all-caps binding is snapshotted
   here, at install, before the first seek - which is the app in its just-booted state -
   and put back on every reset. Only primitives are taken: S, ACCT and the other objects
   are owned by loadFixture() and must not be restored from under it. */
var GLOBALS = ${JSON.stringify(globals)};
/* A GLOBAL THAT CACHES WHAT IS ALREADY ON SCREEN MUST NOT BE PUT BACK. GLASS_AT holds
   the key of the mounted glass scene, and glassSync() returns immediately when the key
   it is asked for matches it. Restoring it after the layer had been torn down told the
   app the scene was still there, so nothing was mounted and Today came back with no
   hero at all - two thirds of the screen missing, and the same t drawing two very
   different pictures. Anything else of this kind belongs here too; the pixel check in
   verify-steps.mjs is what finds them. */
var NEVER_RESTORE = {GLASS_AT: 1};
var G0 = {};
function captureGlobals(){
  G0 = {};
  GLOBALS.forEach(function(n){
    if(NEVER_RESTORE[n]) return;
    try{
      var v = eval(n);
      if(v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') G0[n] = v;
    }catch(e){}
  });
}
function restoreGlobals(){
  Object.keys(G0).forEach(function(n){ try{ eval(n + ' = G0[n]'); }catch(e){} });
}

/* ---- the pristine storage -------------------------------------------------- */
/* Not everything the app remembers lives in S or in a variable. Reading a paper is
   written to localStorage, so a seek that opened one left two more cards un-flagged as
   new for every seek afterwards - the same t with thirteen pulsing badges instead of
   eleven. Storage is photographed at install, before any step has run, and put back on
   every reset. The account and the research snapshot are in that photograph, so they
   survive it. */
var STORE0 = {};
function captureStorage(){
  STORE0 = {};
  try{ for(var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); STORE0[k] = localStorage.getItem(k); } }catch(e){}
}
function restoreStorage(){
  try{
    var keys = [];
    for(var i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
    keys.forEach(function(k){ if(!(k in STORE0)) localStorage.removeItem(k); });
    Object.keys(STORE0).forEach(function(k){
      if(localStorage.getItem(k) !== STORE0[k]) localStorage.setItem(k, STORE0[k]);
    });
  }catch(e){}
}

/* ---- the pristine shell ---------------------------------------------------- */
/* The app's overlays - the plan builder, the preflight, the modal - are permanent
   elements that it shows and hides, and their opening is a CSS transition fired by a
   class change. Leave the class on and re-adding it fires nothing: the overlay is
   simply, instantly, open. A seek to 0.2s after the builder opens then showed the
   finished overlay where a fresh page showed it mid-fade - the same t, two pictures.

   So the shell is photographed once, at install, before anything has been opened: the
   body's classes and the flags and inline styles of every identified top-level
   container. Putting that back is what lets the app's own transitions run again from
   the beginning on every seek. */
var SHELL0 = { body: '', els: [] };
function captureShell(){
  SHELL0 = { body: document.body.className, els: [] };
  [].slice.call(document.body.children).forEach(function(el, i){
    if(!el.id) return;
    SHELL0.els.push({ el: el, at: i, cls: el.className, hidden: el.hidden,
                      style: el.getAttribute('style'), copy: el.cloneNode(true) });
  });
}
function restoreShell(){
  document.body.className = SHELL0.body;
  SHELL0.els.forEach(function(r){
    /* The splash is not hidden when the intro ends, it is removed. Restoring its class
       cannot bring back an element that is gone, so a copy taken at install is put back
       in its place - which is the whole of screen 12. */
    if(!r.el.isConnected){
      var fresh = r.copy.cloneNode(true);
      var after = document.body.children[r.at] || null;
      document.body.insertBefore(fresh, after);
      r.el = fresh;
      return;
    }
    r.el.className = r.cls;
    r.el.hidden = r.hidden;
    if(r.style === null) r.el.removeAttribute('style'); else r.el.setAttribute('style', r.style);
  });
}

/* ---- the app, on the fixture ---------------------------------------------- */
function clean(){
  if(CAPTURED){ restoreStorage(); restoreShell(); }
  var sp = document.getElementById('splash'); if(sp && SCREEN !== '12-intro') sp.remove();
  try{ OB = null; }catch(e){}
  try{ PF = null; }catch(e){}
  try{ hideModal(); }catch(e){}
  ['preflight','aiFull'].forEach(function(i){ var e = document.getElementById(i); if(e) e.remove(); });
  document.body.classList.remove('ai-open','onboarding','pfl-open');
  document.querySelectorAll('#toasts .tst').forEach(function(e){ e.remove(); });
  /* hideModal() hides the modal but leaves what was in it. A seek that opened one and a
     later seek to an earlier time then differ by a whole card that is present but not
     shown — the same t rendering two different documents depending on what was drawn
     before, which is exactly what seek() exists to prevent. */
  var md = document.getElementById('modal');
  if(md){ md.innerHTML = ''; md.removeAttribute('style'); }
  /* The rest timer outlives a re-render: its widget is mounted outside the app
     container and its own state keeps it there. A seek that ticked a set done and a
     later seek to a moment before it then differ by a running timer. hideRestUI() is
     the app's own teardown, without stopRest()'s confirm and toast. */
  try{ if(typeof hideRestUI === 'function') hideRestUI(); }catch(e){}
  document.querySelectorAll('.rest-mini').forEach(function(e){ e.remove(); });
  /* The Workout tab appears only while a session is live, and it leaves by an animated
     tuck driven by a setInterval that polls for 600ms of WALL time. Under a frozen
     clock, seeking back to a moment before the session started left the tab sitting in
     the nav: a screen showing a tab the app would not show. syncWorkoutTab() puts it
     back when a session IS live, so forcing the pristine hidden state here is safe. */
  var nw = document.getElementById('navWorkout');
  if(nw){
    if(nw._tuck){ clearTimeout(nw._tuck); clearInterval(nw._tuck); nw._tuck = null; }
    nw.classList.remove('tucking');
    nw.hidden = true;
    nw.style.display = 'none';
  }
  document.body.classList.remove('has-workout-tab');
}
function loadFixture(){
  Object.keys(S).forEach(function(k){ delete S[k]; });
  Object.keys(FX).forEach(function(k){ S[k] = JSON.parse(JSON.stringify(FX[k])); });
  S.tourDone = true;
  S.introSeen = (typeof INTRO_GEN === 'number') ? INTRO_GEN : 1;
  S.active = null;
  /* Belt and braces: if localStorage was unavailable (private mode, blocked file://
     storage) the gate would come back on every seek, so load it again here and fall
     back to setting ACCT outright. A missing account is not a recoverable state for a
     screen recording — it is a different screen. */
  try{
    if(typeof loadAccount === 'function') loadAccount();
    if(typeof ACCT !== 'undefined' && !(ACCT && ACCT.id))
      ACCT = {id:'E26-7K4Q-2M18', key:'k'.repeat(32), name:'Fer', createdAt:1, cloud:false, ns:''};
  }catch(e){}
  migrate();
  try{ applySplit(); }catch(e){}
}

/* ---- playback, which the pin would otherwise abort ------------------------- */
/* glass-motion reveals a turn only once video.play() has resolved, and pausing a video
   while that promise is pending rejects it with AbortError. The pin pauses every video
   on every seek, so the turn was being abandoned and the loader fell all the way back
   to the animated AVIF still - which looks right and cannot be seeked at all, leaving
   the hero wherever its own loop had got to.

   play() still starts playback; it just no longer reports the abort the harness itself
   caused. The pin then owns where every video sits. */
var realPlay = HTMLMediaElement.prototype.play;
HTMLMediaElement.prototype.play = function(){
  try{ var r = realPlay.call(this); if(r && r.catch) r.catch(function(){}); }catch(e){}
  return Promise.resolve();
};

/* ---- animation bookkeeping ------------------------------------------------ */
/* An animation knows how long it has been running, not when it began. Tagging each
   one with the virtual time at which it first appeared is what lets seek() put it
   where it belongs instead of wherever the wall clock left it. */
var TAG = '__adkitBornAt';
function tagNew(atSeconds){
  document.getAnimations().forEach(function(a){
    if(a[TAG] === undefined) a[TAG] = atSeconds;
  });
  document.querySelectorAll('video').forEach(function(v){
    if(v[TAG] === undefined) v[TAG] = atSeconds;
  });
}
function pinAll(t){
  document.getAnimations().forEach(function(a){
    var born = a[TAG] === undefined ? 0 : a[TAG];
    var ms = Math.max(0, (t - born) * 1000);
    try{
      a.pause();
      var total = (a.effect && a.effect.getComputedTiming) ? a.effect.getComputedTiming().endTime : Infinity;
      a.currentTime = (isFinite(total) && ms > total) ? total : ms;
    }catch(e){}
  });
  document.querySelectorAll('video').forEach(function(v){
    var born = v[TAG] === undefined ? 0 : v[TAG];
    try{
      v.pause();
      var d = v.duration;
      if(isFinite(d) && d > 0) v.currentTime = Math.max(0, (t - born)) % d;
    }catch(e){}
  });
}

/* ---- the scenario --------------------------------------------------------- */
var STEPS = (function(){ ${scenarioSrc} })();
window.__adkitSteps = STEPS.map(function(s){ return {at: s.at, label: s.label}; });

/* WHEN "PRISTINE" IS. All three snapshots used to be taken at install, which is after
   the app has booted but BEFORE the fixture is loaded - so they held an empty log's
   derived state, and restoring them put that back over the fixture every reset. In the
   kit page the harness runs inline straight after the app's own script and little had
   been derived yet, so it went unnoticed; driving the real app over HTTP gave boot
   longer to finish and the screens came out with four workouts where the fixture has
   six. Pristine means "the fixture loaded, nothing interacted with yet", so that is
   when they are taken: at the end of the first reset. */
var CAPTURED = false;
function reset(){
  reseed();
  VT = 0;
  if(CAPTURED) restoreGlobals();
  clean();
  loadFixture();
  if(typeof STEPS.setup === 'function') STEPS.setup();
  TAB = STEPS.tab || 'today';
  SET_PAGE = STEPS.setPage || null;
  if(SCREEN !== '12-intro') render();
  window.scrollTo(0, STEPS.scroll || 0);
  if(!CAPTURED){ captureGlobals(); captureStorage(); captureShell(); CAPTURED = true; }
  document.getAnimations().forEach(function(a){ a[TAG] = 0; });
  document.querySelectorAll('video').forEach(function(v){ v[TAG] = 0; });
}

/* Setting video.currentTime does not paint the new frame; it starts a seek that
   finishes later. seek() is synchronous, so a screenshot taken straight after it can
   catch the video still showing where it was - which on a screen with a full-bleed
   glass hero is most of the picture. This waits for every pinned video to arrive, then
   for a paint, so what is captured is the frame that was asked for. */
/* The glass layer swaps a still image for a turn video once that video has decoded,
   which happens on its own schedule after the seek returns. On a cold page the still
   is still showing; on a warm one the video is already in place and the same t is two
   different pictures - the hero is most of the screen, so that is about a fifth of it.

   Waiting for the set of videos to stop changing lets both arrive at the same place.
   The wait is counted in animation frames, not milliseconds, because the clock is
   frozen; it is only ever paid while the scene is still settling. */
function videosSteady(){
  return new Promise(function(done){
    var last = -1, same = 0, ticks = 0;
    (function look(){
      var vids = document.querySelectorAll('video');
      var ready = [].every.call(vids, function(v){ return v.readyState >= 1; });
      var n = vids.length;
      /* A shape that declares a turn but has not been given its video yet is a scene
         still settling. Counting videos alone said "steady" while a hero was still
         loading, and on a busy machine that is how History came back on the wrong
         frame - a fifth of the screen - in a run of twelve but never on its own. */
      var waiting = [].slice.call(document.querySelectorAll('.glass[data-turn]'))
        .filter(function(el){ return !el.querySelector('video'); }).length;
      same = (n === last && ready && waiting === 0) ? same + 1 : 0;
      last = n;
      if(same >= 3 || ++ticks > 180) return done();  // ~3s at worst, and only while loading
      requestAnimationFrame(look);
    })();
  });
}

window.__adkitSettle = function(){
  return videosSteady()
    .then(awaitMetadata)
    .then(function(){ pinAll(window.__adkitAt || 0); return awaitSeeks(); })
    .then(twoFrames)
    /* Pin once more, and wait for THAT seek too. glass-motion calls video.play() when a
       turn becomes ready, which can land after the first pin and let the hero creep
       forward. The earlier version of this pinned last but waited only one frame - and
       setting currentTime starts a seek that paints later, so the capture still caught
       the previous frame of the turn. */
    .then(function(){ pinAll(window.__adkitAt || 0); return awaitSeeks(); })
    .then(twoFrames);
};
function vids(){ return [].slice.call(document.querySelectorAll('video')); }
function twoFrames(){
  return new Promise(function(r){ requestAnimationFrame(function(){ requestAnimationFrame(r); }); });
}
function once(v, ev, ready){
  if(ready(v)) return null;
  return new Promise(function(done){
    var fin = function(){ v.removeEventListener(ev, fin); clearTimeout(bail); done(); };
    var bail = setTimeout(fin, 3000);     // a video that will not settle must not hang the build
    v.addEventListener(ev, fin);
  });
}
function awaitMetadata(){
  return Promise.all(vids().map(function(v){
    return once(v, 'loadedmetadata', function(x){ return x.readyState >= 1; }); }));
}
function awaitSeeks(){
  return Promise.all(vids().map(function(v){
    return once(v, 'seeked', function(x){ return !x.seeking; }); }));
}

window.seek = function(t){
  t = Math.max(0, Math.min(DURATION, +t || 0));
  reset();
  for(var i = 0; i < STEPS.length; i++){
    var s = STEPS[i];
    if(s.at > t) break;
    VT = s.at;
    try{ s.run(); }catch(e){ console.error('step "' + s.label + '" threw:', e); }
    tagNew(s.at);
  }
  VT = t;
  /* A screen may have something that moves continuously rather than in beats - the
     opening's loader fills as the glass decodes, which is real progress and not a
     function of the timeline, so two seeks to the same t drew two different bars. A
     tick lets the screen state that value from t and nothing else. It runs after the
     steps, so it always has the last word. */
  if(typeof STEPS.tick === 'function'){ try{ STEPS.tick(t); }catch(e){ console.error('tick threw:', e); } }
  if(STEPS.scroll) window.scrollTo(0, STEPS.scroll);
  pinAll(t);
  window.__adkitAt = t;
  return t;
};

/* A frozen frame straight from the URL, for stills and for eyeballing one moment. */
window.__adkitReady = (async function(){
  await new Promise(function(r){
    if(document.readyState === 'complete') r(); else window.addEventListener('load', r, {once:true});
  });
  try{ await document.fonts.ready; }catch(e){}
  await new Promise(function(r){ requestAnimationFrame(function(){ requestAnimationFrame(r); }); });
  var q = new URLSearchParams(location.search);
  window.seek(q.has('t') ? parseFloat(q.get('t')) : 0);
  /* a second settle: images decoded during the first seek can change layout, and a
     frame that differs from its own re-render is not deterministic */
  await new Promise(function(r){ requestAnimationFrame(function(){ requestAnimationFrame(r); }); });
  window.seek(q.has('t') ? parseFloat(q.get('t')) : 0);
  await window.__adkitSettle();
  document.documentElement.setAttribute('data-adkit-ready', '1');
  return true;
})();

window.__adkitInfo = {screen: SCREEN, duration: DURATION};
})();
</script>`;
}
