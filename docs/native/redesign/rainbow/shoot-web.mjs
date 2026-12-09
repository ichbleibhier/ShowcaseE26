/* Lane RB: web before/after at 393 wide, deviceScaleFactor 2: History, Settings, Workout.
   node docs/native/redesign/rainbow/shoot-web.mjs <path-to-before-checkout> */
import { chromium, REPO, appFile } from '../../../../tests/specs/_e26.mjs';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
const BEFORE = resolve(process.argv[2] || '');
const OUT = join(REPO, 'docs/native/redesign/rainbow');
const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));
const MIME = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.webp':'image/webp', '.png':'image/png', '.mp4':'video/mp4', '.ttf':'font/ttf', '.woff2':'font/woff2', '.svg':'image/svg+xml', '.avif':'image/avif' };
const serve = root=> new Promise(ok=>{ const s = createServer(async (q, r)=>{ const u = decodeURIComponent(q.url.split('?')[0]); const f = join(root, normalize(u === '/' ? '/index.html' : u));
  try{ const b = await readFile(f); r.writeHead(200, {'content-type': MIME[extname(f)] || 'application/octet-stream'}); r.end(b); }catch(e){ r.writeHead(404); r.end(); } }); s.listen(0, ()=> ok(s)); });
const b = await chromium.launch();
for(const [phase, root] of [['before', BEFORE], ['after', REPO]]){
  const srv = await serve(root);
  for(const screen of ['history', 'settings', 'workout']){
    const page = await b.newPage({viewport:{width:393, height:852}, deviceScaleFactor:2, isMobile:true, hasTouch:true});
    await page.clock.install({time: new Date('2026-12-07T13:00:00Z')});
    await page.addInitScript(()=>{ window.E26_NO_LIVE3D = true; localStorage.clear();
      localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'T',createdAt:1,cloud:false,ns:''})); localStorage.setItem('e26.ns0','E26-X'); });
    await page.goto('http://127.0.0.1:' + srv.address().port + '/');
    await page.clock.runFor(1500);
    await page.waitForFunction(()=> typeof S !== 'undefined' && !!S, null, {timeout:20000});
    await page.evaluate(([fx, screen])=>{
      document.getElementById('splash')?.remove();
      try{ OB = null; }catch(e){} try{ PF = null; }catch(e){} try{ hideModal(); }catch(e){}
      ['preflight','aiFull'].forEach(id=>{ const el = document.getElementById(id); if(el) el.hidden = true; });
      document.body.classList.remove('ai-open','onboarding','pfl-open');
      Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
      S.tourDone = true; S.active = null; S.onboarded = true; S.sleepAsked = todayStr(); S.introSeen = (typeof INTRO_GEN === 'number') ? INTRO_GEN : 1;
      try{ S.seenNews = NEWS_FOR; }catch(e){}
      migrate(); try{ applySplit(); }catch(e){}
      if(screen === 'workout'){ try{ startWorkout(); }catch(e){} }
      else if(screen === 'settings'){ TAB = 'today'; render(); try{ openSettings(); }catch(e){ TAB = 'settings'; } }
      else TAB = screen;
      render(); try{ glassSync(); }catch(e){}
    }, [FX, screen]);
    await page.clock.runFor(3000);
    await page.addStyleTag({content: '*,*::before,*::after{animation:none!important;transition:none!important}'});
    if(screen === 'workout'){
      for(const t of ['Good', 'Next', 'Start the workout']){ try{ await page.getByText(t, {exact: true}).first().click({timeout: 1500, force: true}); await page.clock.runFor(1500); }catch(e){} }
      await page.addStyleTag({content: '*,*::before,*::after{animation:none!important;transition:none!important}'});
    }
    await page.waitForTimeout(500);
    await page.screenshot({path: join(OUT, `web-${phase}-${screen}.png`)});
    await page.close();
  }
  srv.close();
}
await b.close();
