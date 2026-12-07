import { chromium, APP_URL, appFile } from './_e26.mjs';
import { readFileSync } from 'node:fs';
/* OWNER-DECISIONS #20: "make it so you can only use the gym mode not the original with the
   extremely long page that's default".

   1. There is no way back to the long page: no Gym mode / All lifts tool on the session and
      no layout choice in Settings > The workout screen.
   2. A stored "regular" (and the older "list") opens gym mode; nothing else in the data moves.
   3. Nothing the long page offered is unreachable: every lift is one tap away in the lift
      index, and on the lift you are on every control the long page had is there, along
      with the session-wide ones (tools, add exercise, note, feel, finish, discard).
   4. Each step draws exactly one lift (a superset is one step). */
const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
let bad = 0;
const ck = (what, ok, got)=>{ console.log((ok ? "  ok   " : "  BROKEN ") + what + (got === undefined ? "" : "  [" + got + "]")); if(!ok) bad++; };
const b = await chromium.launch();
const p = await b.newPage({viewport:{width:390, height:844}});
const errs = [];
p.on('pageerror', e=> errs.push(e.message));
await p.addInitScript(()=>{ window.E26_NO_LIVE3D = true; localStorage.clear();
  localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'T',createdAt:1,cloud:false,ns:''}));
  localStorage.setItem('e26.ns0','E26-X'); });
await p.goto(APP_URL);
await p.waitForFunction(()=> typeof S !== 'undefined' && !!S && typeof render === 'function', null, {timeout:20000});
await p.evaluate(fx=>{
  window.boot = (mode)=>{
    const sp = document.getElementById('splash'); if(sp) sp.remove();
    try{ OB = null; }catch(e){} try{ PF = null; }catch(e){} try{ hideModal(); }catch(e){}
    ['preflight','aiFull'].forEach(id=>{ const el = document.getElementById(id); if(el) el.hidden = true; });
    document.body.classList.remove('ai-open','onboarding','pfl-open');
    Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
    S.tourDone = true; S.active = null; S.sleepAsked = todayStr();
    S.introSeen = (typeof INTRO_GEN === 'number') ? INTRO_GEN : 1;
    S.viewMode = mode;
    migrate(); try{ applySplit(); }catch(e){}
  };
}, FX);

console.log("\n1. NO WAY BACK TO THE LONG PAGE");
const sw = await p.evaluate(()=>{
  boot("regular");
  const wid = (S.rotation || Object.keys(S.program))[0];
  startWorkout(typeof wid === 'string' ? wid : Object.keys(S.program)[0]);
  document.getElementById('preflight')?.remove(); PF = null; hideModal();
  TAB = 'workout'; render();
  const onSession = !!document.getElementById('gymModeBtn');
  TAB = 'sync'; SET_PAGE = 'screen'; render();
  const inSettings = document.querySelectorAll('#app [data-vmode]').length;
  const says = (document.querySelector('#app .sd-hero') || {textContent:""}).textContent;
  TAB = 'workout'; SET_PAGE = null; render();
  return {onSession, inSettings, says, src: typeof viewFocusSession, tool: typeof gymModeToolHTML};
});
ck("no layout switch on the session", sw.onSession === false);
ck("no layout choice in Settings > The workout screen", sw.inSettings === 0, sw.inSettings);
ck("which names gym mode instead", /Gym mode/.test(sw.says), sw.says.replace(/\s+/g, " ").trim().slice(0, 60));
ck("and the old switch's code is gone, not hidden", sw.src === "undefined" && sw.tool === "undefined", sw.src + "/" + sw.tool);

console.log("\n2. A STORED LONG-PAGE CHOICE OPENS GYM MODE");
for(const mode of ["regular", "list", undefined]){
  const r = await p.evaluate(m=>{ boot(m); return S.viewMode; }, mode);
  ck("stored " + JSON.stringify(mode) + " reads as gym mode", r === "focus", r);
}

console.log("\n3. EVERY LIFT IS ONE TAP AWAY, EACH STEP ONE LIFT");
const steps = await p.evaluate(async ()=>{
  boot("regular");
  const wid = (S.rotation || Object.keys(S.program))[0];
  startWorkout(typeof wid === 'string' ? wid : Object.keys(S.program)[0]);
  document.getElementById('preflight')?.remove(); PF = null; hideModal();
  TAB = 'workout'; render();
  const n = document.querySelectorAll('[data-fjump]').length;
  const out = [];
  for(let k = 0; k < n; k++){
    const row = document.querySelectorAll('[data-fjump]')[k];
    const i = parseInt(row.dataset.fjump, 10);
    row.click();
    await new Promise(r=> setTimeout(r, 20));
    out.push({i, focus: S.active.focusIdx, cards: document.querySelectorAll('#app [data-workout-lift]').length});
  }
  return {n, stops: out, entries: S.active.entries.length};
});
ck("CONTROL: the session has lifts", steps.entries >= 3, steps.entries);
ck("the lift index lists every stop", steps.n >= 3 && steps.n <= steps.entries, steps.n + " of " + steps.entries);
ck("every row takes you to its lift", steps.stops.every(x=> x.focus === x.i), JSON.stringify(steps.stops.map(x=> x.focus)));
ck("and each step draws exactly one lift", steps.stops.every(x=> x.cards === 1), steps.stops.map(x=> x.cards).join(","));

console.log("\n4. EVERYTHING THE LONG PAGE OFFERED IS STILL HERE");
const has = await p.evaluate(async ()=>{
  S.active.focusIdx = 0; render();
  const q = sel=> !!document.querySelector('#app ' + sel);
  return {
    "move earlier/later": q('[data-exup]') && q('[data-exdown]'),
    "switch exercise": q('[data-exswap], [data-pairswap], .ex-more'),
    "note on the lift": q('[data-exnote]'),
    "skip today": q('[data-exskip]'),
    "add and remove a set": q('[data-addset]') && q('[data-rmset]'),
    "set rows with a tick": q('.set .chk'),
    "last time": q('.exc, .ex-hint'),
    "short on time": q('#timeBoxBtn'),
    "somewhere else today": q('#travelBtn'),
    "add an exercise": q('#workoutAddExercise'),
    "session note": q('#sessNote'),
    "how it felt": q('[data-feel]'),
    "finish": q('#finishBtn'),
    "discard": q('#discardBtn'),
    "previous / next": q('[data-fprev]') && q('[data-fnext]'),
    "the progress bar": q('#sessBar')
  };
});
Object.keys(has).forEach(k=> ck(k, has[k] === true));

console.log("\n5. NEXT STEPS THROUGH, AND THE DATA IS UNTOUCHED BY MOVING");
const nav = await p.evaluate(async ()=>{
  const before = JSON.stringify(S.active.entries);
  S.active.focusIdx = 0; render();
  document.querySelector('[data-fnext]').click();
  await new Promise(r=> setTimeout(r, 20));
  const after1 = S.active.focusIdx;
  document.querySelector('[data-fprev]').click();
  await new Promise(r=> setTimeout(r, 20));
  return {after1, back: S.active.focusIdx, same: JSON.stringify(S.active.entries) === before};
});
ck("Next moves on", nav.after1 >= 1, nav.after1);
ck("Prev comes back", nav.back === 0, nav.back);
ck("moving between lifts writes nothing into the session's entries", nav.same);
ck("no page errors", errs.length === 0, errs.join(" | "));

await b.close();
console.log(bad ? "\nBROKEN: " + bad : "\nall good");
process.exit(bad ? 1 : 0);
