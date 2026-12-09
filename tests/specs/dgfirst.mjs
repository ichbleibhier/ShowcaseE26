import { chromium, APP_URL } from './_e26.mjs';
/* THE FIRST SCREENS, IN DARK GLASS, AND THE MOVE FROM THE OLD ADDRESS.

   1. Every screen a new person meets before the app proper (create account, sign in, the
      User ID, pounds or kilos, Bring in your plan, and the setup wizard) is drawn inside
      a data-dg-first column, in Instrument Sans, with the cream action pill and no
      capitals. The CONTROL is a .btn drawn OUTSIDE that column: it must keep the old
      copper and capitals, or the scoping leaked and every screen in the app changed.

   2. A move file saved at the old address (brother12334.github.io, see tools/moved-site/)
      restores through both import buttons. Only the app's own keys are written. The
      CONTROL is a key that is not the app's, in the same file: it must not land. */
const b = await chromium.launch();
let bad = 0;
const ck = (what, ok, got)=>{ console.log((ok ? "  ok   " : "  BROKEN ") + what + (got === undefined ? "" : "  [" + got + "]")); if(!ok) bad++; };

const p = await b.newPage({viewport:{width:390, height:844}});
const errs = [];
p.on('pageerror', e=> errs.push(e.message));
p.on('dialog', d=> d.accept());
/* A CLEAN DEVICE, CLEARED ONCE, FROM HERE. This used to be an init script that cleared
   storage unless a sessionStorage flag said it already had. On file:// Chromium
   sometimes loses sessionStorage across a reload, so the script cleared again on the
   restore's own reload and wiped what had just been restored: one run in five or so
   failed under the suite, and the app had done nothing wrong. */
await p.goto(APP_URL);
await p.evaluate(()=> localStorage.clear());
await p.reload();
await p.waitForFunction(()=> typeof S !== 'undefined' && !!S && typeof render === 'function', null, {timeout:20000});
await p.evaluate(()=>{ const sp = document.getElementById('splash'); if(sp) sp.remove(); });

const look = ()=> p.evaluate(()=>{
  /* The importer is a layer OVER #app, so while it is open the column underneath is
     still in the document; the visible one is whichever is on top. */
  const full = document.querySelector('#aiFull:not([hidden])');
  const col = full || document.querySelector('#app [data-dg-first]');
  const go = col && col.querySelector('.btn.dgf-go');
  const h = col && col.querySelector('.ob-hero-h, .ob-h, .ai-hero-h');
  const cs = el=> el ? getComputedStyle(el) : null;
  return {col: !!col, head: h ? h.textContent.trim().slice(0, 30) : null,
    headFont: h ? cs(h).fontFamily : "", headCase: h ? cs(h).textTransform : "",
    go: go ? go.textContent.trim() : null, goBg: go ? cs(go).backgroundColor : "",
    goImg: go ? cs(go).backgroundImage : "", goClip: go ? cs(go).backgroundClip : "",
    goBorder: go ? cs(go).borderTopWidth : "",
    prismCount: [...(col ? col.querySelectorAll('*') : [])].filter(el=> /rgb\(255, 79, 79\)/.test(getComputedStyle(el).backgroundImage)).length,
    goCase: go ? cs(go).textTransform : "", goArrow: go ? cs(go, '::after') && getComputedStyle(go, '::after').width : ""};
});
const CREAM = "rgb(233, 230, 225)";
/* WHY THIS NO LONGER READS backgroundColor. The pill is painted as two layers -
   linear-gradient(ink,ink) clipped to padding-box for the cream fill, and var(--prism)
   clipped to border-box for the light-split rim, behind a 2px transparent border. A
   background built that way leaves backgroundColor at rgba(0,0,0,0), so the old
   assertion "the fill is cream" read the one property that cannot see the fill, and
   called the finished button broken. It is the paint that is checked now: a cream
   gradient first, the prism second, and the two clips that put each where it belongs. */
const prismStops = ["rgb(255, 79, 79)", "rgb(255, 177, 59)", "rgb(255, 232, 107)",
                    "rgb(95, 224, 255)", "rgb(111, 125, 255)", "rgb(200, 107, 255)"];
/* PHASE W3 (decisions #16-#18, editorial) ruled the rim out: a solid editorial cream fill, no prism stop anywhere
   in the paint, a 1px border, the same arrow disc.
   RB (owner decision 26, 9 Dec 2026): asked "May I update the two tests that currently say 'no rainbow anywhere' so they
   check for that single rim instead?"; owner: "Yes do what's recommended". NOW: the main action is the editorial cream
   pill WITH one thin prism rim (cream gradient first, all six prism stops second, a 1.5px transparent border), the same
   arrow disc, and it is the ONLY element on the screen painted with the prism. */
const ED_CREAM = "rgb(235, 230, 220)";
const isPill = r =>
     r.goImg.startsWith("linear-gradient(" + ED_CREAM)
  && prismStops.every(c => r.goImg.includes(c))
  && parseFloat(r.goBorder) >= 1 && parseFloat(r.goBorder) <= 1.5   /* 1.5px computes as 1px at device scale 1 */
  && r.goCase === "none"
  && r.goArrow === "40px"
  && r.prismCount === 1;
const checkScreen = async name=>{
  const r = await look();
  ck(name + ": drawn inside a data-dg-first column", r.col);
  ck(name + ": heading in Instrument Sans, not capitals", /Instrument Sans/.test(r.headFont) && r.headCase === "none", r.head + " / " + r.headFont.split(",")[0] + " / " + r.headCase);
  ck(name + ": main action is the cream pill with one thin prism rim, arrow disc, the only prism on screen", isPill(r),
     r.go + " / fill " + (r.goImg.startsWith("linear-gradient(" + CREAM) ? "cream" : r.goImg.slice(0, 28)) +
     " / rim " + (prismStops.every(c => r.goImg.includes(c)) ? "prism" : "MISSING") +
     " / " + r.goArrow);
};

console.log("\n1. EVERY FIRST-LAUNCH SCREEN IS IN DARK GLASS");
for(const step of ["signup", "signin", "id", "units"]){
  await p.evaluate(st=>{
    ACCT_UI = Object.assign(ACCT_UI || {}, {step: st, err: "", busy: false, id: "E26-AB12-CD34", name: "", inId: "", inKey: ""});
    if(st === "id") ACCT = {name: "Sam"};
    render();
  }, step);
  await checkScreen("account " + step);
}
await p.evaluate(()=>{ ACCT = {id:'E26-X', key:'k'.repeat(32), name:'Sam', cloud:false}; ACCT_UI = null; startOnboarding(); });
await p.waitForTimeout(300);
await checkScreen("Bring in your plan");
for(const [i, st] of [[0, "plan"], [1, "where"], [2, "weight"]]){
  await p.evaluate(i=>{
    OB.imported = OB.imported || {program: S.program, splitId: S.splitId, customSplit: S.customSplit};
    closeAIImport(); obGo(i);
  }, i);
  await checkScreen("setup " + st);
}

/* THE CHECK MUST BE ABLE TO FAIL. The pill is now judged on a painted background
   rather than one property, so the control damages exactly that: the same button, with
   its background taken away, must stop passing. Without this the assertion could be
   satisfied by a string that is always there. */
const damaged = await p.evaluate(()=>{
  const go = document.querySelector('#app [data-dg-first] .btn.dgf-go, #aiFull:not([hidden]) .btn.dgf-go');
  if(!go) return null;
  const before = go.getAttribute('style');
  go.style.background = 'none';
  const cs = getComputedStyle(go);
  const out = {goImg: cs.backgroundImage, goClip: cs.backgroundClip, goBorder: cs.borderTopWidth,
    goCase: cs.textTransform, goArrow: getComputedStyle(go, '::after').width};
  if(before === null) go.removeAttribute('style'); else go.setAttribute('style', before);
  return out;
});
ck("CONTROL: the same pill with its background removed fails the check",
   damaged !== null && !isPill(damaged), damaged && damaged.goImg);

const ctl = await p.evaluate(()=>{
  const btn = document.createElement('button');
  btn.className = 'btn'; btn.textContent = 'control';
  document.body.appendChild(btn);
  const cs = getComputedStyle(btn);
  const out = {bg: cs.backgroundColor, tt: cs.textTransform, r: cs.borderTopLeftRadius};
  btn.remove();
  return out;
});
/* Since the redesign's phase 2 every .btn is the cream fill in sentence case, so the
   first-launch scope is told apart by its shape: a pill there, a 12px control elsewhere. */
ck("CONTROL: a .btn outside the first-launch columns is the 12px control, not the pill", ctl.r === "12px" && ctl.tt === "none", ctl.bg + " / " + ctl.tt + " / " + ctl.r);

console.log("\n2. A MOVE FILE FROM THE OLD ADDRESS RESTORES, AND ONLY THE APP'S KEYS");
const MOVE = JSON.stringify({kind: "e26-device-move", from: "https://brother12334.github.io",
  items: {"ironlog.moved-test": "from-old", "e26.moved-test": "also", "someone.else": "nope"}});
const restore = async (inputId)=>{
  /* A MARK ON THE PAGE, SO THE RELOAD CAN BE SEEN TO HAVE HAPPENED. The restore writes
     the keys and THEN reloads, so the keys can be read back in the gap between the two.
     Under a loaded suite that is what happened: this returned early, the next step set
     up its input in the page that was about to go, and the reload wiped it mid-restore.
     Waiting for the mark to be gone means waiting for the new page. */
  await p.evaluate(()=>{ ["ironlog.moved-test", "e26.moved-test", "someone.else"].forEach(k=> localStorage.removeItem(k));
    window.__specBeforeRestore = true; });
  await p.setInputFiles('#' + inputId, {name: "element26-move.json", mimeType: "application/json", buffer: Buffer.from(MOVE)});
  /* Taking a move over asks first, in the app's own sheet (it replaced the native
     confirm), so the spec says yes the way a person would. */
  await p.waitForSelector('#askYes', {timeout: 8000}).then(()=> p.click('#askYes')).catch(()=>{});
  /* The restore reloads the page, and a loaded suite can take a while to get there.
     Waiting on a "load" event raced it; waiting for the reloaded app to read the
     restored key back does not. An evaluate that lands mid-navigation throws, so it is
     retried rather than trusted. */
  const read = ()=> p.evaluate(()=> !window.__specBeforeRestore && document.readyState === 'complete'
      && typeof S !== 'undefined' && !!S
    ? [localStorage.getItem("ironlog.moved-test"), localStorage.getItem("e26.moved-test"), localStorage.getItem("someone.else")]
    : null).catch(()=> null);
  let got = null;
  for(let t = 0; t < 120; t++){
    got = await read();
    if(got && got[0] !== null) break;
    await p.waitForTimeout(250);
  }
  return got || [null, null, null];
};
await p.evaluate(()=>{ ACCT_UI = null; startOnboarding(); });
let got = await restore("obBackupFile");
ck("first screen's Restore a backup takes the move file and reloads", got[0] === "from-old" && got[1] === "also", got.join(","));
ck("CONTROL: a key that is not the app's is not written", got[2] === null, String(got[2]));

/* Settings → Your data → Import a file is importJSON on #importFile. Reaching Settings
   means finishing first-run setup, which is not what this spec is about, so it wires
   importJSON to an input exactly as bind() does and hands it the same file. */
/* The first restore's reload may still be settling; retry until the input is placed in
   a page that has finished loading. */
for(let t = 0; t < 40; t++){
  await p.waitForLoadState('load').catch(()=>{});
  const ok = await p.evaluate(()=>{
    if(typeof importJSON !== 'function' || document.readyState !== 'complete') return false;
    const i = document.createElement('input'); i.type = 'file'; i.id = 'specImport';
    i.onchange = importJSON; document.body.appendChild(i); return true;
  }).catch(()=> false);
  if(ok) break;
  await p.waitForTimeout(250);
}
got = await restore("specImport");
ck("Settings → Your data → Import a file takes it too", got[0] === "from-old" && got[2] === null, got.join(","));

ck("no page errors", errs.length === 0, errs.slice(0, 3).join(" | "));
await b.close();
console.log(bad ? ("BROKEN: " + bad) : "all good");
process.exit(bad ? 1 : 0);
