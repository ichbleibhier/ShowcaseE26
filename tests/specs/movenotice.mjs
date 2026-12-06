/* THE MOVE NOTICE AND CONTACT SUPPORT.

   Element 26 is moving to the App Store and Google Play. Every user is shown a full-screen
   notice at launch with (1) a button that downloads their data and (2) a support form that
   files a ticket through /report, which the admin center reads. The notice must come back
   until the data is saved, must not come back after it is, and "Remind me later" holds it
   off for the rest of the day.

   Settings -> Help and support has the same notice one tap away, and "Contact support"
   files a question as "other" — the account service turns any kind it does not know
   into "bug", so sending "help" would mislabel every question in the admin console.

   The account service is mocked here. Nothing is sent anywhere. */
import { chromium, APP_URL, appFile } from './_e26.mjs';
import { readFileSync } from 'node:fs';
const FX = JSON.parse(readFileSync(appFile('tests/fixtures/state-2026-11-17.json'), 'utf8'));

let bad = 0;
const ck = (what, ok, got)=>{ console.log((ok ? "  ok   " : "  BROKEN ") + what + (got === undefined ? "" : "  [" + got + "]")); if(!ok) bad++; };

const b = await chromium.launch();
const ctx = await b.newContext({viewport:{width:393, height:852}, acceptDownloads:true});
const p = await ctx.newPage();
const errs = []; p.on('pageerror', e=> errs.push(e.message));
const posted = [];
let status = 200;
await p.route(/^https?:/, r=>{
  const u = r.request().url();
  if(/\/report$/.test(u)){
    posted.push(r.request().postDataJSON());
    return r.fulfill({status, contentType:'application/json',
      headers:{'access-control-allow-origin':'*'}, body: status === 200 ? '{"ok":true}' : '{"error":"x"}'});
  }
  return r.abort();
});
await p.goto(APP_URL, {waitUntil:'domcontentloaded'});
await p.evaluate(()=>{ localStorage.clear();
  localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Fer',createdAt:1,cloud:true,ns:''}));
  localStorage.setItem('e26.ns0','E26-X'); });

const boot = async (force)=>{
  if(force) await p.addInitScript(()=>{
  /* THE PRE-RENDERED GLASS PATH. Live glass (D-016) is checked by live3d; this spec keeps
     guarding the layer that still ships wherever WebGL is missing. */
  window.E26_NO_LIVE3D = true; window.__E26_MOVE_TEST = true; });
  await p.goto(APP_URL, {waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=> typeof S !== 'undefined' && !!S);
  await p.evaluate(fx=>{
    const sp = document.getElementById('splash'); if(sp) sp.remove();
    try{ OB = null; }catch(e){} try{ PF = null; }catch(e){}
    ['preflight','aiFull'].forEach(id=>{ const el = document.getElementById(id); if(el) el.remove(); });
    document.body.classList.remove('ai-open','onboarding','pfl-open');
    Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
    S.tourDone = true; S.active = null; S.introSeen = typeof INTRO_GEN === 'number' ? INTRO_GEN : 1;
    migrate(); try{ applySplit(); }catch(e){} TAB = 'today'; render();
  }, FX);
};
const open = ()=> p.evaluate(()=> MOVE_OPEN && !!document.querySelector('#app [data-dg-screen="move"]'));

// 1. Under automation without the flag it stays shut — the suite's other specs rely on it.
await boot(false);
await p.waitForTimeout(4500);
ck("CONTROL: not opened under automation without the test flag", !(await open()));

// 2. With the flag it opens by itself at launch.
await boot(true);
await p.waitForFunction(()=> !!document.querySelector('#app [data-dg-screen="move"]'), null, {timeout:15000}).catch(()=>{});
ck("opens by itself at launch", await open());
const txt = await p.evaluate(()=> document.querySelector('#app [data-dg-screen="move"]').innerText);
ck("says App Store and Google Play", /App Store/.test(txt) && /Google Play/.test(txt));
ck("says the web version is being switched off", /switched off/.test(txt));
ck("names the date to download by", /Download your data by\s+\w+day \d+ December/i.test(txt), txt.slice(0,200).replace(/\n/g," / "));
ck("it is a glass screen: the move scene is mounted", await p.evaluate(()=> GLASS_AT === 'move' && !!document.querySelector('#stage .glass-layer .glass')));
ck("with the oversized word", await p.evaluate(()=> (document.querySelector('[data-dg-screen="move"] .hero-word')||{}).textContent === 'moving.'));
ck("and the tab bar out of the way", await p.evaluate(()=> getComputedStyle(document.querySelector('nav')).display === 'none'));
ck("has a download button and a support form",
   await p.evaluate(()=> !!document.querySelector('#mvSave') && !!document.querySelector('#mvText') && !!document.querySelector('#mvSend')));

// 3. The support form files a ticket.
await p.click('[data-mvtopic="1"]');
await p.fill('#mvText', 'Will my history come with me to the new app?');
await p.click('#mvSend');
await p.waitForTimeout(800);
const t = posted[posted.length - 1] || {};
ck("a ticket is posted to /report", posted.length === 1, posted.length);
ck("filed as 'other' so the admin center does not call it a bug", t.kind === 'other', t.kind);
ck("tagged as a move ticket with its topic", /^\[Moving · The new app\] Will my history/.test(t.text || ''), (t.text||'').slice(0,40));
ck("no workouts in the ticket", !('sessions' in t) && !/Bench|Squat/.test(JSON.stringify(t.diag || {})));
ck("says it was sent", /Sent\./.test(await p.evaluate(()=> document.querySelector('#app [data-dg-screen="move"]').innerText)));

// 4. A failure says why and keeps the message queued.
status = 500;
await p.fill('#mvText', 'Second message that will fail');
await p.click('#mvSend');
await p.waitForTimeout(800);
ck("a failed send explains itself", await p.evaluate(()=> !!document.querySelector('#app [data-dg-screen="move"] .sync-warn')));
ck("and is kept to retry", await p.evaluate(()=> JSON.stringify(reportQueue()).includes('Second message')));
status = 200;

// 5. Download.
const [dl] = await Promise.all([p.waitForEvent('download', {timeout:5000}).catch(()=> null), p.click('#mvSave')]);
ck("download button downloads the backup", !!dl && /^element26-.*\.json$/.test(dl.suggestedFilename()), dl && dl.suggestedFilename());
let sessions = -1;
if(dl){ try{ const j = JSON.parse(readFileSync(await dl.path(), 'utf8')); sessions = (j.sessions || (j.state && j.state.sessions) || []).length; }catch(e){} }
ck("the file holds every session", sessions === FX.sessions.length, sessions);
ck("and is remembered", await p.evaluate(()=> !!moveState().saved));

// 6. Once saved it does not open again by itself.
await p.click('#mvLater');
await boot(true);
await p.waitForTimeout(4500);
ck("does not reopen after the data is saved", !(await open()));

// 7. "Remind me later" holds it for today.
await p.evaluate(()=> localStorage.removeItem('e26.moveNotice'));
await boot(true);
await p.waitForFunction(()=> !!document.querySelector('#app [data-dg-screen="move"]'), null, {timeout:15000}).catch(()=>{});
await p.click('#mvLater');
ck("remind me later closes it", !(await open()));
ck("and gives the tab bar back", await p.evaluate(()=> getComputedStyle(document.querySelector('nav')).display !== 'none'));
await boot(true);
await p.waitForTimeout(4500);
ck("and it stays closed for the rest of today", !(await open()));

// 8. Settings -> Help and support: the notice and Contact support.
await p.evaluate(()=>{ TAB = 'sync'; SET_PAGE = 'help'; render(); });
await p.waitForTimeout(400);
ck("Help has the announcement", await p.evaluate(()=> !!document.querySelector('#moveOpen')));
await p.click('#moveOpen');
ck("which opens it", await open());
await p.evaluate(()=> closeMoveNotice(false));
await p.evaluate(()=>{ TAB = 'sync'; SET_PAGE = 'help'; render(); });
await p.waitForTimeout(300);
await p.click('#repOpen');
await p.waitForTimeout(300);
const sheet = await p.evaluate(()=> document.getElementById('modal').innerText);
ck("Contact support opens on 'I need help'", /Contact support/.test(sheet) && /How can we help\?/.test(sheet));
await p.fill('#repText', 'How do I change my rest timer?');
const before = posted.length;
await p.click('#repSend');
await p.waitForTimeout(800);
const q = posted[posted.length - 1] || {};
ck("a question is filed as 'other'", posted.length > before && q.kind === 'other', q.kind);
await p.click('#repOpen').catch(()=>{});
await p.waitForTimeout(300);
await p.click('[data-repkind="bug"]');
ck("'Something's broken' asks what happened", /What happened\?/.test(await p.evaluate(()=> document.getElementById('modal').innerText)));
await p.fill('#repText', 'The grade screen came up blank');
await p.click('#repSend');
await p.waitForTimeout(800);
ck("and is filed as a bug", (posted[posted.length - 1] || {}).kind === 'bug');

ck("no page errors", errs.length === 0, errs.join(' | '));
await b.close();
console.log(bad ? "BROKEN: " + bad : "all good");
process.exit(bad ? 1 : 0);
