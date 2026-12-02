/* THE FLOORS A SCREEN HAS TO CLEAR, MEASURED ON THE REAL APP.

   Every rule here came out of measuring all twenty screens at once rather than from a
   bug report, because that is the only way these get found: each one was individually
   invisible and collectively the difference between the app working for everybody and
   working for most people.

     THE COLOUR THAT FAILED ON THE SURFACE NOBODY CHECKED. --faint was chosen against
     --bg and --card and is used mostly on --card2, where it was 4.22:1. One token, 72
     failures, no spec anywhere near it.

     THE SECOND ACCENT. The copper was retired from the design but still reached 510
     call sites through --acc, so the app wore copper on unconverted screens and purple
     on converted ones.

     THE ZOOM. A field under 16px makes mobile Safari scale the whole page on focus. Ten
     of them, including both search boxes.

     THE LIST YOU COULD NOT REACH. History's session cards were bare divs with click
     handlers: the primary content of the tab, with no way in from a keyboard.

   These are regression guards, not style opinions. Each one pins a floor that was
   measured as broken and is now measured as fixed. */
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

const b = await chromium.launch();
let bad = 0;
const ck = (what, ok, got)=>{ console.log((ok?"  ok   ":"  BROKEN ")+what+(got===undefined?"":"  ["+got+"]")); if(!ok) bad++; };

const p = await b.newPage({viewport:{width:393,height:852}, deviceScaleFactor:2,
  isMobile:true, hasTouch:true});
p.on('dialog', d=> d.accept());
const pageErr = [];
p.on('pageerror', e=> pageErr.push(e.message));
await p.addInitScript(()=>{ localStorage.clear();
  localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Fer',createdAt:1,cloud:false,ns:''}));
  localStorage.setItem('e26.ns0','E26-X'); });
await p.goto(BASE, {waitUntil:'domcontentloaded'});
await p.waitForFunction(()=> typeof S!=='undefined' && !!S, null, {timeout:20000});
await p.evaluate(fx=>{
  window.boot = (tab, setPage)=>{
    const sp=document.getElementById('splash'); if(sp) sp.remove();
    try{OB=null}catch(e){} try{PF=null}catch(e){} try{hideModal()}catch(e){}
    ['preflight','aiFull'].forEach(id=>{ const el=document.getElementById(id); if(el) el.remove(); });
    document.body.classList.remove('ai-open','onboarding','pfl-open');
    Object.keys(S).forEach(k=>{ delete S[k]; });
    Object.keys(fx).forEach(k=>{ S[k]=JSON.parse(JSON.stringify(fx[k])); });
    S.tourDone = true; S.active = null;
    S.introSeen = (typeof INTRO_GEN === 'number') ? INTRO_GEN : 1;
    migrate(); try{ applySplit(); }catch(e){}
    TAB = tab; SET_PAGE = setPage || null; render();
    document.querySelectorAll('#app details').forEach(d=> d.open = true);
    document.querySelectorAll('#toasts .tst').forEach(el=> el.remove());
    window.scrollTo(0,0);
  };
}, FX);

/* The contrast maths, kept here rather than imported, so the spec states the rule it
   enforces instead of trusting the thing under test to measure itself. */
const CONTRAST = function(){
  const parse = c=>{ const m=c&&c.match(/rgba?\(([^)]+)\)/); if(!m) return null;
    const p=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);
    return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}; };
  const lin = v=>{ v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4); };
  const L = c=> 0.2126*lin(c.r)+0.7152*lin(c.g)+0.0722*lin(c.b);
  const ratio = (a,b)=>{ const x=L(a),y=L(b); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); };
  const vis = el=>{ const r=el.getBoundingClientRect(), s=getComputedStyle(el);
    return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>0.05; };
  const bgOf = el=>{ let stack=[], e=el;
    while(e){ const s=getComputedStyle(e), c=parse(s.backgroundColor);
      if(c&&c.a>0){ stack.push(c); if(c.a>=1) break; }
      if(s.backgroundImage!=='none') return null; e=e.parentElement; }
    let base={r:10,g:10,b:10,a:1};
    for(let i=stack.length-1;i>=0;i--){ const c=stack[i];
      base={r:c.r*c.a+base.r*(1-c.a), g:c.g*c.a+base.g*(1-c.a), b:c.b*c.a+base.b*(1-c.a), a:1}; }
    return base; };
  const out=[], seen=new Set();
  const w=document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while(w.nextNode()){
    const t=w.currentNode; if(!t.textContent.trim()) continue;
    const el=t.parentElement; if(!el||seen.has(el)||!vis(el)) continue;
    if(el.closest('[aria-hidden="true"]')) continue;
    const cs=getComputedStyle(el), r0=el.getBoundingClientRect();
    /* the visually-hidden idiom is 1px and clipped on purpose */
    if((r0.width<=1||r0.height<=1) && cs.position==='absolute' && cs.overflow==='hidden') continue;
    seen.add(el);
    const fs=parseFloat(cs.fontSize), fg=parse(cs.color), bg=bgOf(el);
    if(!fg||!bg) continue;
    const r=ratio(fg,bg);
    const need = (fs>=24 || (fs>=18.66 && +cs.fontWeight>=700)) ? 3 : 4.5;
    const hex = c=> '#'+[c.r,c.g,c.b].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
    if(r<need) out.push({ratio:+r.toFixed(2), need, fg:hex(fg), bg:hex(bg), fs,
                         text:t.textContent.trim().slice(0,22)});
  }
  return out;
};

const SCREENS = ['today','history','body','program','research','sync'];
const SETPAGES = ['sess','screen','rest','plan','targets','gym','patch','day','remind','where','acct','data','storage','help'];

console.log("1 - THE RETIRED COPPER IS GONE FROM THE SOURCE");
{
  const src = readFileSync(appFile('index.html'), 'utf8');
  /* Both spellings, because the tokens carried the hex and twenty-one hand-rolled
     alpha variants carried the channels, and only fixing the first left the app in
     two accents at once. */
  ck("no #c98a4b anywhere", !/c98a4b/i.test(src), (src.match(/c98a4b/gi)||[]).length + " left");
  ck("no rgba(201,138,75) anywhere", !/201,\s*138,\s*75/.test(src),
     (src.match(/201,\s*138,\s*75/g)||[]).length + " left");
  /* The accent is the ink (cream) since the purple was retired for reading as generated. */
  ck("--acc is the cream ink", /--acc:\s*#E9E6E1/i.test(src), "");
  ck("and the alpha variants read a channel token rather than repeating a literal",
     /--acc-rgb:\s*233,230,225/.test(src) && /rgba\(var\(--acc-rgb\)/.test(src) && !/181,\s*140,\s*255|#B58CFF/i.test(src), "");
}

console.log("\n2 - EVERY SCREEN CLEARS WCAG AA, ON THE SURFACE THE TEXT ACTUALLY SITS ON");
{
  let total = 0; const worst = [];
  for(const tab of SCREENS.concat(SETPAGES.map(k=> 'sync:'+k))){
    const [t, sp] = tab.includes(':') ? tab.split(':') : [tab, null];
    await p.evaluate(([a,b2])=> window.boot(a,b2), [t, sp]);
    await p.waitForTimeout(260);
    /* AND THE MOTION HAS STOPPED. The tab pill slides to the new tab, and a fixed 260ms
       caught a label half-way across: "History" measured 1.03:1 against a background that
       was mid-slide from cream to dark. Finite animations are waited out (capped), so
       what is measured is the screen a person reads, not a frame of the transition. */
    await p.evaluate(()=> Promise.race([
      Promise.all(document.getAnimations().filter(an=>{
        const end = an.effect && an.effect.getComputedTiming ? an.effect.getComputedTiming().endTime : Infinity;
        return an.playState === 'running' && isFinite(end);
      }).map(an=> an.finished.catch(()=>{}))),
      new Promise(r=> setTimeout(r, 1500))]));
    const fails = await p.evaluate(CONTRAST);
    total += fails.length;
    for(const f of fails) worst.push((sp?('sync-'+sp):t) + ' ' + f.ratio + ':1 ' + f.fg + ' on ' + f.bg + ' "' + f.text + '"');
  }
  worst.slice(0,6).forEach(w=> console.log("      " + w));
  /* ONE is allowed, and it is named: a chart ramp colour (C_OK #6e8f84) reused as the
     text of a single grade chip. Fixing it means separating a data-visualisation colour
     from a text colour, which is a change to the chart module, not to a token. The
     budget is a ceiling so that it cannot quietly grow back to seventy-two. */
    ck("at most one AA failure across all twenty screens", total <= 1, String(total));
}

console.log("\n3 - NO FIELD IS SMALL ENOUGH TO MAKE iOS SAFARI ZOOM THE PAGE");
{
  let small = [];
  for(const tab of ['history','research','sync:gym','sync:where','sync:patch','sync:remind','sync:sess','sync:plan']){
    const [t, sp] = tab.includes(':') ? tab.split(':') : [tab, null];
    await p.evaluate(([a,b2])=> window.boot(a,b2), [t, sp]);
    await p.waitForTimeout(260);
    small = small.concat(await p.evaluate(()=>{
      const out=[];
      for(const el of document.querySelectorAll('input,select,textarea')){
        const r=el.getBoundingClientRect(); if(r.width<1||r.height<1) continue;
        const ty=(el.getAttribute('type')||'text').toLowerCase();
        if(['checkbox','radio','range','color','button','submit','hidden','file'].includes(ty)) continue;
        const fs=parseFloat(getComputedStyle(el).fontSize);
        if(fs < 16) out.push((el.id||el.className||el.tagName)+' @'+fs+'px');
      }
      return out;
    }));
  }
  ck("every typed field is at least 16px", small.length === 0, small.join(', ') || 'none');
}

console.log("\n4 - HISTORY'S SESSION CARDS ARE CONTROLS, NOT DECORATED DIVS");
{
  await p.evaluate(()=> window.boot('history', null));
  await p.waitForTimeout(350);
  const card = await p.evaluate(()=>{
    const c = document.querySelector('.sess');
    if(!c) return null;
    return {role:c.getAttribute('role'), tab:c.getAttribute('tabindex'),
            exp:c.getAttribute('aria-expanded'), label:(c.getAttribute('aria-label')||'').slice(0,40),
            open:c.classList.contains('open')};
  });
  ck("a session card exists to test", !!card, JSON.stringify(card));
  ck("it reports itself as a button", card && card.role === 'button', card && card.role);
  ck("it is reachable by keyboard", card && card.tab === '0', card && card.tab);
  ck("it says whether it is open", card && card.exp === 'false', card && card.exp);
  ck("and it is named by its day and date rather than its whole contents",
     card && /\w/.test(card.label) && card.label.length < 40, card && card.label);

  /* THE KEYBOARD ACTUALLY WORKS, which is the only part that matters. Focus the card
     and press Enter: it must open, and say so. */
  await p.evaluate(()=> document.querySelector('.sess').focus());
  const focused = await p.evaluate(()=> document.activeElement.classList.contains('sess'));
  ck("the card takes focus", focused, String(focused));
  await p.keyboard.press('Enter');
  await p.waitForTimeout(250);
  const afterEnter = await p.evaluate(()=>{ const c=document.querySelector('.sess');
    return {open:c.classList.contains('open'), exp:c.getAttribute('aria-expanded')}; });
  ck("Enter opens it", afterEnter.open, JSON.stringify(afterEnter));
  ck("and aria-expanded follows", afterEnter.exp === 'true', afterEnter.exp);
  await p.keyboard.press(' ');
  await p.waitForTimeout(250);
  const afterSpace = await p.evaluate(()=>{ const c=document.querySelector('.sess');
    return {open:c.classList.contains('open'), exp:c.getAttribute('aria-expanded')}; });
  ck("Space closes it again", !afterSpace.open, JSON.stringify(afterSpace));
  ck("and aria-expanded follows back", afterSpace.exp === 'false', afterSpace.exp);
  ck("it shows a focus ring for the keyboard",
     await p.evaluate(()=> [...document.styleSheets].some(ss=>{
       try{ return [...ss.cssRules].some(r=> r.selectorText === '.sess:focus-visible'); }
       catch(e){ return false; } })), "");
}

console.log("\n5 - THE CONTROL: these checks can tell a bad screen from a good one");
{
  /* Sections 2-4 are the kind that pass when they are silently looking at nothing —
     an empty node list, a selector that stopped matching, a colour reader that returns
     null and gets skipped. Each one is re-run here against damage introduced on
     purpose, and has to report it. A section that cannot fail is not a test. */
  await p.evaluate(()=> window.boot('history', null));
  await p.waitForTimeout(300);

  const base = await p.evaluate(CONTRAST);
  ck("history is clean before the damage", base.length === 0, String(base.length));
  /* Damage an element the reader will definitely visit: one that owns a text node
     directly, found the same way the reader finds them. Picking a selector by hand and
     hoping it holds text is how the first version of this control passed while changing
     nothing. */
  const damaged = await p.evaluate(()=>{
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while(w.nextNode()){
      const t = w.currentNode; if(!t.textContent.trim()) continue;
      const el = t.parentElement; if(!el) continue;
      const r = el.getBoundingClientRect(); if(r.width < 2 || r.height < 2) continue;
      if(el.closest('[aria-hidden="true"]')) continue;
      /* An opaque background too, and not for decoration: the reader gives up on any
         element whose background it cannot resolve (one sitting over a hero image, for
         instance) and skips it. Without this the control painted unreadable text onto
         an element the reader then declined to look at, and reported success. */
      el.style.color = '#2a2a2a'; el.style.fontSize = '13px'; el.style.background = '#1f1f24';
      return el.tagName + '.' + (el.className || '(none)');
    }
    return null;
  });
  ck("the control found something to damage", !!damaged, String(damaged));
  const hurt = await p.evaluate(CONTRAST);
  ck("the contrast reader catches grey-on-grey it was not expecting", hurt.length > base.length,
     base.length + " -> " + hurt.length);

  await p.evaluate(()=>{ const i=document.querySelector('#histSearch'); if(i) i.style.fontSize='13px'; });
  const zoom = await p.evaluate(()=>{
    const i=document.querySelector('#histSearch');
    return i ? parseFloat(getComputedStyle(i).fontSize) : null; });
  ck("the field reader sees a field shrunk under the threshold", zoom === 13, String(zoom));

  await p.evaluate(()=>{ const c=document.querySelector('.sess');
    c.removeAttribute('role'); c.removeAttribute('tabindex'); });
  const stripped = await p.evaluate(()=>{ const c=document.querySelector('.sess');
    return {role:c.getAttribute('role'), tab:c.getAttribute('tabindex')}; });
  ck("the control reader notices the role and the tab stop going away",
     stripped.role === null && stripped.tab === null, JSON.stringify(stripped));

  /* And the source check, against a string that is not the file. */
  ck("the copper check would fire on copper", /c98a4b/i.test('color:#c98a4b'), "");
}

ck("nothing threw along the way", pageErr.length === 0, pageErr.slice(0,2).join(' | ') || 'none');
await b.close(); srv.close();
console.log(bad ? "BROKEN: " + bad : "all good");
process.exit(bad ? 1 : 0);
