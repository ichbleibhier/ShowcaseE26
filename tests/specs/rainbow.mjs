import { chromium, APP_URL } from './_e26.mjs';
/* THE RAINBOW RIM (owner decision 26): in the editorial look the prism rim is back on the
   cream main button, the selected segment and the selected tab, and nowhere else (a ghost
   button, an unselected segment and an unselected tab stay flat). */
const b = await chromium.launch();
let bad = 0;
const ck = (what, ok, got)=>{ console.log((ok ? "  ok   " : "  BROKEN ") + what + (got === undefined ? "" : "  [" + got + "]")); if(!ok) bad++; };
const p = await b.newPage({viewport:{width:393, height:852}});
p.on('dialog', d=> d.accept());
await p.goto(APP_URL);
await p.evaluate(()=> localStorage.clear());
await p.reload();
await p.waitForFunction(()=> typeof S !== 'undefined' && !!S && typeof render === 'function', null, {timeout:20000});
await p.evaluate(()=>{
  document.getElementById('splash')?.remove();
  try{ OB = null; }catch(e){} try{ PF = null; }catch(e){}
  ['preflight','aiFull'].forEach(id=>{ const el = document.getElementById(id); if(el) el.hidden = true; });
  document.body.classList.remove('ai-open','onboarding','pfl-open');
  S.tourDone = true; S.active = null; TAB = 'history'; render();
});
await p.waitForSelector('#app .ed3');
const STOPS = ["rgb(255, 79, 79)", "rgb(95, 224, 255)", "rgb(200, 107, 255)"];
const has = img => STOPS.every(c => img.includes(c));
const r = await p.evaluate(()=>{
  const root = document.querySelector('#app .ed3');
  root.insertAdjacentHTML('beforeend', '<button class="btn" id="rbMain">Go</button><button class="btn ghost" id="rbGhost">No</button>' +
    '<div class="seg" id="rbSeg"><button class="on">A</button><button id="rbOff">B</button></div>');
  const img = (el, pseudo)=> getComputedStyle(el, pseudo).backgroundImage;
  const nav = document.querySelector('nav.ed3');
  return { main: img(document.getElementById('rbMain')), ghost: img(document.getElementById('rbGhost')),
    segOn: img(document.querySelector('#rbSeg button.on')), segOff: img(document.getElementById('rbOff')),
    tabOn: img(nav.querySelector('button.on .nav-lbl')), tabOff: img(nav.querySelector('button:not(.on) .nav-lbl')),
    mainBorder: getComputedStyle(document.getElementById('rbMain')).borderTopWidth };
});
ck("the cream main button has the prism rim", has(r.main), r.main.slice(0, 60));
ck("the main button's border is the 2px rim width", r.mainBorder === "2px", r.mainBorder);
ck("the ghost button stays flat", !has(r.ghost), r.ghost);
ck("the selected segment has the prism rim", has(r.segOn), r.segOn.slice(0, 60));
ck("an unselected segment stays flat", !has(r.segOff), r.segOff);
ck("the selected tab has the prism rim", has(r.tabOn), r.tabOn.slice(0, 60));
ck("an unselected tab stays flat", !has(r.tabOff), r.tabOff);
await b.close();
if(bad){ console.log("\n" + bad + " BROKEN"); process.exit(1); }
console.log("\nrainbow rim ok");
