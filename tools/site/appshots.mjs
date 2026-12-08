/* Real screenshots of the web app for the launch site. Seeds the same sample data the
   specs use (forty sessions, a climbing bench), drives the tabs, writes PNGs to
   $OUT (default launch/img/app). Run: node tools/site/appshots.mjs */
import { chromium, APP_URL } from '../../tests/specs/_e26.mjs';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
const OUT = process.env.OUT || 'launch/img/app';
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2 })).newPage();
await p.route(/^https?:/, r => r.abort());
await p.addInitScript(() => { localStorage.clear();
  localStorage.setItem('e26.account', JSON.stringify({ id: 'E26-X', key: 'k'.repeat(32), name: 'Sam', createdAt: 1, cloud: false, ns: '' }));
  localStorage.setItem('e26.ns0', 'E26-X'); });
await p.goto(APP_URL, { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => typeof S !== 'undefined' && !!S, null, { timeout: 20000 });
import { readFileSync } from 'node:fs';
const FX = JSON.parse(readFileSync(new URL('../../tests/fixtures/state-2026-11-17.json', import.meta.url), 'utf8'));
await p.evaluate(fx => {
  document.getElementById('splash')?.remove(); OB = null; PF = null; hideModal();
  Object.keys(S).forEach(k => delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
  S.tourDone = true; S.active = null; S.introSeen = INTRO_GEN; S.seenNews = 'x'; migrate(); try { applySplit(); } catch (e) {}
  window.__clear = () => { ['preflight', 'aiFull'].forEach(id => document.getElementById(id)?.remove());
    document.body.classList.remove('ai-open', 'onboarding', 'pfl-open'); };
}, FX);
for (const tab of ['today', 'history', 'program', 'body', 'research']) {
  await p.evaluate(t => { TAB = t; render(); __clear(); window.scrollTo(0, 0); }, tab);
  await p.waitForTimeout(900);
  await p.screenshot({ path: path.join(OUT, tab + '.png') });
  console.log('shot', tab);
}
await b.close();
