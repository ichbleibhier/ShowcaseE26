import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { appFile, chromium, APP_URL } from './_e26.mjs';
/* LANE WB, OWNER SCREENSHOTS 1 AND 2 (docs/bugs/2026-12-08): on the workout page "bw+"
   was drawn on top of the number in the weight box, the cards scrolling under the pinned
   session bar showed through above it, and at 320 pt the tools truncated to "Gym m...".
   Measured, not looked at, at 320, 393 and 430 pt, in the session view and in gym mode. */
const types = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css',
  '.webp':'image/webp', '.webm':'video/webm', '.mp4':'video/mp4', '.png':'image/png', '.ttf':'font/ttf', '.woff2':'font/woff2'};
const root = process.env.E26_APP_ROOT ? null : null;
const srv = createServer(async (req, res)=>{
  const path = new URL(req.url, 'http://localhost').pathname;
  const file = path === '/' ? '/index.html' : path;
  try{
    const bytes = file === '/index.html' ? await readFile(new URL(APP_URL)) : await readFile(appFile('.' + file));
    res.writeHead(200, {'Content-Type':types[extname(file)] || 'application/octet-stream'});
    res.end(bytes);
  }catch{ res.writeHead(404).end(); }
});
await new Promise(resolve=> srv.listen(0, '127.0.0.1', resolve));
const url = 'http://127.0.0.1:' + srv.address().port + '/';
const b = await chromium.launch();
let bad = 0;
const ck=(what,ok,got)=>{ console.log((ok?"  ok   ":"  BROKEN ")+what+(got===undefined?"":"  ["+got+"]")); if(!ok) bad++; };
const errs = [];
async function open(width, mode){
  const p = await b.newPage({viewport:{width, height:852}, reducedMotion:'reduce'});
  p.on('pageerror', e=> errs.push(e.message)); p.on('dialog', d=> d.accept());
  await p.route(/^https?:/, r=> r.request().url().startsWith(url) ? r.continue() : r.abort());
  await p.addInitScript(()=>{ window.E26_NO_LIVE3D = true; localStorage.clear();
    localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Test',createdAt:1,cloud:false,ns:''}));
    localStorage.setItem('e26.ns0', 'E26-X'); });
  await p.goto(url, {waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=> typeof S!=='undefined' && !!S, null, {timeout:20000});
  await p.evaluate(mode=>{
    document.getElementById('splash')?.remove();
    OB = null; AI_IMP = null; document.getElementById("aiFull")?.remove();
    S.introSeen = INTRO_GEN; S.seenNews = NEWS_FOR; S.tourDone = true; S.geo = 'off';
    S.priorAsked = true; S.priorTrainingWeeks = 104; S.sleepAsked = todayStr();
    S.setup = {name:'Test',goal:'muscle',level:'intermediate',gear:'full',at:Date.now()};
    S.prefs = {...S.prefs, sleepPrompt:false};
    const d0 = new Date(Date.now()-5*864e5).toISOString().slice(0,10);
    S.bodyLog = {[d0]:{w:139.8}, [todayStr()]:{w:138.4}};
    S.splitId = DEFAULT_SPLIT; applySplit();
    const wid = ROTATION[0];
    const prog = [{name:"Smith Machine Shoulder Press",sets:3,reps:"6-10",weight:90},
      {name:"Weighted Chest Dips",sets:3,reps:"4-8",weight:161.3},
      {name:"Cable Lateral Raise",sets:3,reps:"12-20",weight:15}];
    S.program[wid] = prog;
    S.sessions = [{id:"s1",workoutId:wid,date:d0,startedAt:Date.now()-5*864e5,finishedAt:Date.now()-5*864e5+3600e3,
      entries:prog.map(e=>({name:e.name,bwOn:/Dips/.test(e.name)?139.8:undefined,reps:e.reps,
        sets:[1,2,3].map(()=>({weight:String(e.weight),reps:"8",rpe:"9",done:true}))}))}];
    S.viewMode = mode === "focus" ? "focus" : "regular";
    startWorkout(wid);
    if(mode === "focus") S.active.focusIdx = 1;
    document.getElementById('preflight')?.remove(); PF = null;
    document.body.classList.remove('pfl-open','onboarding','ai-open'); hideModal();
    TAB = "workout"; render(); document.getElementById("aiFull")?.remove(); window.scrollTo(0, 0);
  }, mode);
  await p.evaluate(()=> document.fonts.ready);
  return p;
}
for(const width of [320, 393, 430]){
  /* Gym mode is the only workout view since lane RW (a stored "regular" reads as gym
     mode), so every check runs there. */
  for(const mode of ["focus"]){
    console.log(`${width} pt, gym mode`);
    const p = await open(width, mode);
    const r = await p.evaluate(()=>{
      /* every lift's rows, not only the live one's (the others are folded previews) */
      document.querySelectorAll('details[data-workout-preview], details[data-workout-rounds]').forEach(d=> d.open = true);
      const out = {boxes: []};
      const cv = document.createElement('canvas').getContext('2d');
      document.querySelectorAll('.wx-wrap').forEach(w=>{
        const i = w.querySelector('input'), pre = w.querySelector('.wx-pre');
        const cs = getComputedStyle(i), ri = i.getBoundingClientRect(), rp = pre.getBoundingClientRect();
        cv.font = cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
        const text = i.value || i.placeholder;
        const tw = cv.measureText(text).width;
        const padL = parseFloat(cs.paddingLeft), padT = parseFloat(cs.paddingTop);
        out.boxes.push({text, beside: rp.right <= ri.left + padL + 0.5, above: rp.bottom <= ri.top + padT + 0.5,
          fits: padL + tw <= i.clientWidth - parseFloat(cs.paddingRight) + 1, w: Math.round(i.clientWidth), tw: Math.round(tw)});
      });
      out.tools = [...document.querySelectorAll('.ws-tool-l')].filter(x=> x.offsetParent)
        .map(x=> ({t: x.textContent, cut: x.scrollWidth > x.clientWidth + 1}));
      const bar = document.getElementById('sessBar');
      if(bar){
        const parts = ['.sb-chips', '.sb-p', '.sb-t', '.sb-fin'].map(s=> bar.querySelector(s)).filter(Boolean)
          .map(e=> e.getBoundingClientRect());
        let hit = false;
        for(let a = 0; a < parts.length; a++) for(let c = a + 1; c < parts.length; c++){
          const A = parts[a], B = parts[c];
          if(A.width && B.width && A.left < B.right - 1 && B.left < A.right - 1 && A.top < B.bottom - 1 && B.top < A.bottom - 1) hit = true;
        }
        out.barParts = hit;
        const rb = bar.getBoundingClientRect();
        const next = bar.nextElementSibling;
        out.barNext = next ? next.getBoundingClientRect().top >= rb.bottom - 1 : true;
      }
      return out;
    });
    ck("every bw+ box has its label clear of the figure", r.boxes.length > 0 && r.boxes.every(x=> x.beside || x.above), JSON.stringify(r.boxes));
    ck("and the figure fits in the box", r.boxes.every(x=> x.fits), JSON.stringify(r.boxes.map(x=> x.text + ":" + x.tw + "/" + x.w)));
    {
      ck("the session tools are not cut off", r.tools.length > 0 && r.tools.every(x=> !x.cut), JSON.stringify(r.tools));
      ck("the session bar's pieces do not sit on each other", r.barParts === false, String(r.barParts));
      ck("nor on what follows it", r.barNext === true, String(r.barNext));
      /* Scrolled, the strip above the pinned bar is the page, not a card underneath it. */
      const s = await p.evaluate(async ()=>{
        window.scrollTo(0, 900); await new Promise(r=> setTimeout(r, 150));
        const bar = document.getElementById('sessBar');
        const top = bar.getBoundingClientRect().top;
        const ys = [1, Math.max(1, top - 2)];
        return ys.map(y=>{ const e = document.elementFromPoint(innerWidth / 2, y); return !!(e && (e === bar || bar.contains(e))); });
      });
      ck("scrolled, nothing shows through above the pinned bar", s.every(Boolean), JSON.stringify(s));
    }
    await p.close();
  }
}
console.log(errs.length ? ("PAGE ERRORS: "+errs.join(" | ")) : "no page errors");
if(errs.length) bad++;
console.log(bad ? ("BROKEN: "+bad) : "all good");
await b.close(); srv.close();
process.exit(bad ? 1 : 0);
