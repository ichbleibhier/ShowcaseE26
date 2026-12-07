import { chromium, APP_URL, appFile } from './_e26.mjs';
import { readFileSync } from 'node:fs';
/* PHASE E2 (web, complete redesign; docs/native/OWNER-DECISIONS.md #17).

   The owner asked for every screen but Today to be redesigned, keeping the dark glass,
   the liquid shapes and the Today page exactly as they were, and lifted "web cards stay
   flat": glass cards are wanted. This holds the properties that make the redesign what
   it is, measured on real screens in the browser, and the one boundary that matters most:
   Today does not move.

   1. Today is outside the redesign: its screen carries no .dg-e2 and its cards keep the
      flat cell (the --slab tokens are only redefined on .dg-e2).
   2. Every other screen is inside it and its cards are glass: the 24px liquid corner, a
      fill lit from the top, a frost (backdrop-filter), a specular top edge.
   3. The selected tab is lit glass, not a cream fill: the screen's one cream thing is its
      own primary action, and no tab screen paints more than one cream button.
   4. Sheets float on the phone's 32px sheet radius, inset from the bottom; the full-screen
      faces of the modal (score card, sleep) are not inset.
   5. Arrival motion is transform and opacity only, and the global Reduce Motion switch
      still stops it. */
const SRC = readFileSync(appFile('index.html'), 'utf8');
const css = (SRC.match(/<style[^>]*>([\s\S]*?)<\/style>/) || [])[1] || "";
const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
let bad = 0;
const ck = (what, ok, got)=>{ console.log((ok ? "  ok   " : "  BROKEN ") + what + (got === undefined ? "" : "  [" + got + "]")); if(!ok) bad++; };

const b = await chromium.launch();
const p = await b.newPage({viewport:{width:390, height:844}});
const errs = []; p.on('pageerror', e=> errs.push(e.message)); p.on('dialog', d=> d.accept());
await p.addInitScript(()=>{ window.E26_NO_LIVE3D = true; localStorage.clear();
  localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Fer',createdAt:1,cloud:false,ns:''}));
  localStorage.setItem('e26.ns0','E26-X'); });
await p.goto(APP_URL, {waitUntil:'domcontentloaded'});
await p.waitForFunction(()=> typeof S !== 'undefined' && !!S, null, {timeout:20000});
await p.evaluate(fx=>{
  window.go = (tab, page)=>{
    const sp = document.getElementById('splash'); if(sp) sp.remove();
    try{ OB = null }catch(e){} try{ PF = null }catch(e){} try{ hideModal() }catch(e){}
    document.body.classList.remove('ai-open','onboarding','pfl-open');
    Object.keys(S).forEach(k=>{ delete S[k]; });
    Object.keys(fx).forEach(k=>{ S[k] = JSON.parse(JSON.stringify(fx[k])); });
    S.tourDone = true; S.active = null; S.sleepAsked = todayStr();
    S.introSeen = (typeof INTRO_GEN === 'number') ? INTRO_GEN : 1;
    try{ S.seenNews = NEWS_FOR; }catch(e){}
    migrate(); try{ applySplit(); }catch(e){}
    TAB = tab; SET_PAGE = page || null; render();
  };
}, FX);

console.log("\n1. TODAY IS OUTSIDE THE REDESIGN");
const today = await p.evaluate(()=>{
  go('today', null);
  const scr = document.querySelector('#app [data-dg-screen="today"], #app [data-dg-screen="rest"]');
  const slabR = scr ? getComputedStyle(scr).getPropertyValue('--slab-r').trim() : null;
  return {found: !!scr, e2: !!document.querySelector('#app .dg-e2'), slabR};
});
ck("CONTROL: the Today screen was drawn", today.found);
ck("Today carries no .dg-e2", today.e2 === false);
ck("Today's cell is the flat one it had (--slab-r is the 12px control radius)", /var\(--ds-r-control\)|^12px$/.test(today.slabR || ""), today.slabR);
ck("Today's view function does not add the redesign's class",
   /data-dg-screen="\$\{restToday \? "rest" : "today"\}"/.test(SRC) && !/class="dg dg-screen dg-e2" data-dg-screen="\$\{restToday/.test(SRC));

console.log("\n2. EVERY OTHER SCREEN IS GLASS");
for(const [tab, page, sel] of [['history', null, '#app .card.hx-card'], ['body', null, '#app .nb-hero'],
                               ['program', null, '#app .card.pv-under'], ['sync', null, '#app .set-row'],
                               ['sync', 'sess', '#app .card']]){
  const g = await p.evaluate(([tab, page, sel])=>{
    go(tab, page);
    const el = document.querySelector(sel);
    if(!el) return null;
    const cs = getComputedStyle(el);
    const m = cs.backgroundImage.match(/linear-gradient\((?:180deg, )?(rgba?\([^)]*\))[^,]*, (rgba?\([^)]*\))/);
    const a = c=>{ const v = /rgba?\(([^)]*)\)/.exec(c || ""); if(!v) return NaN; const n = v[1].split(",").map(Number); return n.length > 3 ? n[3] : 1; };
    return {e2: !!el.closest('.dg-e2'), r: cs.borderTopLeftRadius, lit: !!m && a(m[1]) > a(m[2]),
      blur: /blur\(/.test(cs.backdropFilter || cs.webkitBackdropFilter || ""),
      spec: /inset 0px 1px 0px/.test(cs.boxShadow) || /rgba\(255, 255, 255, 0\.(2|3)\d*\)/.test(cs.backgroundImage)};
  }, [tab, page, sel]);
  const name = tab + (page ? "/" + page : "") + " " + sel.replace('#app ', '');
  ck(name + ": inside .dg-e2", !!g && g.e2);
  ck(name + ": 24px or larger liquid corner", !!g && parseFloat(g.r) >= 24, g && g.r);
  ck(name + ": a fill lit from the top", !!g && g.lit);
  ck(name + ": frosted", !!g && g.blur);
  ck(name + ": a specular top edge", !!g && g.spec);
}

console.log("\n3. ONE CREAM THING PER SCREEN; THE SELECTED TAB IS LIT GLASS");
for(const tab of ['history', 'body', 'program', 'research', 'sync']){
  const c = await p.evaluate(async tab=>{
    go(tab, null);
    await new Promise(r=> setTimeout(r, 400));          // the label's colour eases in
    const on = document.querySelector('nav button.on');
    const ocs = on && getComputedStyle(on);
    const cream = [...document.querySelectorAll('#app button, #app .btn')].filter(el=>{
      const r = el.getBoundingClientRect(); if(!r.width || !r.height) return false;
      return getComputedStyle(el).backgroundColor === 'rgb(233, 230, 225)';
    }).length;
    const lbl = on && on.querySelector('.nav-lbl');
    return {cream, tab: !!on, tabBg: ocs && ocs.backgroundColor, tabImg: ocs && ocs.backgroundImage, tabInk: lbl && getComputedStyle(lbl).color};
  }, tab);
  ck(tab + ": at most one cream button", c.cream <= 1, c.cream);
  if(tab === 'sync'){ ck("CONTROL: Settings has no tab in the bar (it is reached from Today)", c.tab === false); continue; }
  ck(tab + ": the selected tab is lit glass (an accent bloom), not a cream fill",
     c.tabBg !== 'rgb(233, 230, 225)' && /radial-gradient/.test(c.tabImg || "") && /124, 147, 255/.test(c.tabImg || ""), c.tabBg);
  ck(tab + ": and its label is in the ink", c.tabInk === 'rgb(233, 230, 225)', c.tabInk);
}

console.log("\n4. SHEETS FLOAT; FULL-SCREEN FACES DO NOT");
const sh = await p.evaluate(async()=>{
  go('program', null);
  showModal('<h3>Swap this exercise?</h3><p class="sub">x</p><div class="btn-row"><button class="btn ghost">Cancel</button><button class="btn">Swap</button></div>');
  await new Promise(r=> setTimeout(r, 450));
  const m = document.getElementById('modal'); const cs = getComputedStyle(m); const r = m.getBoundingClientRect();
  const grab = getComputedStyle(m, '::before').content;
  const out = {r: cs.borderBottomLeftRadius, gap: Math.round(innerHeight - r.bottom), side: Math.round(r.left), grab};
  hideModal();
  return out;
});
ck("a sheet has the 32px sheet corner at the bottom too", sh.r === "32px", sh.r);
ck("and floats off the bottom edge and the sides", sh.gap >= 10 && sh.side >= 10, sh.gap + " / " + sh.side);
ck("and has a grabber", sh.grab && sh.grab !== "none", sh.grab);
ck("the score card and the sleep page stay full-screen (no inset, no grabber)",
   /\.modal\.scf-m\{margin:0;box-shadow:none\}/.test(css) && /\.modal\.scf-m::before\{display:none\}/.test(css)
   && /\.modal\.sl-full\{margin:0;box-shadow:none\}/.test(css) && /\.modal\.sl-full::before\{display:none\}/.test(css));

console.log("\n5. MOTION");
const kf = (css.match(/@keyframes e2Rise\{([^}]*\}[^}]*)\}/) || [])[1] || "";
ck("CONTROL: the arrival keyframes exist", kf.length > 10, kf.length);
ck("arrival moves only transform and opacity", kf.length > 0 && !/(top|left|height|width|margin|filter|blur)\s*:/.test(kf), kf);
ck("it runs only on the render that changed tab (#app.view-in)", /#app\.view-in \.dg-e2 \.dg-body > \*\{animation:e2Rise/.test(css));
ck("the global Reduce Motion switch is still there",
   /@media \(prefers-reduced-motion: reduce\)\{\*\{transition:none!important;animation:none!important\}\}/.test(css));

ck("no page errors", errs.length === 0, errs.slice(0, 3).join(" | ") || "none");
await b.close();
console.log(bad ? "\nBROKEN: " + bad : "\nall good");
process.exit(bad ? 1 : 0);
