/* LIVE GLASS (D-016). Every tab's hero is one real-time glass shape that refracts the
   hero word, the word stays real text, numbers are never under the glass, taps on
   controls are never taken by it, and with live glass off the pre-rendered layer comes
   back exactly as before. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { APP_URL, appFile, chromium } from './_e26.mjs';

const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
const browser = await chromium.launch();
let fails = 0;
const ok = (c, m)=>{ if(c) console.log('ok  ', m); else { fails++; console.log('BROKEN', m); } };

async function open(opts = {}){
  const page = await browser.newPage({viewport:{width:393, height:852}, reducedMotion: opts.motion || 'reduce'});
  const errors = [];
  page.on('pageerror', e=> errors.push(e.message));
  await page.route(/^https?:/, r=> r.abort());
  await page.addInitScript(off=>{
    localStorage.setItem('e26.account', JSON.stringify({id:'E26-X', key:'k'.repeat(32), name:'Test', createdAt:1, cloud:false, ns:''}));
    localStorage.setItem('e26.ns0', 'E26-X');
    if(off) window.E26_NO_LIVE3D = true;
  }, !!opts.off);
  await page.goto(APP_URL);
  await page.waitForFunction(()=> typeof S !== 'undefined' && !!S);
  await page.evaluate(fx=>{
    window.__go = (tab, active)=>{
      document.getElementById('splash')?.remove(); OB = null; PF = null; hideModal();
      ['preflight','aiFull'].forEach(id=> document.getElementById(id)?.remove());
      document.body.classList.remove('ai-open','onboarding','pfl-open');
      Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
      S.tourDone = true; S.active = null; S.introSeen = INTRO_GEN; migrate(); try{ applySplit(); }catch(e){}
      if(active){ startWorkout(todaysWorkoutId()); document.getElementById('preflight')?.remove(); PF = null;
        document.body.classList.remove('pfl-open','onboarding','ai-open'); hideModal(); }
      TAB = tab; SET_PAGE = null; RECORDS_OPEN = false; render(); scrollTo(0, 0);
    };
  }, FX);
  return {page, errors};
}
const state = page=> page.evaluate(()=>{
  const cv = document.querySelector('#stage > canvas.live3d-canvas');
  const sh = LIVE3D.g ? LIVE3D.g.shapes : [];
  const w = LIVE3D.word, wr = w && w.getBoundingClientRect(), sr = document.getElementById('stage').getBoundingClientRect();
  return {on: LIVE3D.on, key: LIVE3D.key, canvas: !!cv && cv.style.display !== 'none', layers: document.querySelectorAll('#stage .glass-layer').length,
    shapes: sh.length, type: sh[0] ? Glass3D.TYPES[sh[0].type] : null,
    shape: sh[0] ? {x: sh[0].x, y: sh[0].y, r: sh[0].size * .42} : null,
    all: sh.map(x=> ({type: Glass3D.TYPES[x.type], x: x.x, y: x.y, r: x.size * .42})),
    word: w ? w.textContent : null, wordVisible: w ? getComputedStyle(w).visibility === 'visible' && wr.width > 0 : false,
    wordBox: wr ? {l: wr.left - sr.left, t: wr.top - sr.top, r: wr.right - sr.left, b: wr.bottom - sr.top} : null,
    pe: cv ? getComputedStyle(cv).pointerEvents : null,
    look: LIVE3D.look,
    say: (()=>{ const e = document.querySelector('#app .dg-num-say'); if(!e) return null;
      const r = e.getBoundingClientRect(), st = getComputedStyle(e);
      return {text: e.textContent, shown: st.visibility === 'visible' && r.width > 2 && r.height > 2,
        l: r.left - sr.left, t: r.top - sr.top, r: r.right - sr.left, b: r.bottom - sr.top}; })(),
    heroBottom: (()=>{ const h = document.querySelector('#app .dg-hero, #app .dg-ghero:not(.dg-noart)'); return h ? h.getBoundingClientRect().bottom - sr.top : null; })(),
    canvasBottom: cv ? cv.getBoundingClientRect().bottom - sr.top : null};
});

try{
  const {page, errors} = await open();
  /* LANE RS: Settings and Workout draw baked heads now (the twisted band, the plate over the
     live clock), so the live canvas is History's alone. Was: history torus, sync rbox, workout
     torus. The two are checked below for drawing their head and no live glass instead. */
  /* OWNER, 16 Dec: "the history tab header is very bland and empty add a bigger liquid
     shape to it and maybe some other flair". So History is a composition now, not one
     shape: the liquid blob nearly the width of the band, the ring that used to BE the
     hero shrunk to an accent above it, and a capsule low on the other side. The rules
     below did not move — every shape stays inside the band and off the middle of the
     figure, and they are checked here for all three rather than just the first.
     Was: expect = {history: 'torus'}, shapes === 1. */
  /* 16 Dec, owner: the capsule went and the shading changed. Was: with: ['blob','torus','capsule']
     and every screen on 'xmatch'. 17 Dec, owner again ("the header feels empty and lifeless",
     "replace the torus with something else"): the ring became a chain and the shade became
     steel, which has no colour in it at all. Was: with: ['blob','torus'], look 'deepsplit'.
     None of these were wrong; each described a header the owner then asked to change. */
  const expect = {history: {type: 'blob', with: ['blob', 'links']}};
  for(const [tab, want] of Object.entries(expect)){
    const type = want.type;
    await page.evaluate(([t, a])=> __go(t, a), [tab, tab === 'workout']);
    await page.waitForTimeout(400);
    const s = await state(page);
    ok(s.on === true, `${tab}: live glass is on where WebGL exists`);
    ok(s.canvas && s.type === type, `${tab}: the live ${type} leads (got ${s.type})`);
    ok(String(s.all.map(x=> x.type)) === String(want.with),
      `${tab}: the composition is ${want.with.join(" + ")} (got ${s.all.map(x=> x.type).join(" + ") || "nothing"})`);
    ok(s.layers === 0, `${tab}: no pre-rendered layer underneath as well`);
    ok(s.wordVisible, `${tab}: the hero word "${s.word}" is real, visible text`);
    ok(s.pe === 'none', `${tab}: the canvas takes no taps itself`);
    /* THE GLASS STAYS IN THE HERO. The page's content (Body's verdict, the cards, the
       buttons) starts under the hero band; the canvas ends 24px past it, so no glass can
       land on what those screens exist to show. */
    const low = Math.max(...s.all.map(x=> x.y + x.r * .8));
    ok(s.canvasBottom <= s.heroBottom + 25 && low <= s.heroBottom + 24,
      `${tab}: the glass stays in the hero band (shapes to ${Math.round(low)}, band ends ${Math.round(s.heroBottom)})`);
    /* A NUMBER IS NEVER UNDER THE GLASS: the shape's hit circle may touch the last digit's
       corner, but the middle of the figure stays clear. */
    if(/^\d|:/.test(String(s.word))){
      const cx = (s.wordBox.l + s.wordBox.r) / 2, cy = (s.wordBox.t + s.wordBox.b) / 2;
      const near = s.all.map(x=> Math.hypot(x.x - cx, x.y - cy) - x.r).sort((a, b)=> a - b)[0];
      ok(near > 0, `${tab}: no shape is over the middle of the figure (closest clears it by ${Math.round(near)})`);
    }
    /* THE SHADING IS THE SCREEN'S OWN. Every screen wears the original X (D-020); History
       wears `deepsplit`, which the owner asked for on 16 Dec. The two must not swap. */
    /* THE LINE UNDER THE COUNT. On History it is read by the eye now, it says the day the
       log starts, and no shape is allowed to sit on it. */
    if(tab === 'history'){
      ok(s.say && s.say.shown, `history: the line under the count is visible (${s.say ? JSON.stringify(s.say.text) : 'missing'})`);
      ok(s.say && /^first logged /.test(s.say.text), `history: it says when the log starts (${s.say && s.say.text})`);
      ok(s.say && !/sessions? logged/.test(s.say.text), 'history: and it does not repeat the header');
      const over = s.all.filter(x=> Math.hypot(x.x - Math.max(s.say.l, Math.min(x.x, s.say.r)),
                                               x.y - Math.max(s.say.t, Math.min(x.y, s.say.b))) < x.r * .9);
      ok(over.length === 0, `history: no glass sits on that line (${over.map(x=> x.type).join(', ') || 'none does'})`);
    }
    const wantLook = tab === 'history' ? 'steel' : 'xmatch';
    ok(s.look === wantLook, `${tab}: the shading is ${wantLook} (got ${s.look || 'none'})`);
  }
  /* THE CONTROL for the shading check above: History is the only screen that asks for its
     own shade, and every other screen still wears the original X. (The end-to-end half of
     this is the move notice further down, which mounts the live glass on another screen.) */
  const others = await page.evaluate(()=> ['today', 'rest', 'body', 'program', 'research', 'settings', 'workout', 'move']
    .map(k=> k + ':' + live3dLookFor(k)));
  ok(String(others) === 'today:xmatch,rest:xmatch,body:xmatch,program:xmatch,research:xmatch,settings:xmatch,workout:xmatch,move:xmatch',
    `every other screen still wears the original X (${others.join(' ')})`);
  for(const tab of ['sync', 'workout']){
    await page.evaluate(([t, a])=> __go(t, a), [tab, tab === 'workout']);
    await page.waitForTimeout(400);
    const s = await state(page);
    const head = await page.evaluate(()=> !!document.querySelector('#app [data-ed-bake], #app .ed-plate'));
    ok(head && !s.shapes, `${tab}: its baked head, and no live glass on top (got ${s.shapes || 0} shapes)`);
  }
  /* TODAY KEEPS THE ORIGINAL X (owner, D-017): with live glass on, Today and a rest day
     draw the pre-rendered clip, and the live canvas is hidden there, not stacked on it. */
  for(const rest of [false, true]){
    await page.evaluate(r=>{ __go('today'); if(r){ S.restDays = [todayStr()]; render(); } }, rest);
    await page.waitForTimeout(400);
    const t = await page.evaluate(()=>{
      const cv = document.querySelector('#stage > canvas.live3d-canvas');
      return {on: LIVE3D.on, at: GLASS_AT, canvas: !!cv && cv.style.display !== 'none',
        layers: document.querySelectorAll('#stage .glass-layer').length, sr: !!document.querySelector('.dg-hero .rs-sr')};
    });
    const name = rest ? 'rest day' : 'today';
    ok(t.on === true && !t.canvas, `${name}: no live glass drawn, though it is on elsewhere`);
    ok(t.layers === 1 && (rest ? t.at === 'rest' : /^today:/.test(t.at)), `${name}: the original pre-rendered hero is mounted (${t.at})`);
    ok(t.sr, `${name}: the word is the clip's, kept for screen readers`);
  }
  /* AND PLAN'S PILLS, RESEARCH'S TORUS AND BODY'S TORUS (owner, D-020): the original
     pre-rendered art there too, with no live canvas on top. */
  for(const tab of ['program', 'research', 'body']){
    await page.evaluate(t=> __go(t), tab);
    await page.waitForTimeout(400);
    const t = await page.evaluate(()=>{
      const cv = document.querySelector('#stage > canvas.live3d-canvas');
      return {at: GLASS_AT, canvas: !!cv && cv.style.display !== 'none',
        layers: document.querySelectorAll('#stage .glass-layer').length,
        bake: !!document.querySelector('#app [data-ed-bake]')};
    });
    /* LANE RS: Research and Body show their pre-rendered baked heads in the screen (the layer
       steps aside); Plan keeps its layer art. Was: all three in the layer. Still no live canvas. */
    ok(!t.canvas && (tab === 'program' ? t.layers === 1 && t.at.split(/[:#]/)[0].indexOf(tab) === 0 : t.bake),
       `${tab}: the original pre-rendered glass, no live canvas (${t.at || "baked head"})`);
  }
  /* and leaving Today brings the live glass back, with the clip gone */
  await page.evaluate(()=> __go('history'));
  await page.waitForTimeout(400);
  const back = await state(page);
  ok(back.canvas && back.layers === 0 && back.type === 'blob', 'history after today: live glass again, no clip left behind');
  await page.evaluate(()=>{ __go('today'); openMoveNotice(); });
  await page.waitForTimeout(400);
  const ms = await state(page);
  ok(ms.key === 'move' && ms.type === 'blob' && ms.word === 'moving.' && ms.wordVisible, `move notice: live blob over "moving." (${ms.key} ${ms.type} "${ms.word}")`);
  ok(ms.shape.y + ms.shape.r * .8 <= ms.heroBottom + 24, 'move notice: the glass stays in the hero band');
  /* and leaving History really does put the original X back on the canvas */
  ok(ms.look === 'xmatch', `move notice: the shading went back to the original X (got ${ms.look || 'none'})`);
  await page.evaluate(()=>{ try{ closeMoveNotice(); }catch(e){} });
  /* Taps on the Start button still start the workout. */
  const before = await page.evaluate(()=> !!S.active || !!PF);
  await page.click('#startBtn');
  await page.waitForTimeout(300);
  ok(!before && await page.evaluate(()=> !!S.active || !!PF || !!document.getElementById('preflight')), 'today: Start workout still works');
  /* Dragging the shape turns it. */
  await page.evaluate(()=> __go('history'));
  await page.waitForTimeout(300);
  const q0 = await page.evaluate(()=> LIVE3D.g.shapes[0].q.join());
  const s = await state(page);
  const box = await page.evaluate(()=> document.getElementById('stage').getBoundingClientRect().top);
  await page.mouse.move(s.shape.x, s.shape.y + box); await page.mouse.down();
  await page.mouse.move(s.shape.x + 60, s.shape.y + box + 10, {steps: 6}); await page.mouse.up();
  const q1 = await page.evaluate(()=> LIVE3D.g.shapes[0].q.join());
  ok(q0 !== q1, 'history: dragging the glass turns it');
  ok(errors.length === 0, 'no page errors with live glass: ' + errors.join(' | '));
  await page.close();

  /* WITH LIVE GLASS OFF the app is exactly the pre-rendered build: no canvas, the clip layer
     mounted, the baked day word kept for screen readers only. */
  const off = await open({off: true});
  await off.page.evaluate(()=> __go('today'));
  await off.page.waitForTimeout(400);
  const so = await off.page.evaluate(()=> ({on: LIVE3D.on, canvas: !!document.querySelector('canvas.live3d-canvas'),
    layers: document.querySelectorAll('#stage .glass-layer').length, at: GLASS_AT,
    sr: !!document.querySelector('.dg-hero .rs-sr')}));
  ok(so.on === false && !so.canvas, 'off: no live canvas');
  ok(so.layers === 1 && /^today:/.test(so.at), 'off: the pre-rendered hero layer is mounted (' + so.at + ')');
  ok(so.sr, 'off: the day word is the clip\'s, kept for screen readers');
  ok(off.errors.length === 0, 'off: no page errors');
  await off.page.close();
}finally{
  await browser.close();
}
if(fails){ console.log(fails + ' live-glass checks BROKEN'); process.exit(1); }
