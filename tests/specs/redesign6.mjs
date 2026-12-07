import { chromium, APP_URL, appFile } from './_e26.mjs';
import { readFileSync } from 'node:fs';
/* REDESIGN, ROUND 6: WHAT WAS ASKED FOR AFTER THE FIVE PHASES.

   One-limb sets say which side goes and can be swapped afterwards; the session editor can
   change when, how long and which day; text grows with the phone's text size (or a set
   size) while the art and tab bar keep theirs; settings are cards again; the superset
   card has the same menu as every other; and copper is gone from the source. */
const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
const SRC = readFileSync(appFile('index.html'), 'utf8');
const b = await chromium.launch();
const p = await b.newPage({viewport:{width:390,height:900}});
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
const native=[]; p.on('dialog',d=>{ native.push(d.message()); d.dismiss(); });
await p.addInitScript(()=>{ localStorage.clear();
  localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Fer',createdAt:1,cloud:false,ns:''}));
  localStorage.setItem('e26.ns0','E26-X'); });
await p.goto(APP_URL,{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=> typeof S!=='undefined' && !!S, null, {timeout:20000});
let bad=0;
const ck=(what,ok,got)=>{ console.log((ok?"  ok   ":"  BROKEN ")+what+(got===undefined?"":"  ["+got+"]")); if(!ok) bad++; };
await p.evaluate(fx=>{
  window.boot = ()=>{
    const sp=document.getElementById('splash'); if(sp) sp.remove();
    try{OB=null}catch(e){} try{PF=null}catch(e){} try{hideModal()}catch(e){}
    document.getElementById('preflight')?.remove();
    document.body.classList.remove('ai-open','onboarding','pfl-open');
    Object.keys(S).forEach(k=>{ delete S[k]; });
    Object.keys(fx).forEach(k=>{ S[k] = JSON.parse(JSON.stringify(fx[k])); });
    S.tourDone = true; S.active = null; migrate(); try{ applySplit(); }catch(e){}
    PAIR_OPEN = null;
  };
}, FX);

console.log("\n1. A ONE-LIMB EXERCISE SAYS WHICH SIDE GOES, AND THE SIDES CAN BE SWAPPED");
const side = await p.evaluate(async()=>{
  boot();
  const day = ROTATION.find(d=> (S.program[d]||[]).some(e=> altStyle(e) === "side"));
  startWorkout(day); document.getElementById('preflight')?.remove(); PF = null;
  document.body.classList.remove('pfl-open'); TAB = 'workout'; render();
  const ei = S.active.entries.findIndex(e=> entryPerSide(e));
  const en = S.active.entries[ei];
  const card = [...document.querySelectorAll('[data-workout-lift]')].find(c=> c.textContent.indexOf(en.name) > -1);
  const open = card && card.querySelector('.pair-open');
  const order = open && (open.querySelector('.pr-order') || {}).textContent || "";
  const swap = open && open.querySelector('[data-pairswap]');
  const st = en.sets[0];
  st.sides = st.sides || {};
  st.sides.L = Object.assign({}, st.sides.L, {weight:"40", reps:"12"});
  st.sides.R = Object.assign({}, st.sides.R, {weight:"40", reps:"9"});
  render();
  document.querySelector(`[data-pairswap="${ei}:0"]`).click();
  await new Promise(r=>setTimeout(r,60));
  const after = S.active.entries[ei].sets[0].sides;
  const read = sideSets(S.active.entries[ei]).filter(x=> x.pair === 0).map(x=> x.side + (x.ref && x.ref.reps));
  return {name: en.name, opened: !!open, order: order.trim(), swap: !!swap,
          L: after.L && after.L.reps, R: after.R && after.R.reps, read: read.join(","),
          w: document.querySelectorAll('#app [data-setwarm], #app .wu-btn').length};
});
ck("CONTROL: the session has a one-limb movement", !!side.name, side.name);
ck("its next set is open without being tapped", side.opened);
ck("and says which side goes first, in words", /^(Left|Right) .+ first, then (left|right)/.test(side.order), side.order);
ck("it carries a Swap sides button", side.swap);
ck("Swap sides moves the numbers across", side.L === "9" && side.R === "12", "L " + side.L + " / R " + side.R);
ck("and the app reads the swapped pair back through its adapter", /L9/.test(side.read) && /R12/.test(side.read), side.read);
ck("there is no W warm-up toggle anywhere on the screen", side.w === 0, side.w);

console.log("\n2. THE SESSION EDITOR CHANGES WHEN, HOW LONG AND WHICH DAY");
const ed = await p.evaluate(async()=>{
  boot();
  const s = S.sessions[S.sessions.length - 2];
  const id = s.id, wasDay = s.workoutId, len = s.finishedAt - s.startedAt;
  openSessionEditor(id);
  const d = document.getElementById('seDate'), t = document.getElementById('seTime');
  const m = document.getElementById('seMins'), day = document.getElementById('seDay');
  const has = !!(d && t && m && day);
  const target = new Date(s.startedAt - 3 * 864e5);
  const ds = target.toLocaleDateString("en-CA");
  d.value = ds; t.value = "06:15"; d.dispatchEvent(new Event('change'));
  await new Promise(r=>setTimeout(r,60));
  const s2 = S.sessions.find(x=> x.id === id);
  const moved = s2.date === ds && new Date(s2.startedAt).getHours() === 6 && (s2.finishedAt - s2.startedAt) === len;
  const sorted = S.sessions.every((x, i, a)=> i === 0 || (a[i-1].startedAt || 0) <= (x.startedAt || 0));
  const m2 = document.getElementById('seMins'); m2.value = "42"; m2.dispatchEvent(new Event('change'));
  await new Promise(r=>setTimeout(r,60));
  const mins = Math.round((s2.finishedAt - s2.startedAt) / 60000);
  const day2 = document.getElementById('seDay');
  const other = [...day2.options].map(o=> o.value).find(v=> v !== wasDay);
  day2.value = other; day2.dispatchEvent(new Event('change'));
  await new Promise(r=>setTimeout(r,60));
  hideModal();
  return {has, moved, sorted, mins, day: S.sessions.find(x=> x.id === id).workoutId, other};
});
ck("the editor has date, time, minutes and day", ed.has);
ck("changing the date and time moves the session and keeps its length", ed.moved);
ck("and the log stays in order", ed.sorted);
ck("minutes set the length", ed.mins === 42, ed.mins);
ck("the day can be changed", ed.day === ed.other, ed.day);

console.log("\n3. TEXT GROWS WITH THE SETTING; THE ART AND THE TAB BAR KEEP THEIR SIZE");
const tz = await p.evaluate(async()=>{
  boot();
  trainPrefs().textSize = "auto"; TAB = 'history'; render();
  const autoZoom = document.documentElement.style.zoom || "1";
  trainPrefs().textSize = "1.3"; TAB = 'history'; render();
  const z = document.documentElement.style.zoom;
  const rule = (document.getElementById('textScaleStyle') || {}).textContent || "";
  const navZ = getComputedStyle(document.querySelector('nav')).zoom;
  const W = document.documentElement.clientWidth;
  const wide = document.documentElement.scrollWidth > W + 1;
  TAB = 'today'; render();
  const todayZ = document.documentElement.style.zoom || "1";
  trainPrefs().textSize = "auto"; TAB = 'sync'; SET_PAGE = 'screen'; render();
  const ctl = document.querySelectorAll('#app [data-preftextsize]').length;
  SET_PAGE = null; render();
  return {autoZoom, z, rule: /nav[^{]*\{zoom:0\.7692\}/.test(rule), navZ, wide, todayZ, ctl};
});
ck("CONTROL: with no phone setting to read (desktop Chromium), Automatic is 1", tz.autoZoom === "1", tz.autoZoom);
ck("a set size of 1.3 zooms the page", tz.z === "1.3", tz.z);
ck("the tab bar and the glass are counter-zoomed back", tz.rule, tz.navZ);
ck("nothing runs off the side", tz.wide === false);
ck("Today, a fixed composition, keeps its size", tz.todayZ === "1", tz.todayZ);
ck("Settings offers the five text sizes", tz.ctl === 5, tz.ctl);

console.log("\n4. SETTINGS ARE CARDS; THE SUPERSET HAS THE SAME MENU; NO COPPER");
/* WHAT THIS SECTION USED TO EXPECT, AND WHY IT WAS WRONG. It asked for the element
   cells - 6px radius, three across, a periodic-table row. Those were shown to the owner
   and rejected: the two-letter symbols ("Tr", "Ws") were not something anyone could
   read, and the icon discs that replaced them were rejected too. What shipped is two
   across, 12px, each card carrying a plain line icon, the full name and the current
   value. The test was describing a design that was turned down.

   The flatness check also has to be written differently. --slab paints its one colour
   as linear-gradient(base, base) so it can clip the hairline to border-box, so "the
   background mentions a gradient" is true of a deliberately flat cell and would stay
   true of the glowing slab that was rejected. The two stops are compared instead: equal
   means flat. */
const ui = await p.evaluate(()=>{
  boot(); TAB = 'sync'; SET_PAGE = null; render();
  const rows = [...document.querySelectorAll('#app .set-row')];
  const r0 = rows[0] && getComputedStyle(rows[0]);
  const grid = getComputedStyle(document.querySelector('#app .set-list')).gridTemplateColumns.split(" ").length;
  const parts = r => !!(r.querySelector('.set-row-i') && r.querySelector('.set-row-n') && r.querySelector('.set-row-v'));
  /* the first layer of the fill, as "linear-gradient(A, B)" */
  const stops = (r0 ? r0.backgroundImage : "").match(/^linear-gradient\((rgba?\([^)]*\)), (rgba?\([^)]*\))\)/);
  return {rows: rows.length, radius: r0 && r0.borderTopLeftRadius, grid,
    allParts: rows.length > 0 && rows.every(parts),
    withoutParts: rows.filter(r => !parts(r)).length,
    flat: !!stops && stops[1] === stops[2], stops: (r0 ? r0.backgroundImage : "").match(/^linear-gradient\((?:180deg, )?(rgba?\([^)]*\))[^,]*, (rgba?\([^)]*\))/) ? (r0.backgroundImage.match(/^linear-gradient\((?:180deg, )?(rgba?\([^)]*\))[^,]*, (rgba?\([^)]*\))/) || []).slice(1, 3) : null, fill: stops ? stops[1] : (r0 && r0.backgroundImage.slice(0, 30)),
    symbols: document.querySelectorAll('#app .set-row-sym').length};
});
ck("every setting is a card with an icon, its name and its value", ui.rows >= 12 && ui.allParts,
   ui.rows + " cards, " + ui.withoutParts + " missing a part");
/* PHASE E2 (OWNER-DECISIONS #17): the owner now WANTS the glass cards on the web. The
   check is the same two measurements, now asking for the new values: the 24px liquid
   corner, and a fill lit from above (the first stop brighter than the second) where it
   used to ask for two equal stops. */
const alphaOf = c=> { const m = /rgba?\(([^)]*)\)/.exec(c || ""); if(!m) return NaN; const v = m[1].split(",").map(Number); return v.length > 3 ? v[3] : 1; };
ck("the cards are 24px glass lit from the top (decision #17), not the flat cell", ui.radius === "24px" && ui.stops && alphaOf(ui.stops[0]) > alphaOf(ui.stops[1]),
   ui.radius + " / " + ui.fill);
ck("the rejected element symbols are gone", ui.symbols === 0, ui.symbols);
ck("two across", ui.grid === 2, ui.grid);

/* THE CHECK MUST BE ABLE TO FAIL. Take the value off one card and the parts check has
   to notice; without this it would pass on any page that happened to have .set-row at
   all, which is how the expectation above survived a design being rejected. */
const dmg = await p.evaluate(()=>{
  const row = document.querySelector('#app .set-row');
  const v = row && row.querySelector('.set-row-v');
  if(!v) return null;
  const parent = v.parentNode, next = v.nextSibling;
  v.remove();
  const rows = [...document.querySelectorAll('#app .set-row')];
  const parts = r => !!(r.querySelector('.set-row-i') && r.querySelector('.set-row-n') && r.querySelector('.set-row-v'));
  const stillAll = rows.every(parts);
  parent.insertBefore(v, next);
  return {stillAll, restored: !!row.querySelector('.set-row-v')};
});
ck("CONTROL: a card missing its value fails the check", dmg !== null && dmg.stillAll === false && dmg.restored,
   dmg && JSON.stringify(dmg));
const sup = /<details class="ex-more ss-hdr-ctl">/.test(SRC) && !/<span class="icon-btns ex-ctl ss-hdr-ctl">/.test(SRC);
ck("the superset header uses the ⋯ menu, not the glyph strip", sup);
ck("no copper hex or channels anywhere", !/c98a4b|201,\s*138,\s*75|201,\s*154,\s*52|#d18049|var\(--copper\)/i.test(SRC));
ck("no native dialog opened", native.length === 0, native.join(" | ") || "none");

ck("no page errors", errs.length === 0, errs.join(" | ") || "none");
await b.close();
console.log(bad ? "\nFAILED: " + bad : "\nAll good");
process.exit(bad ? 1 : 0);
