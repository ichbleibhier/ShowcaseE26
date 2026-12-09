/* Every visible control on every screen has an accessible name (a guard), and the
   tap targets under 44px are listed (set A11Y_STRICT_TARGETS=1 to make that a failure). */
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


const SCREENS = ['today','history','body','program','research','sync'];
const SETPAGES = ['sess','screen','rest','plan','targets','gym','patch','day','remind','where','acct','data','storage','help'];
const AUDIT = ()=>{
  const vis = el=>{ const r=el.getBoundingClientRect(), s=getComputedStyle(el);
    return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&!el.closest('[aria-hidden="true"],[inert]'); };
  const name = el=>{
    const a = el.getAttribute('aria-label'); if(a&&a.trim()) return a.trim();
    const lb = el.getAttribute('aria-labelledby');
    if(lb){ const t = lb.split(/\s+/).map(i=>{const e=document.getElementById(i);return e?e.textContent:''}).join(' ').trim(); if(t) return t; }
    if(el.labels&&[...el.labels].some(l=>l.textContent.trim())) return 'label';
    const img = el.querySelector('img[alt]:not([alt=""]),svg title'); if(img) return 'img';
    const t = (el.innerText||el.textContent||'').trim(); if(t) return t;
    return (el.getAttribute('title')||el.getAttribute('placeholder')||'').trim(); };
  const unnamed=[], small=[];
  document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=switch],[role=checkbox],[role=radio],[onclick][tabindex]').forEach(el=>{
    if(!vis(el)) return;
    try{ el.scrollIntoView({block:'center',inline:'nearest'}); }catch(e){}
    const desc = el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+(el.className&&typeof el.className==='string'?'.'+el.className.trim().split(/\s+/).slice(0,2).join('.'):'');
    if(!name(el)) unnamed.push(desc);
    const r=el.getBoundingClientRect();
    if(el.type==='checkbox'||el.type==='radio'){ const l=el.closest('label'); if(l){ const lr=l.getBoundingClientRect(); if(lr.height>=44) return; } }
    /* a control counts as 44 when a finger 22px either side of its centre still lands on it
       (padding, or a pseudo-element that grows the hit area without moving anything) */
    const cx=r.left+r.width/2, cy=r.top+r.height/2;
    const hit=(x,y)=>{ if(x<0||y<0||x>=innerWidth||y>=innerHeight) return true; const e=document.elementFromPoint(x,y); return !!e&&(e===el||el.contains(e)||(e.closest&&e.closest('label')&&el.labels&&[...el.labels].includes(e.closest('label')))); };
    const okW = r.width>=43.5 || (hit(cx-21.5,cy)&&hit(cx+21.5,cy)), okH = r.height>=43.5 || (hit(cx,cy-21.5)&&hit(cx,cy+21.5));
    if(!(okW&&okH)) small.push(desc+' '+Math.round(r.width)+'x'+Math.round(r.height)+' "'+name(el).slice(0,18)+'"');
  });
  return {unnamed:[...new Set(unnamed)], small:[...new Set(small)]};
};
const STRICT = !!process.env.A11Y_STRICT_TARGETS;
const names = new Set(), targets = new Set();
for(const t of SCREENS){
  await p.evaluate(([tab])=>window.boot(tab), [t]); await p.waitForTimeout(250);
  const r = await p.evaluate(AUDIT);
  console.log('\n'+t+': '+r.unnamed.length+' unnamed, '+r.small.length+' under 44');
  r.unnamed.forEach(x=>{console.log('   unnamed '+x); names.add(t+' '+x)});
  r.small.forEach(x=>{console.log('   small   '+x); targets.add(t+' '+x)});
}
for(const sp of SETPAGES){
  await p.evaluate(([sp])=>window.boot('sync', sp), [sp]); await p.waitForTimeout(250);
  const r = await p.evaluate(AUDIT);
  console.log('\nsettings/'+sp+': '+r.unnamed.length+' unnamed, '+r.small.length+' under 44');
  r.unnamed.forEach(x=>{console.log('   unnamed '+x); names.add(sp+' '+x)});
  r.small.forEach(x=>{console.log('   small   '+x); targets.add(sp+' '+x)});
}
ck('every visible control has an accessible name', names.size===0, names.size);
if(STRICT) ck('every visible control is at least 44x44', targets.size===0, targets.size);
console.log('\n'+(bad?'BROKEN: '+bad:'all good'));
await b.close(); srv.close(); process.exit(bad?1:0);
