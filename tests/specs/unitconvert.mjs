/* SWITCHING POUNDS <-> KILOS CONVERTS (owner, review R05 B; docs/UNIT-CONVERSION.md).

   Held field by field against the real 74-session fixture:
   - every LOAD is the old value x 0.45359237, to 2 decimals;
   - everything that is NOT a load is byte-identical (rep counts such as rebuild.top,
     statistical weights such as lmCal.w, flags, dates, notes);
   - metrics that are linear in load (session volume, e1RM) scale by the same factor, so
     nothing changes meaning;
   - switching back returns every load to its original value;
   - undo puts the state back exactly, and keeps a session logged after the switch;
   - each session records the unit it was logged in. */
import { readFileSync } from 'node:fs';
import { APP_URL, appFile, chromium } from './_e26.mjs';

const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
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
await p.evaluate(fx=>{
  document.getElementById('splash')?.remove(); OB = null; PF = null; hideModal();
  Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
  S.tourDone = true; S.active = null; S.introSeen = INTRO_GEN; migrate(); save();
  window.__metrics = ()=> ({
    vol: (S.sessions || []).slice(-10).map(x=> sessVolume(x)),
    e1: (S.sessions || []).slice(-10).flatMap(x=> (x.entries || []).flatMap(e=> (e.sets || [])
          .filter(st=> st && st.weight !== "" && st.weight != null && st.reps).map(st=> e1rmOfSet(st)))).slice(0, 60)
  });
}, FX);

const before = await p.evaluate(()=> ({S: JSON.parse(JSON.stringify(S)), m: __metrics(), units: trainPrefs().units}));
ck("CONTROL: the fixture is logged in pounds", before.units === "lb", before.units);

/* -- lb -> kg -- */
const r1 = await p.evaluate(async ()=> await switchUnitsConverting("kg"));
const mid = await p.evaluate(()=> ({S: JSON.parse(JSON.stringify(S)), m: __metrics(), units: trainPrefs().units,
  backup: !!unitBackupInfo()}));
ck("the switch converts and reports how many values", r1.ok && r1.n > 500, JSON.stringify(r1));
ck("the unit is kilos now", mid.units === "kg", mid.units);
ck("a backup was saved first", mid.backup === true);

const F = 0.45359237, r2 = v=> Math.round(v * 100) / 100;
/* the app's own rule (convertLoadValue): 2 decimals, or the 0.05 step when within the
   rounding error of one, so the round trip below is exact */
const conv = (v, f)=>{ const x = v * f, st = Math.round(x / 0.05) * 0.05;
  return Math.abs(x - st) <= 0.0051 * Math.max(f, 1) ? Math.round(st * 100) / 100 : r2(x); };
/* Walk both states side by side. A path is a LOAD if it matches this list - the same list
   the docs give. Everything else must not move by a single byte. */
const LOAD = [
  /^sessions\.\d+\.entries\.\d+\.sets\.\d+\.weight$/, /^sessions\.\d+\.entries\.\d+\.sets\.\d+\.sides\.[LR]\.weight$/,
  /^sessions\.\d+\.entries\.\d+\.(planWeight|bwOn)$/, /^sessions\.\d+\.entries\.\d+\.preConvert\.sets\.\d+\.(weight|sides\.[LR]\.weight)$/,
  /^program\.\w+\.\d+\.weight$/, /^program\.\w+\.\d+\.rebuild\.(weight|prevWeight)$/,
  /^maxes\.[^.]+\.w$/, /^bodyLog\.[^.]+\.w$/, /^logFixUndo\.sets\.\d+\.was$/,
  /^lastReview\.(cur|prev)\.exTop\.[^.]+$/, /^lastReview\.(cur|prev)\.heaviest\.w$/, /^lastReview\.stalled\.\d+\.w$/,
  /^lastReview\.cov\.sess\.\d+\.entries\.\d+\.(planWeight|bwOn)$/,
  /^prefs\.(smithWeight|barWeight|dbStep|dbMax|stackStep|plateStep)$/, /^prefs\.plates\.\d+$/,
  /^gyms\.\d+\.(bar|smith|plateStep)$/, /^gyms\.\d+\.plates\.\d+$/
];
const isLoad = path=> LOAD.some(re=> re.test(path));
const loads = [], others = [], wrong = [], moved = [];
(function walk(a, c, path){
  if(a !== null && typeof a === 'object'){
    for(const k of Object.keys(a)) walk(a[k], c == null ? undefined : c[k], path ? path + '.' + k : k);
    return;
  }
  if(path === 'prefs.units' || path === 'savedAt' || /\.unit$/.test(path)) return;
  if(isLoad(path) && a !== null && a !== "" && isFinite(parseFloat(a))){
    loads.push(path);
    const want = conv(parseFloat(a), F);
    if(Math.abs(want - parseFloat(a) * F) > 0.0052) wrong.push(path + ": off by more than rounding");
    if(parseFloat(c) !== want || typeof c !== typeof a) wrong.push(path + ": " + a + " -> " + c + " (want " + want + ")");
  } else {
    others.push(path);
    if(JSON.stringify(a) !== JSON.stringify(c)) moved.push(path + ": " + JSON.stringify(a) + " -> " + JSON.stringify(c));
  }
})(before.S, mid.S, '');
ck("CONTROL: the walk found the loads", loads.length > 1000, loads.length + " loads, " + others.length + " other values");
ck("EVERY load is the old value x 0.45359237 (within 0.005), same type", wrong.length === 0, wrong.slice(0, 3).join(" | "));
ck("NOTHING that is not a load moved (rep counts, lmCal weights, flags, notes)", moved.length === 0, moved.slice(0, 3).join(" | "));
ck("rebuild.top, a rep count, is in the untouched set",
   others.some(x=> /rebuild\.top$/.test(x)) && !loads.some(x=> /rebuild\.top$/.test(x)));
ck("every session records the unit it was logged in",
   mid.S.sessions.every(x=> x.unit === "lb"), mid.S.sessions.filter(x=> x.unit !== "lb").length + " without");

/* METRICS KEEP THEIR MEANING: linear in load, so they scale by the factor (within the
   rounding of each set to 0.01 kg). */
const near = (x, y, tol)=> Math.abs(x - y) <= tol;
const volOk = before.m.vol.every((v, i)=> near(mid.m.vol[i], v * F, Math.max(1, v * 0.0005)));
ck("session volume scales by the factor", volOk && before.m.vol.length === 10,
   before.m.vol.slice(0, 3).map((v, i)=> Math.round(v) + "->" + Math.round(mid.m.vol[i])).join(", "));
const e1Ok = before.m.e1.length > 20 && before.m.e1.every((v, i)=> v == null ? mid.m.e1[i] == null : near(mid.m.e1[i], v * F, 0.05));
ck("e1RM scales by the factor", e1Ok, before.m.e1.length + " sets");

/* -- the page says so -- */
const page = await p.evaluate(()=>{ TAB = "sync"; SET_PAGE = "gym"; try{ render(); }catch(e){ SET_PAGE = null; render(); }
  const t = document.getElementById('app').textContent; return {undo: !!document.querySelector('[data-unitundo]'), t}; });
ck("Settings offers 'Undo the switch'", page.undo, page.t.slice(0, 0));

/* -- a session logged after the switch, then UNDO -- */
const und = await p.evaluate(async ()=>{
  const x = JSON.parse(JSON.stringify(S.sessions[S.sessions.length - 1]));
  x.id = "after-switch"; x.date = "2026-11-18";
  x.entries.forEach(e=> (e.sets || []).forEach(st=>{ if(st.weight !== "" && st.weight != null) st.weight = "40"; }));
  x.unit = "kg"; S.sessions.push(x); save();
  const ok = await undoUnitSwitch();
  const add = S.sessions.find(s=> s.id === "after-switch");
  return {ok, units: trainPrefs().units, S: JSON.parse(JSON.stringify(S)), add,
    backup: !!unitBackupInfo()};
});
ck("undo works", und.ok === true);
ck("and the unit is pounds again", und.units === "lb", und.units);
const keep = Object.assign({}, und.S); keep.sessions = und.S.sessions.filter(x=> x.id !== "after-switch");
const strip = o=>{ const c = JSON.parse(JSON.stringify(o)); delete c.savedAt; c.sessions.forEach(x=> delete x.unit); return JSON.stringify(c); };
ck("everything from before the switch is back exactly", strip(keep) === strip(before.S));
ck("the session logged after the switch is kept, converted back (40 kg -> 88.18 lb)",
   !!und.add && und.add.unit === "lb" && und.add.entries.some(e=> (e.sets || []).some(st=> st.weight === "88.18")),
   und.add ? und.add.unit : "missing");
ck("and the backup is used up", und.backup === false);

/* -- round trip: kg and back -- */
const rt = await p.evaluate(async ()=>{
  const snap = JSON.stringify(S.sessions);
  await switchUnitsConverting("kg"); await switchUnitsConverting("lb");
  const a = JSON.parse(snap), c = S.sessions;
  let diff = 0, n = 0;
  a.forEach((x, i)=> (x.entries || []).forEach((e, j)=> (e.sets || []).forEach((st, k)=>{
    if(st.weight === "" || st.weight == null) return; n++;
    if(parseFloat(c[i].entries[j].sets[k].weight) !== parseFloat(st.weight)) diff++;
  })));
  return {diff, n};
});
ck("lb -> kg -> lb puts every logged set back to its original number (all on a 0.05 grid)", rt.diff === 0 && rt.n > 1000, rt.diff + " of " + rt.n + " differ");

ck("no page errors", errs.length === 0, errs.join(" | "));
await b.close();
console.log(bad ? "\nFAILED: " + bad : "\nAll good");
process.exit(bad ? 1 : 0);
