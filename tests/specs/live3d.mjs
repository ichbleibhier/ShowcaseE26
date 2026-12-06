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
    word: w ? w.textContent : null, wordVisible: w ? getComputedStyle(w).visibility === 'visible' && wr.width > 0 : false,
    wordBox: wr ? {l: wr.left - sr.left, t: wr.top - sr.top, r: wr.right - sr.left, b: wr.bottom - sr.top} : null,
    pe: cv ? getComputedStyle(cv).pointerEvents : null,
    heroBottom: (()=>{ const h = document.querySelector('#app .dg-hero, #app .dg-ghero:not(.dg-noart)'); return h ? h.getBoundingClientRect().bottom - sr.top : null; })(),
    canvasBottom: cv ? cv.getBoundingClientRect().bottom - sr.top : null};
});

try{
  const {page, errors} = await open();
  const expect = {today:'jack', history:'torus', body:'capsule', program:'links', research:'star', sync:'rbox', workout:'torus'};
  for(const [tab, type] of Object.entries(expect)){
    await page.evaluate(([t, a])=> __go(t, a), [tab, tab === 'workout']);
    await page.waitForTimeout(400);
    const s = await state(page);
    ok(s.on === true, `${tab}: live glass is on where WebGL exists`);
    ok(s.canvas && s.shapes === 1 && s.type === type, `${tab}: one live ${type} (got ${s.shapes} ${s.type})`);
    ok(s.layers === 0, `${tab}: no pre-rendered layer underneath as well`);
    ok(s.wordVisible, `${tab}: the hero word "${s.word}" is real, visible text`);
    ok(s.pe === 'none', `${tab}: the canvas takes no taps itself`);
    /* THE GLASS STAYS IN THE HERO. The page's content (Body's verdict, the cards, the
       buttons) starts under the hero band; the canvas ends 24px past it, so no glass can
       land on what those screens exist to show. */
    ok(s.canvasBottom <= s.heroBottom + 25 && s.shape.y + s.shape.r * .8 <= s.heroBottom + 24,
      `${tab}: the glass stays in the hero band (shape to ${Math.round(s.shape.y + s.shape.r * .8)}, band ends ${Math.round(s.heroBottom)})`);
    /* A NUMBER IS NEVER UNDER THE GLASS: the shape's hit circle may touch the last digit's
       corner, but the middle of the figure stays clear. */
    if(/^\d|:/.test(String(s.word))){
      const cx = (s.wordBox.l + s.wordBox.r) / 2, cy = (s.wordBox.t + s.wordBox.b) / 2;
      ok(Math.hypot(s.shape.x - cx, s.shape.y - cy) > s.shape.r, `${tab}: the number's centre is not under the glass`);
    }
  }
  /* A REST DAY gets its own glass over the word "rest", and the move announcement its own. */
  await page.evaluate(()=>{ __go('today'); S.restDays = [todayStr()]; render(); });
  await page.waitForTimeout(400);
  const rs = await state(page);
  ok(rs.key === 'rest' && rs.type === 'blob' && rs.word === 'rest' && rs.wordVisible, `rest day: live blob over the word "rest" (${rs.key} ${rs.type} "${rs.word}")`);
  ok(rs.shape.y + rs.shape.r * .8 <= rs.heroBottom + 24, 'rest day: the glass stays in the hero band');
  await page.evaluate(()=>{ __go('today'); openMoveNotice(); });
  await page.waitForTimeout(400);
  const ms = await state(page);
  ok(ms.key === 'move' && ms.type === 'blob' && ms.word === 'moving.' && ms.wordVisible, `move notice: live blob over "moving." (${ms.key} ${ms.type} "${ms.word}")`);
  ok(ms.shape.y + ms.shape.r * .8 <= ms.heroBottom + 24, 'move notice: the glass stays in the hero band');
  await page.evaluate(()=>{ try{ closeMoveNotice(); }catch(e){} });
  /* Today's word is the day's real name, as text, because no clip paints it any more. */
  await page.evaluate(()=> __go('today'));
  const todayWord = await page.evaluate(()=> [document.querySelector('.dg-hero .hero-word')?.textContent, dayMeta(todaysWorkoutId()).name.toLowerCase()]);
  ok(todayWord[0] === todayWord[1], `today: the hero word is the day's name ("${todayWord[0]}")`);
  /* Taps on the Start button still start the workout: the glass never stands in the way. */
  const before = await page.evaluate(()=> !!S.active || !!PF);
  await page.click('#startBtn');
  await page.waitForTimeout(300);
  ok(!before && await page.evaluate(()=> !!S.active || !!PF || !!document.getElementById('preflight')), 'today: Start workout still works with the glass over the hero');
  /* Dragging the shape turns it; a tap off the shape does not. */
  await page.evaluate(()=> __go('today'));
  await page.waitForTimeout(300);
  const q0 = await page.evaluate(()=> LIVE3D.g.shapes[0].q.join());
  const s = await state(page);
  const box = await page.evaluate(()=> document.getElementById('stage').getBoundingClientRect().top);
  await page.mouse.move(s.shape.x, s.shape.y + box); await page.mouse.down();
  await page.mouse.move(s.shape.x + 60, s.shape.y + box + 10, {steps: 6}); await page.mouse.up();
  const q1 = await page.evaluate(()=> LIVE3D.g.shapes[0].q.join());
  ok(q0 !== q1, 'today: dragging the glass turns it');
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
