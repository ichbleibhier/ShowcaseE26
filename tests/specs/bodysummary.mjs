/* BODY, SUMMARY FIRST (owner, review R08 A).
   With the details closed, as a person first sees it: the verdict, the muscle map, at most
   three "things to know", then one "See all details" holding everything else. Nothing is
   lost: every section of the full page is inside the details. A thing to know opens the
   details and lands on its section. window.E26_BODY_FULL = true still draws the old page. */
import { readFileSync } from 'node:fs';
import { APP_URL, appFile, chromium } from './_e26.mjs';

const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
const b = await chromium.launch();
let bad = 0;
const ck = (what, ok, got)=>{ console.log((ok ? "  ok   " : "  BROKEN ") + what + (got === undefined ? "" : "  [" + got + "]")); if(!ok) bad++; };

async function open(full){
  const p = await b.newPage({viewport: {width: 390, height: 844}});
  const errs = []; p.on('pageerror', e=> errs.push(e.message));
  await p.route(/^https?:/, r=> r.abort());
  await p.addInitScript(f=>{ localStorage.clear(); window.E26_BODY_OPEN = false; window.E26_NO_LIVE3D = true;
    if(f) window.E26_BODY_FULL = true;
    localStorage.setItem('e26.account', JSON.stringify({id:'E26-X', key:'k'.repeat(32), name:'T', createdAt:1, cloud:false, ns:''}));
    localStorage.setItem('e26.ns0', 'E26-X'); }, full);
  await p.goto(APP_URL);
  await p.waitForFunction(()=> typeof S !== 'undefined' && !!S);
  await p.evaluate(fx=>{
    document.getElementById('splash')?.remove(); OB = null; PF = null; hideModal();
    Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
    S.tourDone = true; S.active = null; S.introSeen = INTRO_GEN; migrate(); try{ applySplit(); }catch(e){}
    window.__clear = ()=>{ ['preflight','aiFull'].forEach(id=> document.getElementById(id)?.remove());
      document.body.classList.remove('ai-open','onboarding','pfl-open'); };
    TAB = "body"; render(); __clear(); scrollTo(0, 0);
  }, FX);
  return {p, errs};
}
const read = p=> p.evaluate(()=>{
  const app = document.getElementById('app'), all = app.querySelector('[data-body-all]');
  const outside = el=> !all || !all.contains(el);
  const know = [...app.querySelectorAll('.nb-facts[aria-label="Things to know"] .nb-fact')];
  /* checkVisibility, not getClientRects: a closed <details> keeps its content laid out under
     content-visibility:hidden, so it still has rects while nobody can see it */
  const vis = el=> !!el && el.checkVisibility();
  return {
    all: !!all, open: all ? all.open : null, label: all ? all.querySelector('summary').textContent.trim() : "",
    verdict: vis(app.querySelector('.nb-hero')) && outside(app.querySelector('.nb-hero')),
    map: vis(app.querySelector('.bm-fig svg')) && outside(app.querySelector('.bm-fig')),
    know: know.map(x=> x.dataset.bodyFact), knowOutside: know.every(outside),
    /* the numbers block (data-body-stat tiles); the map's own advanced view has another .nb-tiles */
    tilesHidden: [...app.querySelectorAll('[data-body-stat]')].every(x=> !vis(x)),
    tilesInside: app.querySelectorAll('[data-body-stat]').length > 0 && [...app.querySelectorAll('[data-body-stat]')].every(x=> !!all && all.contains(x)),
    noticesInside: !app.querySelector('[data-body-notices]') || (!!all && all.contains(app.querySelector('[data-body-notices]'))),
    height: app.scrollHeight,
    sections: [...app.querySelectorAll('[data-body-target]')].map(x=> x.dataset.bodyTarget)
  };
});

const full = await open(true), sum = await open(false);
const F = await read(full.p), S1 = await read(sum.p);
ck("CONTROL: the old full page has no details door", F.all === false);
ck("summary: a 'See all details' door, closed", S1.all && S1.open === false && /See all details/.test(S1.label), S1.label);
ck("the verdict is above it and visible", S1.verdict);
ck("the muscle map is above it and visible", S1.map);
ck("at most three things to know, above the door", S1.know.length >= 1 && S1.know.length <= 3 && S1.knowOutside, S1.know.join(","));
ck("an open niggle or reminders come first when there are any",
   ["niggles", "notices"].indexOf(S1.know[0]) > -1 || S1.know[0] === "load", S1.know[0]);
ck("the numbers (tiles) are behind the door, not gone", S1.tilesHidden && S1.tilesInside);
ck("the reminders are behind the door too", S1.noticesInside);
ck("the page is far shorter", S1.height < F.height / 2, S1.height + " vs " + F.height);

/* NOTHING IS LOST: open the door and every section the full page has is there */
await sum.p.evaluate(()=>{ document.querySelector('[data-body-all]').open = true; });
await sum.p.waitForTimeout(1500);        // the tiles count up from 0 when they come into view
const fullText = await full.p.evaluate(()=> document.getElementById('app').innerText.replace(/\s+/g, ' '));
const sumText = await sum.p.evaluate(()=> document.getElementById('app').innerText.replace(/\s+/g, ' '));
/* every word of the full page, as many times as it appears there */
const count = t=> t.toLowerCase().split(/[^a-z0-9%.]+/).filter(Boolean).reduce((m, w)=> (m[w] = (m[w] || 0) + 1, m), {});
const cf = count(fullText), cs = count(sumText);
const missing = Object.keys(cf).filter(w=> (cs[w] || 0) < cf[w]).map(w=> w + " " + (cs[w] || 0) + "/" + cf[w]);
ck("CONTROL: the full page has plenty to compare", Object.keys(cf).length > 300, Object.keys(cf).length + " words");
ck("opened, every word of the full page is there as often", missing.length === 0, missing.slice(0, 8).join(", "));

/* A thing to know opens the door and lands on its section */
await sum.p.evaluate(()=>{ const d = document.querySelector('[data-body-all]'); d.open = false; BODY_ALL_OPEN = false; render(); __clear(); scrollTo(0, 0); });
const first = S1.know[0];
await sum.p.click(`.nb-facts[aria-label="Things to know"] [data-body-fact="${first}"]`);
await sum.p.waitForTimeout(200);
const land = await sum.p.evaluate(k=>{ const d = document.querySelector('[data-body-all]');
  const t = [...document.querySelectorAll('[data-body-target]')].find(x=> x.dataset.bodyTarget === k);
  const r = t && t.getBoundingClientRect(); return {open: d.open, top: r ? Math.round(r.top) : null}; }, first);
ck("tapping a thing to know opens the details", land.open === true);
ck("and lands on its section", land.top != null && land.top >= -2 && land.top < 300, String(land.top));
/* and it stays open across a redraw */
const stays = await sum.p.evaluate(()=>{ render(); return document.querySelector('[data-body-all]').open; });
ck("it stays open when the screen redraws", stays === true);

ck("no page errors", !full.errs.length && !sum.errs.length, full.errs.concat(sum.errs).join(" | "));
await b.close();
console.log(bad ? "\nFAILED: " + bad : "\nAll good");
process.exit(bad ? 1 : 0);
