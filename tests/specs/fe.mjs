/* FE, THE COMPANION, ON THE REAL APP.

   Fe is a presence, not a feature. He has no dialogue, no authority over a training
   decision, and every screen works identically with him switched off. What he does have
   is a body that moves around a live page, and that is the part a spec has to hold,
   because every way it goes wrong is invisible in the source and obvious on a phone:

     THE PLATE. The art is rendered on transparency and the player paints on an alpha
     canvas. Ship one opaque frame and Fe wears a dark square on every screen. It happened
     here: the numeric portraits in the repository were the opaque cut and the clips were
     the transparent one, and the figure came back with a box around him. Checked as
     pixels, not as a file name.

     THE TAP HE EATS. He is positioned over the page, so a 64px square in the wrong state
     swallows a press meant for the card underneath. The dock's pointer events are off and
     the button inside it is only live when he is standing in the clear.

     THE PEEK, which is the whole point of him moving at all. He slides to the edge of a
     card or the tab bar and the covered part of him is cut out of the visible canvas, so
     he is behind the surface rather than pasted over it.

   This spec is served over HTTP rather than file://, which is not a detail: on a file://
   origin a canvas that has drawn a file:// image is tainted, getImageData throws, and the
   player never finishes mounting. Fe is invisible from a file:// open of index.html, and
   a spec that used one would be testing nothing.

   Every check carries a control that must fire. */
import { chromium, REPO, appFile } from './_e26.mjs';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
const MIME = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
  '.json':'application/json', '.webp':'image/webp', '.png':'image/png', '.mp4':'video/mp4',
  '.ttf':'font/ttf', '.svg':'image/svg+xml', '.mp3':'audio/mpeg',
  '.webmanifest':'application/manifest+json' };
const srv = createServer(async (q, r)=>{
  const u = decodeURIComponent(q.url.split('?')[0]);
  const f = join(REPO, normalize(u === '/' ? '/index.html' : u));
  try{ const bytes = await readFile(f);
    r.writeHead(200, {'content-type': MIME[extname(f)] || 'application/octet-stream'});
    r.end(bytes); }
  catch(e){ r.writeHead(404); r.end('no'); }
});
await new Promise(ok=> srv.listen(0, ok));
const BASE = 'http://127.0.0.1:' + srv.address().port + '/';

let bad = 0;
const ck = (what, ok, got)=>{ console.log((ok?"  ok   ":"  BROKEN ")+what+(got===undefined?"":"  ["+got+"]")); if(!ok) bad++; };

const b = await chromium.launch();
const p = await b.newPage({viewport:{width:393,height:852}, deviceScaleFactor:2,
  isMobile:true, hasTouch:true});
p.on('dialog', d=> d.accept());
const pageErr = [];
p.on('pageerror', e=> pageErr.push(e.message));
/* FE IS HELD BACK FROM USERS (index.html FE_SHIPPED), so this spec turns the player on
   for itself: everything below is about whether he works, and "he is not shipped" is a
   one-line answer that would hide every one of these checks. That he is absent for
   everybody else is checked at the end of this file, with the flag taken away. */
await p.addInitScript(()=>{ localStorage.clear(); window.E26_FE = true;
  localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Fer',createdAt:1,cloud:false,ns:''}));
  localStorage.setItem('e26.ns0','E26-X'); });
await p.goto(BASE, {waitUntil:'domcontentloaded'});
await p.waitForFunction(()=> typeof S!=='undefined' && !!S, null, {timeout:20000});

/* The fixture, and the asks that would otherwise open a sheet over the screen and hide
   him for the whole run (a sheet is one of the things that is supposed to hide him). */
await p.evaluate(fx=>{
  window.boot = (tab)=>{
    const sp=document.getElementById('splash'); if(sp) sp.remove();
    try{OB=null}catch(e){} try{PF=null}catch(e){} try{hideModal()}catch(e){}
    ['preflight','aiFull'].forEach(id=>{ const el=document.getElementById(id); if(el) el.remove(); });
    document.body.classList.remove('ai-open','onboarding','pfl-open');
    Object.keys(S).forEach(k=>{ delete S[k]; });
    Object.keys(fx).forEach(k=>{ S[k]=JSON.parse(JSON.stringify(fx[k])); });
    S.tourDone = true; S.active = null;
    S.priorAsked = true; S.priorTrainingWeeks = 208;
    S.introSeen = (typeof INTRO_GEN === 'number') ? INTRO_GEN : 1;
    migrate(); try{ applySplit(); }catch(e){}
    TAB = tab; render();
    document.querySelectorAll('#toasts .tst').forEach(el=> el.remove());
    window.scrollTo(0,0);
  };
}, FX);
const boot = async (tab)=>{
  await p.evaluate(t=> boot(t), tab);
  await p.waitForTimeout(300);
  await p.evaluate(()=>{ try{hideModal()}catch(e){} render(); });
  await p.waitForTimeout(2200);
};
await boot('today');
ck("no companion before a workout", await p.evaluate(()=>!FE && !document.querySelector('#feHello canvas')));
let dances=0;
p.on('request', req=>{ if(req.url().endsWith('/Dance.webp')) dances++; });
await p.evaluate(()=>startWorkout(currentSplit().days[0].id));
await p.waitForTimeout(350);
ck("no dance during workout setup", dances===0 && await p.evaluate(()=>!FE));
await p.evaluate(()=>pfFinish());
await p.waitForTimeout(4700);
ck("one entrance after setup",dances===1,dances);
await p.evaluate(()=>goTab('today'));
ck("leaving the workout removes Fe",await p.evaluate(()=>!FE && !document.querySelector('#feHello canvas')));
await p.evaluate(()=>goTab('workout'));
await p.waitForTimeout(1800);
ck("returning skips the entrance",dances===1 && await p.evaluate(()=>!!FE),dances);


/* 1 — HE ARRIVES, AND HE IS NOT A SQUARE.

   The corners of the cell are transparent and the middle of him is not. Both halves
   matter: corners alone pass on a canvas that painted nothing at all. */
const look = ()=> p.evaluate(()=>{
  const dock = document.getElementById('feDock');
  const cv = document.querySelector('#feHello canvas');
  if(!cv) return {cv:false};
  const d = cv.getContext('2d').getImageData(0,0,256,256).data;
  const at = (x,y)=> d[(y*256+x)*4+3];
  let lit = 0;
  for(let y=40;y<220;y+=4) for(let x=40;x<220;x+=4) if(at(x,y) > 24) lit++;
  return {cv:true, mounted: !!FE, on: dock.classList.contains('fe-on'),
    corner: Math.max(at(2,2), at(253,2), at(2,253), at(253,253)), lit,
    pe: getComputedStyle(dock).pointerEvents};
});
/* EVERY FINISH, FORCED AND LOOKED AT. A motion sheet is transparent whatever the still
   behind it is, so a reading taken while a clip happens to be playing passes on art that
   wears a plate the moment he stops moving. This is not hypothetical: it is how the
   opaque portraits got past a first version of this check. Each of the eleven glasses is
   held on screen in turn and read where it rests. */
let arrived = await look();
const plates = [];
for(const n of [2,3,4,5,6,7,8,9,10,11,12]){
  await p.evaluate(m=>{ try{ FE.override(m); }catch(e){} }, n);
  await p.waitForTimeout(650);
  const s = await look();
  plates.push({n, corner: s.corner, lit: s.lit});
}
await p.evaluate(()=>{ try{ FE.override(null); }catch(e){} });
await p.waitForTimeout(500);
const worst = plates.reduce((m,x)=> x.corner > m.corner ? x : m, plates[0]);
const faintest = plates.reduce((m,x)=> x.lit < m.lit ? x : m, plates[0]);
ck("Fe mounts and the dock is up", arrived.cv && arrived.mounted && arrived.on,
   JSON.stringify({cv:arrived.cv, mounted:arrived.mounted, on:arrived.on}));
ck("no corner of any of the eleven finishes is opaque, so there is no plate",
   worst.corner === 0, "worst is glass " + worst.n + " at alpha " + worst.corner);
/* CONTROL for the line above: an empty canvas has transparent corners too, so every one
   of the eleven has to be painted or the check means nothing. */
ck("the transparency check is being made on figures that are actually drawn",
   faintest.lit > 200, "faintest is glass " + faintest.n + " with " + faintest.lit + " lit samples");
ck("the dock itself never takes a pointer", arrived.pe === "none", arrived.pe);

/* 2 — HE DOES NOT EAT A TAP MEANT FOR THE PAGE.

   Asked of the document rather than of the CSS: whatever is under the middle of the main
   button is the button, with Fe up and standing wherever he has chosen to stand. */
const taps = await p.evaluate(()=>{
  const btn = [...document.querySelectorAll('#app button')].find(b=> /finish/i.test(b.textContent||''));
  if(!btn) return {btn:false};
  const r = btn.getBoundingClientRect();
  const hit = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2);
  /* the control: the dock made greedy on purpose must be able to win, or elementFromPoint
     is not measuring what this check claims it measures */
  const dock = document.getElementById('feDock');
  const keep = {pe: dock.style.pointerEvents, t: dock.style.transform, w: dock.style.width,
    h: dock.style.height, v: dock.style.visibility};
  dock.style.pointerEvents = 'auto'; dock.style.visibility = 'visible';
  dock.style.transform = 'translate3d(' + r.left + 'px,' + r.top + 'px,0)';
  dock.style.width = r.width + 'px'; dock.style.height = r.height + 'px';
  const greedy = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2);
  Object.assign(dock.style, {pointerEvents:keep.pe, transform:keep.t, width:keep.w,
    height:keep.h, visibility:keep.v});
  return {btn:true, hit: hit && (hit === btn || btn.contains(hit)),
    greedyWon: !!greedy && (greedy.id === 'feDock' || greedy.id === 'feHello' || greedy.closest?.('#feDock') !== null)};
});
ck("the main button is still what you press, with Fe on the page", taps.btn && taps.hit,
   JSON.stringify(taps));
ck("CONTROL: a greedy dock would have been caught", taps.greedyWon === true, JSON.stringify(taps.greedyWon));

/* 3 — THE PEEK, WHICH IS THE WHOLE POINT OF HIM MOVING AT ALL.

   He slides to the edge of a card or the tab bar, and the part of him the surface covers
   is CUT OUT of the visible canvas rather than painted over the top of it. Measured by
   mapping the covering rectangle into the cell's own 256 coordinates and reading the
   alpha there: below the edge there is nothing left of him, and above it he is whole.

   A count of lit pixels before and after would not do, because the peek pose is a
   different drawing from the parked one and has a different number of lit pixels for
   reasons that have nothing to do with being covered. */
const sample = ()=> p.evaluate(()=>{
  const dock = document.getElementById('feDock');
  const cv = document.querySelector('#feHello canvas');
  const r = dock.getBoundingClientRect();
  /* whatever visible surface his cell runs into: the tab bar, or a card on the page */
  const over = [...document.querySelectorAll('nav,#restUI,.since-note,.card,.ed-card,.panel,[data-fe-card],[data-fe-foreground]')]
    .map(el=> el.getBoundingClientRect())
    .filter(b=> b.width > 40 && b.height > 20 && b.right > r.left + 6 && b.left < r.right - 6
                && b.bottom > r.top + 6 && b.top < r.bottom - 6)
    .sort((a,b)=> a.top - b.top)[0];
  const out = {x: Math.round(r.left), y: Math.round(r.top), over: !!over};
  if(!over) return out;
  out.cut = Math.round((Math.max(over.top, r.top) - r.top) * 256 / r.height);
  const d = cv.getContext('2d').getImageData(0,0,256,256).data;
  let inside = 0, above = 0, insideN = 0, aboveN = 0;
  for(let y=0;y<256;y+=2) for(let x=40;x<216;x+=2){
    const a = d[(y*256+x)*4+3];
    if(y > out.cut + 10){ insideN++; if(a > 24) inside++; }
    else if(y < out.cut - 10){ aboveN++; if(a > 24) above++; }
  }
  return {...out, inside, insideN, above, aboveN};
});
// Use a quiet interval between sets to test the manual travel controls.
await p.evaluate(()=>FE.screen(false));
const parked = await sample();
const went = await p.evaluate(()=>{ try{ return FE.wander(true); }catch(e){ return 'ERR ' + e.message; } });
// A crossing may briefly hide both eyes. Check the settled peek, when the
// cell holds its position over the same edge on consecutive samples.
let peek = null, moved = 0, prior = null;
for(let i = 0; i < 26 && !peek; i++){
  await p.waitForTimeout(140);
  const s = await sample();
  if(Math.abs(s.y - parked.y) > 20 || Math.abs(s.x - parked.x) > 20) moved++;
  if(s.over && s.cut > 100 && s.cut < 232 && s.insideN > 600 &&
     prior?.x===s.x && prior?.y===s.y) peek = s;
  prior=s;
}
ck("he accepts a peek on a screen that has a surface to peek over", went === true, String(went));
ck("he leaves his parked spot to get there", moved > 0, "frames away from parked " + moved);
ck("he comes to rest straddling a visible surface", !!peek,
   peek ? JSON.stringify({x:peek.x, y:peek.y, edge:peek.cut}) : "never straddled one");
ck("the covered part of him is cut out of the canvas, not drawn over the surface",
   !!peek && peek.inside === 0, peek ? "lit under the edge " + peek.inside + " of " + peek.insideN : "n/a");
/* CONTROL: the cut is a cut, and not the figure having vanished. What is above the edge
   is still drawn, and what was cut was a real part of the cell rather than a couple of
   rows at the bottom that nothing was ever drawn in. */
ck("CONTROL: the part of him above the surface is still there", !!peek && peek.above > 60,
   peek ? "lit above the edge " + peek.above : "n/a");
ck("CONTROL: and the parked spot he came from was NOT against a surface",
   parked.over === false, JSON.stringify({x:parked.x, y:parked.y, over:parked.over}));

/* 4 — ANYTHING SERIOUS HIDES HIM, and the check is the body class the overlay sets for
   its own sake rather than a flag Fe keeps. */
const hid = await p.evaluate(()=>{
  document.body.classList.add('ai-open'); feTick();
  const away = !document.getElementById('feDock').classList.contains('fe-on');
  document.body.classList.remove('ai-open'); feTick();
  return {away};
});
await p.waitForTimeout(900);
const back = await p.evaluate(()=> document.getElementById('feDock').classList.contains('fe-on'));
ck("an overlay takes him off the screen", hid.away === true, JSON.stringify(hid));
ck("CONTROL: and he comes back when it closes", back === true, String(back));

/* 5 — THE OFF SWITCH IS REAL. Off, there is no player, no canvas and no dock. */
const off = await p.evaluate(()=>{
  trainPrefs().companion = false; feTick();
  return {fe: !!FE, cv: !!document.querySelector('#feHello canvas'),
    on: document.getElementById('feDock').classList.contains('fe-on')};
});
await p.evaluate(()=>{ trainPrefs().companion = true; render(); });
await p.waitForTimeout(2200);
const on = await p.evaluate(()=> ({fe: !!FE, cv: !!document.querySelector('#feHello canvas')}));
ck("switched off, he is gone: no player, no canvas, no dock",
   off.fe === false && off.cv === false && off.on === false, JSON.stringify(off));
ck("CONTROL: switched back on, he returns", on.fe === true && on.cv === true, JSON.stringify(on));

// Send a touch coordinate without activating the underlying workout control.
const position=()=>p.evaluate(()=>{
  const b=document.getElementById('feDock').getBoundingClientRect()
  return {x:b.left+b.width/2,y:b.top+b.height/2}
})
const notice=target=>p.evaluate(({x,y})=>{
  document.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',clientX:x,clientY:y}))
},target)
const here=await position()
// Aim within reaching distance so the body turns without changing position.
// The glass heart and the eyes must rotate together in the rendered view.
await p.evaluate(()=>FE.override(2))
const aimAt=async (dx,dy)=>{
  await notice({x:here.x+dx,y:here.y+dy})
  await p.waitForTimeout(940)
  return p.evaluate(()=>{
    const cv=document.querySelector('#feHello canvas')
    const data=cv.getContext('2d').getImageData(0,0,256,256).data
    let x=0,y=0,n=0
    for(let i=0;i<data.length;i+=4){
      if(data[i]>105&&data[i]-data[i+2]>44&&data[i+3]>128){
        x+=(i/4)%256;y+=Math.floor(i/1024);n++
      }
    }
    return [Math.round(x/n),Math.round(y/n)]
  })
}
const leftward=await aimAt(-85,0),rightward=await aimAt(85,0)
const upwards=await aimAt(0,-85),downwards=await aimAt(0,85)
ck("the warm features turn in yaw",rightward[0]-leftward[0]>21,JSON.stringify({leftward,rightward}))
ck("the warm features turn in pitch",downwards[1]-upwards[1]>10,JSON.stringify({upwards,downwards}))
await p.evaluate(()=>FE.override(null))

const far={x:here.x>196?36:357,y:here.y>210?64:330}
const gap=q=>Math.hypot(q.x-far.x,q.y-far.y)
await notice(far)
await p.waitForTimeout(120)
ck("Fe looks before moving",Math.abs(gap(await position())-gap(here))<6)
const flightWidths=[]
for(let i=0;i<17;i++){
  await p.waitForTimeout(190)
  flightWidths.push(await p.evaluate(()=>document.getElementById('feDock').getBoundingClientRect().width))
}
ck("flight has perspective depth",Math.max(...flightWidths)>Math.max(flightWidths[0],flightWidths.at(-1))*1.1,JSON.stringify(flightWidths.map(Math.round)))
const near=await position()
ck("a distant tap draws Fe closer without covering it",gap(near)<gap(here)-24&&gap(near)>50,JSON.stringify({here,near,far}))

/* 6 — REDUCED MOTION. No wandering at all; the figure stays where it is. */
await p.emulateMedia({reducedMotion: 'reduce'});
await p.waitForTimeout(300);
const still=await position()
await notice(here)
await p.waitForTimeout(850)
const now=await position()
ck("reduced motion also suppresses touch flight",Math.hypot(still.x-now.x,still.y-now.y)<2)
// Keep the pose and backdrop fixed. Move a bright label outside the sprite
// and verify that its reflected light moves without altering the silhouette.
const optics=await p.evaluate(()=>{
  const cv=document.querySelector('#feHello canvas')
  const b=cv.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2
  const lamp=document.createElement('span')
  lamp.textContent='████'
  lamp.style.cssText='position:fixed;font:28px monospace;color:white;pointer-events:none;z-index:1'
  document.getElementById('app').append(lamp)
  const sample=(px,py)=>{
    lamp.style.left=px+'px';lamp.style.top=py+'px'
    FE.refresh()
    return cv.getContext('2d').getImageData(0,0,256,256).data
  }
  const a=sample(x-125,y-20),b2=sample(x-40,y-111)
  lamp.remove();FE.refresh()
  let shifts=0,transmits=0,edges=0
  for(let i=0;i<a.length;i+=4){
    if(Math.abs(a[i]-b2[i])>4)shifts++
    if(a[i+3]>160&&a[i+3]<240)transmits++
    if(a[i+3]!==b2[i+3])edges++
  }
  return {shifts,transmits,edges}
})
ck("surrounding light moves across translucent glass with a fixed outline",
   optics.shifts>30&&optics.transmits>1000&&!optics.edges,JSON.stringify(optics))

const quiet = await p.evaluate(()=>{ try{ return FE.wander(true); }catch(e){ return 'ERR ' + e.message; } });
await p.emulateMedia({reducedMotion: 'no-preference'});
await p.waitForTimeout(600);
const loud = await p.evaluate(()=>{ try{ FE.screen(false); return FE.wander(false); }catch(e){ return 'ERR ' + e.message; } });
ck("reduced motion refuses the wander outright", quiet === false, String(quiet));
ck("CONTROL: and without it the same call is accepted", loud === true, String(loud));

/* 7 — ONE OF HIM. The player mounts once and is not duplicated by a redraw. */
await p.evaluate(()=>{ render(); render(); });
await p.waitForTimeout(800);
const many = await p.evaluate(()=> document.querySelectorAll('#feHello canvas').length);
ck("three renders leave exactly one figure", many === 1, "canvases " + many);

/* 8 — AND NOBODY ELSE MEETS HIM. Everything above ran with window.E26_FE set; a fresh
   page without it is the app exactly as it ships, and Fe must be nowhere in it. The
   checks above are this one's control: a build where the player were broken rather than
   held back would fail them and pass this. */
const shipped = await (async ()=>{
  const q = await b.newPage({viewport:{width:393,height:852}});
  const errs = []; q.on('pageerror', e=> errs.push(e.message));
  await q.addInitScript(()=>{ localStorage.clear();
    localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Fer',createdAt:1,cloud:false,ns:''}));
    localStorage.setItem('e26.ns0','E26-X'); });
  await q.goto(BASE, {waitUntil:'domcontentloaded'});
  await q.waitForFunction(()=> typeof S!=='undefined' && !!S, null, {timeout:20000});
  await q.evaluate(()=>{
    const sp = document.getElementById('splash'); if(sp) sp.remove();
    try{ OB = null; }catch(e){} hideModal();
    S.priorAsked = true; S.priorTrainingWeeks = 208; S.tourDone = true; S.introSeen = true;
    S.setup = {name:"Fer", goal:"muscle", level:"intermediate", gear:"full", at: Date.now()};
    S.splitId = DEFAULT_SPLIT; applySplit(); S.seenNews = NEWS_FOR; save();
    TAB = "today"; render();
  });
  await q.waitForTimeout(1200);
  const out = await q.evaluate(()=>{
    TAB = "settings"; render();
    return {canvas: document.querySelectorAll('#feHello canvas').length,
      dock: !!document.getElementById('feDock'),
      row: !!document.querySelector('[data-preffe]'),
      enabled: feEnabled(), word: /\bFe\b/.test(document.getElementById('app').textContent)};
  });
  await q.close();
  return {out, errs};
})();
ck("as shipped, there is no Fe on the page", shipped.out.canvas === 0 && shipped.out.dock === false, JSON.stringify(shipped.out));
ck("and no switch for him in Settings", shipped.out.row === false && shipped.out.word === false, JSON.stringify(shipped.out));
ck("CONTROL: and feEnabled() says so rather than the art merely failing to load", shipped.out.enabled === false, JSON.stringify(shipped.out));
ck("CONTROL: and the app itself is fine without him", shipped.errs.length === 0, shipped.errs.slice(0,2).join(' | ') || 'none');

ck("nothing threw along the way", pageErr.length === 0, pageErr.slice(0,2).join(' | ') || 'none');
await b.close(); srv.close();
console.log(bad ? "BROKEN: " + bad : "all good");
process.exit(bad ? 1 : 0);
