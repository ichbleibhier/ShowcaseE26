/* A NEW USER, EVERY SCREEN (lane QP item 4): no data, no plan. No blank screen, no raw
   programming text (undefined, NaN, [object, Error:, null), no page error. */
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
await p.evaluate(()=>{ window.__fresh = JSON.parse(JSON.stringify(S)); });
await p.evaluate(fx=>{
  window.boot = (tab, setPage)=>{
    const sp=document.getElementById('splash'); if(sp) sp.remove();
    try{OB=null}catch(e){} try{PF=null}catch(e){} try{hideModal()}catch(e){}
    ['preflight','aiFull'].forEach(id=>{ const el=document.getElementById(id); if(el) el.remove(); });
    document.body.classList.remove('ai-open','onboarding','pfl-open');
    /* a new user: keep the defaults the app made for an empty store */
    const fresh = window.__fresh; Object.keys(fresh).forEach(k=>{ S[k]=JSON.parse(JSON.stringify(fresh[k])); });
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
const RAW = /\b(undefined|NaN|null|Infinity)\b|\[object|Error:|TypeError|ReferenceError|Cannot read/;
const probe = ()=>{ const app = document.getElementById('app'); const t = (app?app.innerText:'')||''; return {len: t.replace(/\s+/g,' ').trim().length, text: t.replace(/\s+/g,' ')}; };
for(const t of SCREENS){
  const before = pageErr.length;
  await p.evaluate(([tab])=>window.boot(tab), [t]); await p.waitForTimeout(300);
  const r = await p.evaluate(probe);
  ck(t+': something is drawn for a new user', r.len > 40, r.len);
  const m = r.text.match(RAW);
  ck(t+': no raw programming text', !m, m ? '...'+r.text.slice(Math.max(0,m.index-30), m.index+40)+'...' : undefined);
  ck(t+': no page error', pageErr.length===before, pageErr[before]);
}
for(const sp of SETPAGES){
  const before = pageErr.length;
  await p.evaluate(([sp])=>window.boot('sync', sp), [sp]); await p.waitForTimeout(300);
  const r = await p.evaluate(probe);
  ck('settings/'+sp+': something is drawn', r.len > 40, r.len);
  const m = r.text.match(RAW);
  ck('settings/'+sp+': no raw programming text', !m, m ? '...'+r.text.slice(Math.max(0,m.index-30), m.index+40)+'...' : undefined);
  ck('settings/'+sp+': no page error', pageErr.length===before, pageErr[before]);
}
/* A FAILED REQUEST SAYS ONE PLAIN SENTENCE, whatever the browser called it. */
const words = await p.evaluate(()=> ['Failed to fetch','Load failed','NetworkError when attempting to fetch resource.','Network request failed'].map(m=> plainFail(new TypeError(m))).concat([plainFail(null), plainFail(new Error('Gist not found'))]));
ck("browser network errors become one plain sentence", words.slice(0,4).every(w=> /^No connection\. Your log is safe/.test(w)), words[0]);
ck("an empty error still says something", /Nothing was lost/.test(words[4]), words[4]);
ck("the service's own sentence is kept", words[5] === 'Gist not found', words[5]);

console.log('\n'+(bad?'BROKEN: '+bad:'all good'));
await b.close(); srv.close(); process.exit(bad?1:0);
