/* Builds design/directions/data.js: the numbers every direction prototype shows, computed by
   the app's OWN functions on the test fixture (tests/fixtures/state-2026-11-17.json), so the
   three directions are compared on identical, true data. Run: node design/directions/extract.mjs */
import { chromium } from '../../tests/specs/_e26.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..');
const FX = JSON.parse(readFileSync(path.join(repo, 'tests/fixtures/state-2026-11-17.json'), 'utf8'));
const BASE = 'file://' + path.join(repo, 'index.html');
const b = await chromium.launch(); const p = await b.newPage({viewport:{width:393, height:852}, timezoneId:'America/Chicago'});
/* The fixture was logged in US evenings; render its dates in a US zone so labels match each session's stored local date. */
await p.route(/^https?:/, r=> r.abort());
await p.goto(BASE);
await p.evaluate(()=>{ localStorage.clear();
  localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Alex',createdAt:1,cloud:true,ns:''}));
  localStorage.setItem('e26.ns0','E26-X'); });
await p.goto(BASE); await p.waitForFunction(()=> typeof S !== 'undefined' && !!S);
const data = await p.evaluate(fx=>{
  Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
  S.tourDone = true; S.active = null; S.introSeen = typeof INTRO_GEN === 'number' ? INTRO_GEN : 1;
  migrate(); applySplit();
  document.getElementById('splash')?.remove();
  const units = trainPrefs().units;
  const wid = todaysWorkoutId(); const meta = dayMeta(wid);
  const fmtDate = ms=> new Date(ms).toLocaleDateString('en-GB', {weekday:'short', day:'numeric', month:'short'});
  const lifts = (S.program[wid] || []).map(ex=>{
    const last = (lastSetsFor(wid, ex.name) || []).filter(s=> s && s.done);
    const top = last.reduce((m,s)=> (+s.weight > +m.weight || (+s.weight === +m.weight && +s.reps > +m.reps)) ? s : m, last[0] || {weight:0,reps:0});
    return {name: ex.name, sets: ex.sets, reps: ex.reps, rpe: ex.rpe || '', weight: ex.weight, note: ex.note || '',
      rest: ex.rest || null, last: last.map(s=> ({w:+s.weight, r:+s.reps, rpe:+s.rpe || null})),
      lastTop: last.length ? {w:+top.weight, r:+top.reps} : null};
  });
  // Today's own sentences, read off the rendered screen so the wording is the app's
  TAB = 'today'; render();
  const todayText = (document.querySelector('[data-dg-screen="today"]') || document.getElementById('app')).innerText;
  const est = Math.round(dayMinutes(S.program[wid] || []));
  const cycle = CYCLE_LAYOUT.map((id, i)=> ({id, name: id === 'rest' ? 'Rest' : (dayMeta(id) || {}).name, now: i === (S.pointer || 0)}));
  const sess = S.sessions.slice().sort((a,b)=> a.startedAt - b.startedAt);
  const recent = sess.slice(-10).reverse().map(s=> ({date: s.date, label: fmtDate(s.startedAt), day: (dayMeta(s.workoutId) || {}).name || s.workoutId,
    vol: Math.round(sessVolume(s)), sets: (s.entries || []).reduce((t,e)=> t + entrySets(e).filter(x=> x.done).length, 0),
    min: s.finishedAt ? Math.round((s.finishedAt - s.startedAt) / 60000) : null, lifts: (s.entries || []).length}));
  // weeks: sessions per ISO-ish week for the last 18 weeks
  const now = Date.now(), wk = 7*86400000;
  const weeks = Array.from({length:18}, (_, i)=>{ const end = now - (17 - i) * wk;
    return sess.filter(s=> s.startedAt > end - wk && s.startedAt <= end).length; });
  const rb = buildRecordBook();
  const flat = rb.flatMap(r=> r.records.map(x=> ({name: r.name, w: x.w, reps: x.reps, band: x.band.t, at: x.at, date: fmtDate(x.at), beat: x.beat || null})))
    .sort((a,b)=> b.at - a.at);
  /* The lift that improved most in its main rep range, over at least eight readings: a
     record book should lead with progress, not with whichever lift was simply done most. */
  /* ...and never a lift whose line jumps more than 35% between two readings: that is a
     change in how the load was written down (bar or no bar, per hand or both), not progress. */
  const gain = r=>{ const h = r.hist[r.mainBand.k] || [];
    if(h.length < 8) return -1;
    for(let i = 1; i < h.length; i++) if(h[i].score > h[i-1].score * 1.35) return -1;
    return (h[h.length-1].score - h[0].score) / h[0].score; };
  const feature = rb.slice().sort((a,b)=> gain(b) - gain(a))[0];
  const fh = (feature.hist[feature.mainBand.k] || []).map(h=> ({at: h.at, score: h.score, label: fmtDate(h.at)}));
  const fbest = feature.bands[feature.mainBand.k].best;
  const lifetime = sess.reduce((t,s)=> t + sessVolume(s), 0);
  // Body: the verdict as the app words it
  const st = (()=>{ try{ return bodyStatusNow(bodyAnalysis()); }catch(e){ return null; } })();
  const groups = setGroups().map(g=> ({k:g.k, title:g.title, sub:g.sub, val: String(g.val)}));
  return {
    units, sessions: sess.length, firstDate: fmtDate(sess[0].startedAt), lifetimeVol: Math.round(lifetime),
    today: {id: wid, name: meta.name, short: meta.short, index: (S.pointer || 0) + 1, of: CYCLE_LAYOUT.length,
      est,  lifts, cycle},
    weeks, recent,
    records: {lifts: rb.length, total: rb.reduce((t,r)=> t + r.records.length, 0),
      last30: flat.filter(x=> x.at > now - 30*86400000).length, recent: flat.slice(0, 8),
      feature: {name: feature.name, band: feature.mainBand.t, sessions: feature.sessions, sets: feature.sets, vol: Math.round(feature.vol),
        best: {w: fbest.w, r: fbest.reps, date: fmtDate(fbest.at)}, hist: fh, records: feature.records.length},
      top: rb.slice().sort((a,b)=> b.lastRecAt - a.lastRecAt).slice(0, 6).map(r=> ({name: r.name, sessions: r.sessions,
        best: (r.bands[r.mainBand.k] || {}).best ? {w: r.bands[r.mainBand.k].best.w, r: r.bands[r.mainBand.k].best.reps} : null,
        band: r.mainBand.t, spark: r.spark, records: r.records.length}))},
    body: {verdict: st ? st.title : '', level: st ? st.level : '', line: st ? st.line : '', advice: st ? st.advice : '', week: (()=>{ try{ return planWeekNow(); }catch(e){ return null; } })()},
    settings: groups
  };
}, FX);
await b.close();
writeFileSync(path.join(here, 'data.js'), '/* Generated by extract.mjs from the test fixture. Do not edit by hand. */\nwindow.E26_PROTO = ' + JSON.stringify(data, null, 1) + ';\n');
console.log('lifts', data.today.lifts.length, 'records', data.records.total, 'recent', data.recent.length, 'verdict', data.body.verdict);
