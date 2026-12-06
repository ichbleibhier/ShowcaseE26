/* THE WALKTHROUGH HARNESS: every screen of the app, looked at the way a phone shows it.

   This is not a spec. It asserts nothing and never fails a build. It drives the real app
   over HTTP, visits every tab and every Settings page, and on each one runs a fixed set
   of measurements — tap targets, contrast, type scale, overflow, clipped text, broken or
   covered controls — then writes a report and a contact sheet of screenshots.

   WHY IT EXISTS SEPARATELY FROM THE SPECS. The suite answers "did this break?" and it
   answers it well: 336 assertions, each one a thing somebody decided mattered. It cannot
   answer "is this any good?", because nobody writes an assertion for a 28px tap target
   they never noticed. Measurement across every screen at once is how you find the faults
   that no single spec was ever pointed at.

   WHAT IT DOES NOT DO. It does not judge. Every number here needs a human to look at the
   screenshot and decide whether it is a problem, a deliberate choice, or an artefact of
   the harness. Several of its rules are wrong for this app on purpose — see KNOWN below.

   Run:  node tests/tools/walk.mjs [--out DIR] [--width 393] [--text200]
*/
import { chromium, REPO, appFile } from '../specs/_e26.mjs';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const argv = process.argv.slice(2);
const arg = (k, d)=>{ const i = argv.indexOf(k); return i >= 0 ? argv[i+1] : d; };
const OUT = arg('--out', join(REPO, 'tests', '.walk'));
const WIDTH = Number(arg('--width', 393));
const HEIGHT = Number(arg('--height', 852));
const TEXT200 = argv.includes('--text200');
mkdirSync(join(OUT, 'shots'), {recursive: true});

/* KNOWN FALSE POSITIVES for this app, suppressed so the report is worth reading.
   Each one is a rule that is right in general and wrong here, with the reason. */
const KNOWN = {
  /* Element 26 is a dark-only app by design. The "screen is identical in dark mode"
     rule exists to catch a light app that forgot prefers-color-scheme; here there is
     one theme on purpose and nothing to compare. */
  'no-dark-mode': 'dark-only app by design',
};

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

/* ---------------------------------------------------------------- measurements

   Run in the page. Everything here is a measurement with a number attached, because a
   finding without a number is an opinion and gets argued with instead of fixed. */
const CHECKS = function(){
  const out = [], vw = innerWidth, vh = innerHeight;
  const parse = c => { const m = c && c.match(/rgba?\(([^)]+)\)/); if(!m) return null;
    const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);
    return {r:p[0], g:p[1], b:p[2], a:p.length>3?p[3]:1}; };
  const lin = v => { v/=255; return v<=0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); };
  const L = c => 0.2126*lin(c.r)+0.7152*lin(c.g)+0.0722*lin(c.b);
  const ratio = (a,b)=>{ const x=L(a), y=L(b); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); };
  const bgOf = el => { let stack=[], e=el;
    while(e){ const s=getComputedStyle(e); const c=parse(s.backgroundColor);
      if(c&&c.a>0){ stack.push(c); if(c.a>=1) break; }
      if(s.backgroundImage!=='none') return null; e=e.parentElement; }
    let base={r:10,g:10,b:10,a:1};
    for(let i=stack.length-1;i>=0;i--){ const c=stack[i];
      base={r:c.r*c.a+base.r*(1-c.a), g:c.g*c.a+base.g*(1-c.a), b:c.b*c.a+base.b*(1-c.a), a:1}; }
    return base; };
  const vis = el => { const r=el.getBoundingClientRect(), s=getComputedStyle(el);
    return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>0.05; };
  /* textContent, not innerText, as the fallback. innerText is the RENDERED text, so it
     is empty for anything inside a collapsed <details> even though the control is
     perfectly well labelled — which produced nineteen bogus "no accessible name"
     findings the first time this ran. */
  const name = el => (el.getAttribute('aria-label')||el.innerText||el.textContent||el.value||el.getAttribute('title')||'').trim().slice(0,60);
  /* The visually-hidden idiom: a 1px box with its content clipped away, which is how a
     screen-reader-only label is supposed to look. The clipped-text rule below is about
     VISIBLE text being cut off, so this pattern has to be excluded or the rule reports
     every correctly-built sr-only label as a defect. */
  const srOnly = el => { const s = getComputedStyle(el), r = el.getBoundingClientRect();
    return (r.width<=1 || r.height<=1) && s.position==='absolute' && s.overflow==='hidden'; };
  const sel = el => { let s=el.tagName.toLowerCase(); if(el.id) s+='#'+el.id;
    else if(el.classList.length) s+='.'+[...el.classList].slice(0,2).join('.'); return s; };
  const add = (sev, rule, el, msg)=> out.push({severity:sev, rule, el: el?sel(el):'', text: el?name(el):'', msg});

  const sw = document.documentElement.scrollWidth;
  if(sw > vw+1) add('Major','overflow-x',null,'Page is '+sw+'px wide on a '+vw+'px screen (horizontal scroll).');

  /* Only count controls inside the app and its chrome. Decorative glass is
     pointer-events:none and aria-hidden by the design brief, so it is not a control. */
  const CTRL = 'a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=tab],[role=switch],summary,[tabindex]:not([tabindex="-1"])';
  const ctrls = [...document.querySelectorAll(CTRL)].filter(el=> vis(el) && !el.closest('[aria-hidden="true"]'));
  for(const el of ctrls){
    const r0 = el.getBoundingClientRect();
    /* THE HIT AREA, NOT THE DRAWING. The app grows small controls' touch targets with an
       invisible, absolutely positioned ::after (see C2 in the stylesheet), so the box a
       finger can land on is the larger of the two. Measuring the drawn box alone reported
       .rl-b, .linklike and the header gear as undersized when they already took 44px. */
    const r = (()=>{
      const a = getComputedStyle(el, '::after');
      if(a.content === 'none' || a.position !== 'absolute') return r0;
      const w = parseFloat(a.width) || 0, h = parseFloat(a.height) || 0;
      return {width: Math.max(r0.width, w), height: Math.max(r0.height, h)};
    })();
    /* The inline exemption is about the CONTEXT, not the tag. A word inside a sentence
       cannot be 44px tall without wrecking the sentence, and that is as true of the
       glossary terms — inline spans with role=button, which is correct markup — as of
       an ordinary link. Keying it to <a> alone reported all 34 science terms as
       undersized controls when the only alternative would be to ruin the prose. */
    const inline = getComputedStyle(el).display==='inline' && el.closest('p,li,td,.sub,.gl-def');
    if(!inline && (r.width<44 || r.height<44))
      add(r.width<32||r.height<32 ? 'Major':'Minor','tap-target',el,
          'Tap target '+Math.round(r.width)+'x'+Math.round(r.height)+'px (min 44x44).');
    if(!name(el) && !el.querySelector('img[alt]:not([alt=""])') && !(el.labels&&el.labels.length))
      add('Major','no-label',el,'Control has no accessible name.');
  }
  for(let i=0;i<ctrls.length;i++) for(let j=i+1;j<Math.min(ctrls.length,i+30);j++){
    const a=ctrls[i].getBoundingClientRect(), b=ctrls[j].getBoundingClientRect();
    if(ctrls[i].contains(ctrls[j])||ctrls[j].contains(ctrls[i])) continue;
    const gx=Math.max(0,Math.max(a.left,b.left)-Math.min(a.right,b.right));
    const gy=Math.max(0,Math.max(a.top,b.top)-Math.min(a.bottom,b.bottom));
    if(gx<4&&gy<4&&(a.height<44||b.height<44))
      add('Minor','crowded',ctrls[i],'Within '+Math.round(Math.max(gx,gy))+'px of "'+name(ctrls[j])+'".');
  }
  for(const el of document.querySelectorAll('input,select,textarea')){
    if(!vis(el)) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if(fs<16) add('Major','input-zoom',el,'Input font '+fs+'px: iOS Safari zooms the page on focus (use 16px+).');
    if(!(el.labels&&el.labels.length) && !el.getAttribute('aria-label') && el.placeholder)
      add('Major','placeholder-label',el,'Placeholder used as the only label.');
  }

  const seen=new Set(), sizes={}, fams={};
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while(w.nextNode()){
    const t=w.currentNode; if(!t.textContent.trim()) continue;
    const el=t.parentElement; if(!el||seen.has(el)||!vis(el)) continue;
    if(el.closest('[aria-hidden="true"]')) continue;
    seen.add(el);
    const s=getComputedStyle(el), fs=parseFloat(s.fontSize);
    sizes[fs]=(sizes[fs]||0)+1; fams[s.fontFamily.split(',')[0].trim()]=1;
    if(fs<12) add('Major','tiny-text',el,'Text at '+fs+'px.');
    else if(fs<14 && t.textContent.trim().length>40) add('Minor','small-body',el,'Running text at '+fs+'px.');
    const fg=parse(s.color), bg=bgOf(el);
    if(fg&&bg){ const r=ratio(fg,bg);
      const large = fs>=24 || (fs>=18.66 && +s.fontWeight>=700);
      const need = large?3:4.5;
      /* Name the two colours. A ratio alone sends you hunting for the element; the pair
         of hex values points straight at the token that needs changing, which is where
         the fix belongs when one colour fails on seventy screens at once. */
      const hex = c=> '#' + [c.r,c.g,c.b].map(v=> Math.round(v).toString(16).padStart(2,'0')).join('');
      if(r<need) add(r<3?'Major':'Minor','contrast',el,
        'Contrast '+r.toFixed(2)+':1 (needs '+need+':1) — '+hex(fg)+' on '+hex(bg)
        +' at '+fs+'px, for "'+t.textContent.trim().slice(0,24)+'".');
    }
  }
  const nsz = Object.keys(sizes).length;
  if(nsz>8) add('Minor','type-scale',null,nsz+' distinct font sizes on one screen (aim <=6): '
    + Object.keys(sizes).map(Number).sort((a,b)=>a-b).join(', ')+'px.');

  /* Text that is cut off, spilling, or clipped. On a phone this is the single most
     common way a real string breaks a layout that was built against a short one. */
  for(const el of document.querySelectorAll('#app *, nav *, header *')){
    if(!vis(el) || srOnly(el)) continue;
    const s=getComputedStyle(el);
    const hasText=[...el.childNodes].some(n=> n.nodeType===3 && n.textContent.trim());
    if(!hasText) continue;
    if((s.overflow==='hidden'||s.overflowX==='hidden') && el.scrollWidth>el.clientWidth+1 && s.textOverflow!=='ellipsis')
      add('Major','clipped-text',el,'Text cut off mid-word ("'+el.innerText.trim().slice(0,30)+'") with no ellipsis or wrap.');
    if(el.scrollHeight>el.clientHeight+2 && (s.overflowY==='hidden'||s.overflow==='hidden') && !s.webkitLineClamp)
      add('Minor','clipped-lines',el,'Text lines clipped vertically ("'+el.innerText.trim().slice(0,24)+'").');
  }
  return {issues: out, sizes, families: Object.keys(fams), title: document.title,
          h1: (document.querySelector('#app h1,#app h2')||{}).innerText || ''};
};

/* Controls that are broken as controls, regardless of how they look. */
const SANITY = function(){
  const out=[];
  const vis = el => { const r=el.getBoundingClientRect(), s=getComputedStyle(el);
    return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'; };
  const nm = el => (el.getAttribute('aria-label')||el.innerText||el.value||'').trim().replace(/\s+/g,' ').slice(0,40);
  for(const a of document.querySelectorAll('#app a, nav a, header a')){
    if(!vis(a)) continue;
    const h=(a.getAttribute('href')||'').trim();
    if(!a.hasAttribute('href')) out.push(['Major','link-no-href','<a> "'+nm(a)+'" has no href: not focusable, not a real link']);
    else if(h==='#'||/^javascript:/i.test(h)) out.push(['Minor','dead-href','link "'+nm(a)+'" uses href="'+h+'"']);
  }
  for(const el of document.querySelectorAll('#app div, #app span, #app li, #app p')){
    if(!vis(el)) continue;
    if(el.closest('[aria-hidden="true"]')) continue;
    const s=getComputedStyle(el);
    if((s.cursor==='pointer'||el.onclick) && !el.closest('a,button,[role],label,summary') && !el.hasAttribute('tabindex'))
      out.push(['Major','fake-button','"'+(nm(el)||el.tagName)+'" is clickable but is a '+el.tagName.toLowerCase()
        +' with no role/tabindex: invisible to keyboard and screen readers']);
  }
  const modal = document.querySelector('dialog[open],[aria-modal=true]');
  for(const b of document.querySelectorAll('button,[role=button],input[type=submit]')){
    if(!vis(b)) continue;
    const s=getComputedStyle(b);
    const off = b.disabled || b.getAttribute('aria-disabled')==='true';
    if(off){
      /* The reason may be in the control's OWN accessible name rather than in prose
         beside it, and for an unavailable control that is the better place for it:
         it reaches the screen-reader user who cannot see the dimming. Today's cycle
         pills say "not yet — the rotation is on Push A" in their aria-label, and this
         rule called all seven of them unexplained until it learned to read it. */
      const why = (b.getAttribute('aria-label')||'') + ' ' + (b.getAttribute('title')||'')
        + ' ' + (b.closest('form,section,div')||document.body).innerText;
      if(!/required|must|enter|select|choose|fill|complete|at least|need|not yet|taken|scheduled|already|passed|unavailable/i.test(why))
        out.push(['Major','disabled-no-reason','"'+nm(b)+'" is disabled with no explanation in its label or beside it']);
    } else if(+s.opacity<0.5) out.push(['Major','looks-disabled','"'+nm(b)+'" looks disabled (opacity '+s.opacity+') but is enabled']);
    /* pointer-events:none ON TOP OF aria-disabled is the correct pairing, not a fault:
       the control is announced as unavailable and is also genuinely untappable, so a
       sighted user cannot press something the app has said is not available. Only an
       ENABLED control that silently refuses taps is a defect. */
    if(s.pointerEvents==='none' && !off) out.push(['Blocker','unclickable','"'+nm(b)+'" has pointer-events:none but is not marked disabled: it silently cannot be tapped']);
    const r=b.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2;
    if(cy>0&&cy<innerHeight&&cx>0&&cx<innerWidth&&!(modal&&!modal.contains(b))){
      const top=document.elementFromPoint(cx,cy);
      if(top&&top!==b&&!b.contains(top)&&!top.contains(b))
        out.push(['Blocker','covered','"'+nm(b)+'" is covered by '+top.tagName.toLowerCase()
          +(top.className?'.'+String(top.className).split(' ')[0]:'')+': taps hit that instead']);
    }
  }
  return out;
};

/* ---------------------------------------------------------------- the walk */
const b = await chromium.launch();
const page = await b.newPage({viewport:{width:WIDTH, height:HEIGHT}, deviceScaleFactor:2,
  isMobile:true, hasTouch:true});
page.on('dialog', d=> d.accept());
const pageErr = [], httpErr = [];
page.on('pageerror', e=> pageErr.push(e.message));
page.on('response', rs=>{ if(rs.status()>=400) httpErr.push(rs.status()+' '+rs.url().replace(BASE,'')); });

await page.addInitScript(()=>{ localStorage.clear();
  localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Fer',createdAt:1,cloud:false,ns:''}));
  localStorage.setItem('e26.ns0','E26-X'); });
await page.goto(BASE, {waitUntil:'domcontentloaded'});
await page.waitForFunction(()=> typeof S!=='undefined' && !!S, null, {timeout:20000});
await page.evaluate(fx=>{
  window.boot = (tab, setPage, mutate)=>{
    const sp=document.getElementById('splash'); if(sp) sp.remove();
    try{OB=null}catch(e){} try{PF=null}catch(e){} try{hideModal()}catch(e){}
    ['preflight','aiFull'].forEach(id=>{ const el=document.getElementById(id); if(el) el.remove(); });
    document.body.classList.remove('ai-open','onboarding','pfl-open');
    Object.keys(S).forEach(k=>{ delete S[k]; });
    Object.keys(fx).forEach(k=>{ S[k]=JSON.parse(JSON.stringify(fx[k])); });
    S.tourDone = true; S.active = null;
    S.introSeen = (typeof INTRO_GEN === 'number') ? INTRO_GEN : 1;
    if(mutate) mutate(S);
    migrate(); try{ applySplit(); }catch(e){}
    TAB = tab; SET_PAGE = setPage || null; render();
    /* Open every disclosure. A collapsed <details> both hides its controls from the
       measurements and empties their innerText, so leaving them shut measures a screen
       no user is looking at and invents labelling faults that are not there. */
    document.querySelectorAll('#app details').forEach(d=> d.open = true);
    document.querySelectorAll('#toasts .tst').forEach(el=> el.remove());
    window.scrollTo(0,0);
  };
}, FX);

if(TEXT200) await page.addStyleTag({content:'html{font-size:200%!important}'});

/* Every screen the app has a name for. Settings pages come from SET_SECTIONS in the app
   itself rather than a list copied into this file, so a page added there shows up here
   without anybody remembering to. */
const setPages = await page.evaluate(()=>
  (typeof SET_SECTIONS !== 'undefined' ? SET_SECTIONS : []).flatMap(s=> s.keys));
const SCREENS = [
  ['today', null], ['history', null], ['body', null], ['program', null], ['research', null],
  ['sync', null], ...setPages.map(k=> ['sync', k]),
];

const states = [], broken = [], errs = [];
for(const [tab, sp] of SCREENS){
  const id = sp ? 'sync-'+sp : tab;
  pageErr.length = 0;
  try{ await page.evaluate(([t,p])=> window.boot(t,p), [tab, sp]); }
  catch(e){ errs.push([id, 'boot failed: '+e.message]); continue; }
  await page.waitForTimeout(450);
  const res = await page.evaluate(CHECKS);
  for(const [sev, rule, msg] of await page.evaluate(SANITY)) broken.push([sev, rule, id+': '+msg]);
  const shot = 'shots/'+id+(TEXT200?'-t200':'')+'-'+WIDTH+'.png';
  await page.screenshot({path: join(OUT, shot), fullPage: true});
  if(pageErr.length) errs.push([id, pageErr.slice(0,3).join(' | ')]);
  states.push({id, tab, setPage: sp, shot, ...res});
  const n = res.issues.filter(i=> !KNOWN[i.rule]).length;
  console.log(id.padEnd(16) + ' issues=' + n + '  sizes=' + Object.keys(res.sizes).length);
}
await b.close(); srv.close();

/* ---------------------------------------------------------------- the report */
const ORDER = {Blocker:0, Major:1, Minor:2, Polish:3};
const agg = new Map();
for(const st of states) for(const i of st.issues){
  if(KNOWN[i.rule]) continue;
  const k = [i.severity, i.rule, i.el, i.msg].join('\u0000');
  if(!agg.has(k)) agg.set(k, {...i, where: []});
  agg.get(k).where.push(st.id);
}
const L = ['# Element 26 walkthrough — ' + WIDTH + 'x' + HEIGHT + (TEXT200?' @200% text':''),
  '', states.length + ' screens measured.', '', '## Screens'];
for(const st of states) L.push('- `' + st.id + '` — ' + (st.h1||st.title||'(no heading)')
  + '  ·  ' + Object.keys(st.sizes).length + ' font sizes  ·  '
  + st.issues.filter(i=>!KNOWN[i.rule]).length + ' findings');
L.push('', '## Broken or misbehaving controls');
const seenB = new Set();
for(const [sev, rule, msg] of broken.sort((a,b)=> ORDER[a[0]]-ORDER[b[0]])){
  const k = rule + '\u0000' + msg.split(': ').slice(1).join(': ');
  if(seenB.has(k)) continue; seenB.add(k);
  L.push('- **' + sev + '** `' + rule + '` ' + msg);
}
if(!seenB.size) L.push('- none found');
L.push('', '## Measured findings');
for(const i of [...agg.values()].sort((a,b)=> ORDER[a.severity]-ORDER[b.severity] || a.rule.localeCompare(b.rule)))
  L.push('- **' + i.severity + '** `' + i.rule + '` ' + i.el + ' — ' + i.msg
    + ' — on ' + i.where.length + ' screen(s): ' + i.where.slice(0,6).join(', '));
if(errs.length){ L.push('', '## Page errors');
  for(const [id, m] of errs) L.push('- `' + id + '` ' + m); }
if(httpErr.length){ L.push('', '## HTTP errors');
  for(const e of [...new Set(httpErr)].slice(0,20)) L.push('- ' + e); }
L.push('', '## Suppressed rules (wrong for this app, with the reason)');
for(const [r, why] of Object.entries(KNOWN)) L.push('- `' + r + '` — ' + why);
writeFileSync(join(OUT, 'report.md'), L.join('\n'));

writeFileSync(join(OUT, 'contact.html'),
  '<!doctype html><meta charset=utf-8><style>body{font:13px system-ui;margin:16px;background:#111;color:#eee;'
  + 'display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px}'
  + 'img{width:100%;border:1px solid #333;border-radius:12px}figure{margin:0}</style>'
  + states.map(s=> '<figure><figcaption><b>'+s.id+'</b></figcaption><img src="'+s.shot+'" loading="lazy"></figure>').join(''));

console.log('\n' + states.length + ' screens. Report: ' + join(OUT, 'report.md'));
