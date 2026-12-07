/* THE TODAY LOCK, PROVED. Shoots Today (training day and rest day) from two builds with time
   frozen, every video paused at its first frame and every animation stopped, then reports the
   rows that differ. Everything above the tab bar's top edge must be identical.
   Run from the repo root:
     node docs/native/redesign/web3/todaylock.mjs <path-to-before-checkout>
   Writes docs/native/redesign/web3/lock-<before|after>-<screen>.png. */
import { chromium, REPO, appFile } from '../../../../tests/specs/_e26.mjs';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const BEFORE = resolve(process.argv[2] || '');
const OUT = join(REPO, 'docs/native/redesign/web3');
const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
const MIME = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json',
  '.webp':'image/webp', '.png':'image/png', '.mp4':'video/mp4', '.ttf':'font/ttf', '.woff2':'font/woff2',
  '.svg':'image/svg+xml', '.avif':'image/avif', '.webmanifest':'application/manifest+json' };
const serve = root=> new Promise(ok=>{
  const s = createServer(async (q, r)=>{
    const u = decodeURIComponent(q.url.split('?')[0]);
    const f = join(root, normalize(u === '/' ? '/index.html' : u));
    try{ const b = await readFile(f); r.writeHead(200, {'content-type': MIME[extname(f)] || 'application/octet-stream'}); r.end(b); }
    catch(e){ r.writeHead(404); r.end(); }
  });
  s.listen(0, ()=> ok(s));
});
const FROZEN = new Date('2026-12-07T13:00:00Z');
const b = await chromium.launch();
const shots = {};
for(const [phase, root] of [['before', BEFORE], ['after', REPO]]){
  const srv = await serve(root);
  for(const screen of ['today', 'today-rest']){
    const page = await b.newPage({viewport:{width:390, height:844}, deviceScaleFactor:1, isMobile:true, hasTouch:true});
    await page.clock.install({time: FROZEN});
    await page.addInitScript(()=>{ window.E26_NO_LIVE3D = true; localStorage.clear();
      localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'T',createdAt:1,cloud:false,ns:''}));
      localStorage.setItem('e26.ns0','E26-X'); });
    await page.goto('http://127.0.0.1:' + srv.address().port + '/');
    await page.clock.runFor(1500);
    await page.waitForFunction(()=> typeof S !== 'undefined' && !!S, null, {timeout:20000});
    await page.evaluate(([fx, rest])=>{
      const sp = document.getElementById('splash'); if(sp) sp.remove();
      try{ OB = null; }catch(e){} try{ PF = null; }catch(e){} try{ hideModal(); }catch(e){}
      ['preflight','aiFull'].forEach(id=>{ const el = document.getElementById(id); if(el) el.hidden = true; });
      document.body.classList.remove('ai-open','onboarding','pfl-open');
      Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
      S.tourDone = true; S.active = null; S.sleepAsked = todayStr();
      S.introSeen = (typeof INTRO_GEN === 'number') ? INTRO_GEN : 1;
      try{ S.seenNews = NEWS_FOR; }catch(e){}
      if(rest) S.restDays = [todayStr()];
      migrate(); try{ applySplit(); }catch(e){}
      TAB = 'today'; render(); try{ glassSync(); }catch(e){}
      document.querySelectorAll('#toasts .tst').forEach(el=> el.remove());
    }, [FX, screen === 'today-rest']);
    await page.clock.runFor(3000);
    await page.addStyleTag({content: '*,*::before,*::after{animation:none!important;transition:none!important}'});
    await page.evaluate(async ()=>{
      for(const v of document.querySelectorAll('video')){ try{ v.pause(); v.currentTime = 0; }catch(e){} }
      await new Promise(r=> requestAnimationFrame(()=> requestAnimationFrame(r)));
    });
    await page.waitForTimeout(600);
    const navTop = await page.evaluate(()=> Math.floor(document.querySelector('nav').getBoundingClientRect().top));
    const path = join(OUT, 'lock-' + phase + '-' + screen + '.png');
    await page.screenshot({path});
    shots[phase + screen] = {path, navTop};
    await page.close();
  }
  srv.close();
}
await b.close();
for(const screen of ['today', 'today-rest']){
  const a = shots['before' + screen], z = shots['after' + screen];
  const top = Math.min(a.navTop, z.navTop);
  const py = `
from PIL import Image, ImageChops
A=Image.open(${JSON.stringify(a.path)}).convert('RGB'); B=Image.open(${JSON.stringify(z.path)}).convert('RGB')
d=ImageChops.difference(A.crop((0,0,390,${top})),B.crop((0,0,390,${top}))).convert('L')
n=d.point(lambda v:255 if v>0 else 0).histogram()[255]
dd=ImageChops.difference(A,B).convert('L').point(lambda v:255 if v>0 else 0)
print(n, dd.getbbox())`;
  const out = execFileSync('python3', ['-c', py]).toString().trim().split(' ');
  console.log(screen + ': tab bar top at row ' + top + '; pixels differing above it: ' + out[0]
    + '; whole-frame difference box: ' + out.slice(1).join(' '));
}
