/* A SESSION LOGGED ON THE NATIVE APP READS CORRECTLY IN THE WEB APP.

   tests/fixtures/native-session.json is the native app's own output for a known workout
   (mobile/__tests__/workout.test.ts fails if the native code stops producing exactly it).
   Here it is added to the real 74-session fixture the way a sync would add it, and the web
   app is held to reading it: migrate() keeps it untouched, History lists it, the volume and
   set count are the web's own figures for it, the cycle counts the day as done, Today and
   the Plan still render, and nothing throws. */
import { readFileSync } from 'node:fs';
import { APP_URL, appFile, chromium } from './_e26.mjs';

const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
const NS = JSON.parse(readFileSync(appFile('tests/fixtures/native-session.json'), 'utf8'));
const b = await chromium.launch();
let bad = 0;
const ck = (what, ok, got)=>{ console.log((ok ? "  ok   " : "  BROKEN ") + what + (got === undefined ? "" : "  [" + got + "]")); if(!ok) bad++; };

const p = await b.newPage({viewport: {width: 390, height: 900}});
const errs = []; p.on('pageerror', e=> errs.push(e.message));
await p.route(/^https?:/, r=> r.abort());
await p.addInitScript(()=>{ localStorage.clear();
  localStorage.setItem('e26.account', JSON.stringify({id:'E26-X', key:'k'.repeat(32), name:'T', createdAt:1, cloud:false, ns:''}));
  localStorage.setItem('e26.ns0', 'E26-X'); window.E26_NO_LIVE3D = true; });
await p.goto(APP_URL);
await p.waitForFunction(()=> typeof S !== 'undefined' && !!S);

const r = await p.evaluate(([fx, ns])=>{
  document.getElementById('splash')?.remove(); OB = null; PF = null; hideModal();
  Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
  S.tourDone = true; S.active = null; S.introSeen = INTRO_GEN;
  /* CONTROL: the same state without the native session, so "the cycle counts it" means
     the native session did it */
  migrate(); try{ applySplit(); }catch(e){}
  /* a fresh cycle that opened an hour before the native workout, so the only session in
     it is the one under test (in the fixture's own cycle Push A is already done) */
  S.cycleStart = ns.startedAt - 3600e3; S.cycleDone = []; S.cycleManual = true; S.pointer = 0;
  try{ recomputeCycle(false); }catch(e){}
  const before = (S.cycleDone || []).includes(ROTATION.indexOf(ns.workoutId));
  S.sessions.push(JSON.parse(JSON.stringify(ns)));
  migrate(); try{ applySplit(); }catch(e){}
  const kept = S.sessions.find(x=> x.id === ns.id);
  const out = {
    kept: !!kept, sameSets: !!kept && JSON.stringify(kept.entries.map(e=> e.sets)) === JSON.stringify(ns.entries.map(e=> e.sets)),
    vol: kept ? sessVolume(kept) : null, sets: kept ? sessSets(kept) : null,
    unit: kept && kept.unit, by: kept && kept.by,
  };
  try{ recomputeCycle(false); }catch(e){ out.cycleErr = String(e); }
  const slot = ROTATION.indexOf(ns.workoutId);
  out.cycleDone = (S.cycleDone || []).includes(slot);
  out.slot = slot; out.before = before;
  const texts = {};
  for(const tab of ['history', 'today', 'program']){
    TAB = tab; SET_PAGE = null; render();
    texts[tab] = document.getElementById('app').innerText;
    if(tab === 'history'){ const c = document.querySelector('[data-sess="' + ns.id + '"]'); out.card = c ? c.innerText : null; }
  }
  out.texts = texts;
  return out;
}, [FX, NS]);

ck("migrate() keeps the native session, sets byte-identical", r.kept && r.sameSets);
ck("its unit and origin marks survive", r.unit === "lb" && r.by === "native", r.unit + " " + r.by);
/* the expected figures, worked by hand from the fixture file: 102.5x10 + 102.5x9 + 154.8x6 */
const want = 102.5 * 10 + 102.5 * 9 + 154.8 * 6;
ck("the web's volume for it is the logged load x reps", Math.abs(r.vol - want) < 1e-9, r.vol + " vs " + want);
ck("the web counts its three logged sets", r.sets === 3, r.sets);
ck("CONTROL: without it, that day is not done this cycle", r.before === false, r.before);
ck("the cycle counts the day as done", r.slot >= 0 && r.cycleDone && !r.cycleErr, "slot " + r.slot + (r.cycleErr ? " " + r.cycleErr : ""));
ck("History has a card for this very session, named Push A", !!r.card && /Push A/.test(r.card),
   (r.card || "no card").slice(0, 120).replace(/\s+/g, " "));
ck("Today and the Plan still render", r.texts.today.length > 50 && r.texts.program.length > 50);
ck("no page errors", errs.length === 0, errs.join(" | "));
await b.close();
console.log(bad ? "\nFAILED: " + bad : "\nAll good");
process.exit(bad ? 1 : 0);
