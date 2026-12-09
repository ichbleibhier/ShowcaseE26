import { chromium, APP_URL, appFile, oldBuild } from './_e26.mjs';
import { readFileSync } from 'node:fs';
/* THE THIRD CONVERSION, HELD AGAINST THE REAL SCREEN IT REPLACED.

   "In the gym" leads with the unit now, because it is the one answer that changes every
   number in the app, and the line under it says what switching would do to a weight
   already in the log.

   Same method as the first two: the old screen is loaded from the commit before the
   conversion rather than described, because a description is written by the same person
   who wrote the change. Everything on this screen lives in trainPrefs(), but the snapshot
   still covers S as well, so the comparison does not have to be re-reasoned per screen. */
const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
const OLD = oldBuild("051df09");
const b = await chromium.launch();
let bad = 0;
const ck=(what,ok,got)=>{ console.log((ok?"  ok   ":"  BROKEN ")+what+(got===undefined?"":"  ["+got+"]")); if(!ok) bad++; };

async function openApp(url){
  const p = await b.newPage({viewport:{width:390,height:1400}});
  p.on('dialog',d=>d.accept());
  await p.addInitScript(()=>{ localStorage.clear();
    localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Fer',createdAt:1,cloud:false,ns:''}));
    localStorage.setItem('e26.ns0','E26-X'); });
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=> typeof S!=='undefined' && !!S, null, {timeout:20000});
  await p.evaluate(fx=>{
    window.boot = ()=>{
      const sp=document.getElementById('splash'); if(sp) sp.remove();
      try{OB=null}catch(e){} try{PF=null}catch(e){} try{hideModal()}catch(e){}
      ['preflight','aiFull'].forEach(id=>{const el=document.getElementById(id); if(el) el.remove();});
      document.body.classList.remove('ai-open','onboarding','pfl-open');
      Object.keys(S).forEach(k=>{ delete S[k]; });
      Object.keys(fx).forEach(k=>{ S[k] = JSON.parse(JSON.stringify(fx[k])); });
      S.tourDone = true;
      if(typeof INTRO_GEN === "number") S.introSeen = INTRO_GEN;
      migrate(); try{ applySplit(); }catch(e){}
      TAB='sync'; SET_PAGE='gym'; render();
      document.querySelectorAll('#toasts .tst').forEach(el=> el.remove());
    };
    window.pairs = ()=>{
      const out = [];
      document.querySelectorAll('#app *').forEach(el=>{
        for(const a of el.attributes)
          if(/^data-(prefunits|trackw|tapeunit|prefbar|prefbarw)$/.test(a.name))
            out.push(a.name + "=" + a.value);
      });
      return out.sort();
    };
    /* BOTH HOMES. viewMode and askWhy are stored on S, not in prefs; a comparison that
       only read trainPrefs() would call this conversion identical while silently losing
       either of them. */
    window.stateNow = ()=> JSON.stringify({
      prefs: JSON.parse(JSON.stringify(trainPrefs(), Object.keys(trainPrefs()).sort())),
      viewMode: S.viewMode, askWhy: S.askWhy
    });
  }, FX);
  await p.evaluate(()=> window.boot());
  return p;
}

const oldP = await openApp(OLD);
const newP = await openApp(APP_URL);

console.log("\n1. EVERY SETTING SURVIVED");
const oldPairs = await oldP.evaluate(()=> window.pairs());
const newPairs = await newP.evaluate(()=> window.pairs());
const attrOf = x=> x.split("=")[0];
const oldAttrs = [...new Set(oldPairs.map(attrOf))].sort();
const newAttrs = [...new Set(newPairs.map(attrOf))].sort();
ck("CONTROL: the old screen rendered its controls", oldPairs.length >= 11, oldPairs.length + " pairs");
ck("every setting is still here", oldAttrs.filter(a=> newAttrs.indexOf(a) < 0).length === 0,
   oldAttrs.filter(a=> newAttrs.indexOf(a) < 0).join(", "));
ck("and none was invented", newAttrs.filter(a=> oldAttrs.indexOf(a) < 0).length === 0,
   newAttrs.filter(a=> oldAttrs.indexOf(a) < 0).join(", "));
/* Sound, Buzz and Ask-me-why became switches, so one render offers one write where the old
   screen offered two. Reachability is the question, not simultaneity. */
const reach = await newP.evaluate(async (wanted)=>{
  const seen = new Set();
  const sweep = ()=> document.querySelectorAll('#app *').forEach(el=>{
    for(const a of el.attributes)
      if(/^data-(prefunits|trackw|tapeunit|prefbar|prefbarw)$/.test(a.name))
        seen.add(a.name + "=" + a.value);
  });
  sweep();
  for(const attr of [...new Set(wanted.map(x=> x.split("=")[0]))]){
    const el = document.querySelector(`#app [${attr}]`);
    if(el){ el.click(); await new Promise(r=> setTimeout(r, 30)); sweep(); }
  }
  return [...seen].sort();
}, oldPairs);
ck("CONTROL: the sweep saw more than one render's worth", reach.length > newPairs.length,
   reach.length + " vs " + newPairs.length);
ck("every value the old screen could write is still reachable",
   oldPairs.filter(x=> reach.indexOf(x) < 0).length === 0,
   oldPairs.filter(x=> reach.indexOf(x) < 0).join(", "));

await oldP.evaluate(()=> window.boot());
await newP.evaluate(()=> window.boot());

console.log("\n2. THE SAME TAPS LEAVE THE SAME BYTES");
/* Units go LAST, because switching them rewrites the bar chips the earlier taps use —
   45 lb is not an option on a kilo screen — and a plan that reorders itself is a plan
   that tests a different thing on each side. */
const PLAN = [
  ["data-prefbar","plates"], ["data-prefbar","total"],
  ["data-prefbarw","35"], ["data-prefbarw","45"], ["data-prefbarw",""],
  ["data-trackw","off"], ["data-trackw","on"],
  ["data-tapeunit","in"], ["data-tapeunit","cm"]
];
/* THE UNITS SWITCH IS NOT IN THIS BYTE-FOR-BYTE COMPARISON ANY MORE, ON PURPOSE. The old
   build relabelled the log; the owner chose (review R05, option B) that switching CONVERTS
   it, so the two builds are meant to store different bytes. What the switch must do is
   asserted in section 3 below and, field by field, in unitconvert.mjs. */
const tap = (page, attr, val)=> page.evaluate(async ([a,v])=>{
  const el = document.querySelector(`#app [${a}="${v}"]`);
  if(!el) return {found:false};
  el.click();
  await new Promise(r=> setTimeout(r, 30));
  const yes = document.getElementById("askYes");
  if(yes){ yes.click(); await new Promise(r=> setTimeout(r, 30)); }
  return {found:true, state: window.stateNow()};
}, [attr, val]);
/* OWNER-DECISIONS #20: viewMode is no longer a setting (a stored "regular" reads as gym
   mode), so the two builds are compared on everything else, and the new build's viewMode
   is checked on its own. Was: the whole snapshot, viewMode included. */
const noVM = x=>{ const o = JSON.parse(x); delete o.viewMode; return JSON.stringify(o); };
const start = noVM(await oldP.evaluate(()=> window.stateNow()));
let mismatches = [], notFound = [], moved = 0;
for(const [attr, val] of PLAN){
  const a = await tap(oldP, attr, val);
  const c = await tap(newP, attr, val);
  if(!a.found || !c.found){ notFound.push(attr+"="+val+(a.found?" (new)":" (old)")); continue; }
  if(noVM(a.state) !== noVM(c.state)) mismatches.push(attr+"="+val);
  if(noVM(a.state) !== start) moved++;
}
ck("CONTROL: every planned tap was found on both", notFound.length === 0, notFound.join(", "));
ck("and after each one the stored state is identical", mismatches.length === 0, mismatches.join(", "));
/* 5, not 6: the two unit taps that used to count here are asserted in section 3 instead;
   the original 6 of 11 included them, so the other taps were held to 4. */
ck("CONTROL: the settings really moved along the way", moved >= 5,
   moved + " of " + PLAN.length + " taps left the start state");
ck("and both end where they started",
   noVM(await oldP.evaluate(()=> window.stateNow())) === noVM(await newP.evaluate(()=> window.stateNow())));
ck("and the new build is in gym mode throughout (decision #20)",
   JSON.parse(await newP.evaluate(()=> window.stateNow())).viewMode === "focus");

console.log("\n3. THE HERO SAYS WHAT SWITCHING WOULD ACTUALLY DO");
const hero = await newP.evaluate(async ()=>{
  boot();
  const read = ()=> ({
    v: (document.querySelector('#app .sd-hero-v') || {textContent:""}).textContent.trim(),
    say: (document.querySelector('#app .sd-says') || {textContent:""}).textContent.trim()
  });
  const lb = read();
  document.querySelector('#app [data-prefunits="kg"]').click();
  await new Promise(r=> setTimeout(r, 40));
  /* With sessions logged, the switch is a question before it is a change. */
  const yes = document.getElementById("askYes");
  const asked = !!yes;
  const stillLb = trainPrefs().units === "lb";
  const askText = (document.getElementById("modal") || {textContent:""}).textContent;
  if(yes){ yes.click(); }
  /* the conversion compresses a backup first, so it lands a moment later */
  for(let i = 0; i < 100 && trainPrefs().units !== "kg"; i++) await new Promise(r=> setTimeout(r, 30));
  await new Promise(r=> setTimeout(r, 40));
  const kg = read();
  let top = 0; (S.sessions || []).forEach(x=> (x.entries || []).forEach(e=> (e.sets || []).forEach(st=>{
    const w = parseFloat(st && st.weight); if(isFinite(w) && w > top) top = w; })));
  return {lb, kg, asked, stillLb, askText, top};
});
ck("with a log, switching units asks first", hero.asked === true, String(hero.asked));
ck("and nothing changes until it is answered", hero.stillLb === true, String(hero.stillLb));
ck("the question says the numbers are CONVERTED, with the real arithmetic (R05 B)",
   /Convert everything/.test(hero.askText) && /100 lb/.test(hero.askText) && /45\.36 kg/.test(hero.askText)
     && !/relabel/i.test(hero.askText) && /backup/i.test(hero.askText),
   hero.askText.replace(/\s+/g, " ").slice(0, 120));
ck("the hero names the unit in force", hero.lb.v === "LB", hero.lb.v);
ck("CONTROL: and changes when the unit does", hero.kg.v === "KG", hero.kg.v);
/* The line under it has to be about THIS log, or it is a worked example pretending to be
   personal. The fixture's heaviest logged set is 195 lb -- read out of the sessions, not
   assumed: the mockup carried an invented 225 and this is what the data actually holds. */
ck("it quotes a load actually in the log", /195/.test(hero.lb.say), hero.lb.say.slice(0, 90));
ck("and converts it rather than restating it", /88\.5/.test(hero.lb.say), hero.lb.say.slice(0, 90));
/* AND THE SWITCH DOES WHAT THE SENTENCE SAID: the stored 195 lb is now 88.45 kg, the
   exact figure quoted before the switch, and never "195 kg". */
ck("the stored number is converted: 195 lb is stored as 88.45 kg",
   hero.top === 88.45, String(hero.top));
ck("and the page then shows the figure it quoted, never 195 kg",
   /88\.5 kg/.test(hero.kg.say) && !/195 kg/.test(hero.kg.say), hero.kg.say.slice(0, 60));
ck("CONTROL: the sentence turns around with the unit",
   /225/.test(hero.kg.say) === false || hero.kg.say !== hero.lb.say,
   hero.kg.say.slice(0, 90));

console.log("\n4. UNCROWDED, AS THE RULE ASKS");
const shape = await newP.evaluate(()=>{
  boot();
  const app = document.getElementById('app');
  return {heroes: app.querySelectorAll('.sd-hero').length,
          more: app.querySelectorAll('.sd-more').length,
          oldLists: app.querySelectorAll('.ch-list').length,
          small: [...app.querySelectorAll('.sd-seg button,.sd-tog,.sd-more > summary')]
            .filter(el=> el.getBoundingClientRect().height < 44).length};
});
ck("exactly one hero", shape.heroes === 1, shape.heroes);
ck("the rare setting is behind More", shape.more === 1, shape.more);
ck("CONTROL: none of the old stacked option lists is left", shape.oldLists === 0, shape.oldLists);
ck("every control clears 44px", shape.small === 0, shape.small + " under");

await b.close();
console.log(bad ? "\nFAILED: " + bad : "\nAll good");
process.exit(bad ? 1 : 0);
