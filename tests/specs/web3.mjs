import { chromium, APP_URL, appFile } from './_e26.mjs';
import { readFileSync, existsSync } from 'node:fs';
/* PHASE W3: EDITORIAL + LIQUID SHAPES (owner decisions #16-#18), and the rules that keep it
   from reaching where it must not.

   The editorial layer is a second <style id="ed3-css">, after the first one (which cssdupe
   and webredesign read, and which this phase did not touch). It is allowed to exist only on
   two conditions, and this spec is where they are held:
   1. EVERY selector in it is scoped: it names .ed3 (the class dgScreenHTML(), the record
      book, the day editor, the score card, the first-run columns, sheets and toasts carry),
      or it is the @font-face / @keyframes / @media furniture. A rule that is not scoped
      could restyle Today, which is locked.
   2. Today carries no .ed3 and draws exactly as it did: its hero, header and cycle keep the
      Instrument Sans face, and nothing under [data-dg-screen="today"] is in the scope.
   Then the look itself, measured in the browser: the display face is Inter Display and the
   files and licence are in the repository, the page is the flat #0a0a0a, the cream is
   #ebe6dc, rows are hairlines and not cards, and no tab has more than one cream button. */
const SRC = readFileSync(appFile('index.html'), 'utf8');
let bad = 0;
const ck = (what, ok, got)=>{ console.log((ok ? "  ok   " : "  BROKEN ") + what + (got === undefined ? "" : "  [" + got + "]")); if(!ok) bad++; };

console.log("\n1. THE SECOND STYLESHEET IS SCOPED, RULE BY RULE");
const m = SRC.match(/<style id="ed3-css">([\s\S]*?)<\/style>/);
ck("CONTROL: the editorial stylesheet is in the file", !!m && m[1].length > 5000, m ? m[1].length + " chars" : "missing");
const first = SRC.indexOf("<style"), mine = SRC.indexOf('<style id="ed3-css">');
ck("and it comes after the first stylesheet, so cssdupe and webredesign still read that one", first > -1 && mine > first, first + " < " + mine);
const css = m ? m[1].replace(/\/\*[\s\S]*?\*\//g, "") : "";
function selectors(text){
  const out = [];
  /* flatten @media blocks one level; skip @font-face and @keyframes bodies */
  let t = text.replace(/@(font-face|keyframes\s+[\w-]+)\s*\{(?:[^{}]*|\{[^{}]*\})*\}/g, "");
  t = t.replace(/@media[^{]*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g, "$1");
  /* split a selector list on its top-level commas only: :is(a, b) is one selector */
  const split = sel=>{ const parts = []; let depth = 0, cur = "", q = "";
    for(const ch of sel){
      if(q){ if(ch === q) q = ""; cur += ch; continue; }
      if(ch === '"' || ch === "'"){ q = ch; cur += ch; continue; }
      if(ch === "(" || ch === "[") depth++; if(ch === ")" || ch === "]") depth--;
      if(ch === "," && !depth){ parts.push(cur); cur = ""; } else cur += ch; }
    parts.push(cur); return parts; };
  for(const r of t.matchAll(/([^{}]+)\{[^{}]*\}/g)) split(r[1]).forEach(s=> out.push(s.trim()));
  return out.filter(Boolean);
}
const sels = selectors(css);
ck("CONTROL: the rules were read", sels.length > 300, sels.length + " selectors");
const unscoped = sels.filter(s=> !/\.ed3\b/.test(s));
unscoped.slice(0, 8).forEach(s=> console.log("    UNSCOPED  " + s));
ck("every selector is scoped under .ed3", unscoped.length === 0, unscoped.length + " unscoped");
const today = sels.filter(s=> /data-dg-screen="?today|\[data-today/.test(s));
ck("and none of them names Today", today.length === 0, today.join(" | ") || "none");
/* The control: the scanner must catch a planted unscoped rule. */
const planted = selectors(".ed3 .a{color:red}\n.b .c{color:red}\n@media (x){.ed3 .d{color:red}}\n.ed3 [title=\"a, b\"]{color:red}");
ck("CONTROL: an unscoped rule is caught", planted.filter(s=> !/\.ed3\b/.test(s)).join() === ".b .c", planted.join(" | "));

console.log("\n2. THE DISPLAY FACE IS IN THE REPOSITORY, WITH ITS LICENCE");
["assets/fonts/InterDisplay-ExtraBold.woff2", "assets/fonts/InterDisplay-Bold.woff2", "assets/fonts/InterDisplay-LICENSE.txt"].forEach(f=>
  ck(f + " is present", existsSync(appFile(f))));
ck("the licence is the SIL Open Font License", /SIL Open Font License/.test(readFileSync(appFile("assets/fonts/InterDisplay-LICENSE.txt"), "utf8")));
const faces = [...css.matchAll(/@font-face\s*\{[^}]*\}/g)].map(m=> m[0]);
ck("no font is loaded from a font host by this layer",
   faces.length >= 2 && faces.every(f=> /src:url\(assets\/fonts\//.test(f)) && !/fonts\.googleapis|fonts\.gstatic/.test(css),
   faces.length + " @font-face");

console.log("\n3. IN THE BROWSER");
const b = await chromium.launch();
const p = await b.newPage({viewport:{width:390, height:844}});
await p.addInitScript(()=>{ window.E26_NO_LIVE3D = true;
  localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'T',createdAt:1,cloud:false,ns:''}));
  localStorage.setItem('e26.ns0','E26-X'); });
await p.goto(APP_URL);
await p.waitForFunction(()=> typeof S !== 'undefined' && !!S && typeof render === 'function', null, {timeout:20000});
const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
await p.evaluate(fx=>{
  const sp = document.getElementById('splash'); if(sp) sp.remove();
  Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
  S.tourDone = true; S.active = null; S.sleepAsked = todayStr();
  S.introSeen = (typeof INTRO_GEN === 'number') ? INTRO_GEN : 1;
  try{ OB = null; }catch(e){}
  migrate(); try{ applySplit(); }catch(e){}
  window.go = (tab, page)=>{ TAB = tab; SET_PAGE = page || null; try{ RECORDS_OPEN = false; }catch(e){} render(); };
}, FX);
await p.evaluate(()=> document.fonts.ready);

const t = await p.evaluate(async ()=>{
  go('today');
  await new Promise(res=> setTimeout(res, 450));
  const scr = document.querySelector('#app [data-dg-screen="today"]');
  const word = document.querySelector('#app [data-dg-screen="today"] .dg-top h1');
  return {screen: !!scr, ed3: document.querySelectorAll('#app .ed3').length,
    face: word ? getComputedStyle(word).fontFamily : "",
    navOn: (()=>{ const n = document.querySelector('nav button.on .nav-lbl'); return n ? getComputedStyle(n).backgroundColor : ""; })()};
});
ck("CONTROL: Today rendered", t.screen);
ck("Today carries no .ed3 anywhere", t.ed3 === 0, t.ed3);
ck("Today's header keeps Instrument Sans", /Instrument Sans/.test(t.face) && !/Inter Display/.test(t.face), t.face.split(",")[0]);
/* The tab bar is shared chrome, not the locked page (lead, 7 Dec): Today has the editorial
   bar too, its selected tab a cream pill. todaylock.mjs proves nothing above the bar moved. */
ck("the tab bar is the editorial one on Today too", t.navOn === "rgb(235, 230, 220)", t.navOn);

const TABS = [["history"], ["body"], ["program"], ["research"], ["sync"], ["sync", "sess"]];
for(const [tab, page] of TABS){
  const r = await p.evaluate(async ([tab, page])=>{
    go(tab, page);
    await new Promise(res=> setTimeout(res, 450));   // the selected tab's pill fades in
    const scr = document.querySelector('#app .ed3');
    const num = document.querySelector('#app .ed3 .dg-num');
    const creams = [...document.querySelectorAll('#app .btn')].filter(el=> el.offsetParent && getComputedStyle(el).backgroundColor === "rgb(235, 230, 220)");
    const cards = [...document.querySelectorAll('#app .ed3 .card')].filter(el=> el.offsetParent);
    const boxed = cards.filter(el=>{ const c = getComputedStyle(el); return parseFloat(c.borderTopLeftRadius) > 0 || c.backgroundImage !== "none" || c.backgroundColor !== "rgba(0, 0, 0, 0)"; });
    const navOn = document.querySelector('nav button.on .nav-lbl');
    return {ed3: !!scr, ink: scr ? getComputedStyle(scr).color : "",
      bodyBg: getComputedStyle(document.body).backgroundColor,
      numFace: num ? getComputedStyle(num).fontFamily : "(no hero)",
      creams: creams.length, cards: cards.length, boxed: boxed.length,
      pill: navOn ? getComputedStyle(navOn).backgroundColor : "(no tab)"};
  }, [tab, page]);
  const name = tab + (page ? ":" + page : "");
  ck(name + ": drawn in the editorial scope", r.ed3);
  ck(name + ": cream ink on the flat near-black", r.ink === "rgb(235, 230, 220)" && r.bodyBg === "rgb(10, 10, 10)", r.ink + " on " + r.bodyBg);
  if(r.numFace !== "(no hero)") ck(name + ": the display number or word is Inter Display", /^"?Inter Display/.test(r.numFace), r.numFace.split(",")[0]);
  ck(name + ": at most one cream button", r.creams <= 1, r.creams);
  ck(name + ": sections are hairline rows, not boxes", r.boxed === 0, r.boxed + " of " + r.cards + " boxed");
  if(tab !== "sync") ck(name + ": the selected tab is a cream pill", r.pill === "rgb(235, 230, 220)", r.pill);
}

const rec = await p.evaluate(()=>{
  TAB = 'history'; RECORDS_OPEN = true; render();
  const h = document.querySelector('#app .ed3 [data-ed-bake="hero-records"]');
  const m = h && h.querySelector('.ed-bake-m');
  return {head: !!h, label: h ? h.getAttribute('aria-label') : "", media: m ? m.tagName : "",
          src: m ? (m.getAttribute('poster') || m.getAttribute('src')) : ""};
});
/* Lane RS delivered the heads: Records opens on its baked "rec / ords." under the amber star
   (was: a live "records." word with a cut-out star pasted over it). */
ck("Records opens on its baked head, the star refracting the word", rec.head && /hero-records\.webp$/.test(rec.src), rec.src);
ck("and the baked word is named to a screen reader", rec.label === "records.", rec.label);

const sheet = await p.evaluate(async ()=>{
  go('program');
  showModal('<h3>Swap?</h3><div class="btn-row"><button class="btn ghost">No</button><button class="btn">Yes</button></div>');
  await new Promise(r=> setTimeout(r, 60));
  const m = document.getElementById('modal');
  const out = {ed3: m.classList.contains('ed3'), h: getComputedStyle(m.querySelector('h3')).fontFamily};
  hideModal();
  return out;
});
ck("a sheet carries the editorial layer, its title in the display face", sheet.ed3 && /Inter Display/.test(sheet.h), sheet.h.split(",")[0]);

console.log("\n4. MOTION");
ck("the body's blocks rise on a tab change, transform and opacity only",
   /@keyframes edRise\{from\{opacity:0;transform:translateY\(14px\)\}to\{opacity:1;transform:none\}\}/.test(css));
ck("and Reduce Motion turns the rise into a fade",
   /@media \(prefers-reduced-motion: reduce\)\{\s*#app\.view-in > \.ed3 \.dg-body > \*\{animation:edFade/.test(css));
ck("the global reduce-motion switch is still in the first stylesheet",
   /@media \(prefers-reduced-motion: reduce\)\{\*\{transition:none!important;animation:none!important\}\}/.test(SRC));

await b.close();
console.log(bad ? "\nBROKEN: " + bad : "\nall good");
process.exit(bad ? 1 : 0);
