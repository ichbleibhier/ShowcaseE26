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
export function harnessScript({ fixture, scenarioSrc, duration, screenId, epoch }) {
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

/* ---- the app, on the fixture ---------------------------------------------- */
function clean(){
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

function reset(){
  reseed();
  VT = 0;
  clean();
  loadFixture();
  if(typeof STEPS.setup === 'function') STEPS.setup();
  TAB = STEPS.tab || 'today';
  SET_PAGE = STEPS.setPage || null;
  if(SCREEN !== '12-intro') render();
  window.scrollTo(0, STEPS.scroll || 0);
  document.getAnimations().forEach(function(a){ a[TAG] = 0; });
  document.querySelectorAll('video').forEach(function(v){ v[TAG] = 0; });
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
  document.documentElement.setAttribute('data-adkit-ready', '1');
  return true;
})();

window.__adkitInfo = {screen: SCREEN, duration: DURATION};
})();
</script>`;
}
