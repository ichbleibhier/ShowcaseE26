/* Does every scripted step actually do something?

   A step that misses its selector fails silently — set(undefined) returns, click() is
   never called — and the recording comes out as ten seconds of a still screen that
   looks fine frame by frame. Eyeballing 40 steps across 12 screens would not catch it.

   So this asks the only question that matters generically: did the screen change? For
   each step, seek to just before it and to just after, and compare the rendered markup.
   Identical markup means the step did nothing.

   It also reports leaked requests and console errors per screen, which is check 1 of
   the brief, and a determinism probe: the same t twice, out of order.

   Run: node ad-kit/src/verify-steps.mjs [screen-id ...]
*/
import { chromium } from '../../tests/specs/_e26.mjs';
import { SCREENS } from './scenarios.mjs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const HERE = dirname(fileURLToPath(import.meta.url));
const want = process.argv.slice(2);
const list = SCREENS.filter(s => !want.length || want.includes(s.id));
const browser = await chromium.launch();
let bad = 0;

for (const s of list) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 },
    deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' });
  const leaked = [];
  await ctx.route('**/*', r => {
    const u = r.request().url();
    if (/^(file|data|blob):/.test(u)) return r.continue();
    leaked.push(u); return r.abort();
  });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(String(e.message)));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('requestfailed', r => errs.push('failed: ' + r.url().split('/').pop()));
  await page.goto('file://' + join(HERE, '..', 'screens', s.id, 'index.html'), { waitUntil: 'load' });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-adkit-ready') === '1',
    null, { timeout: 60000 });

  const shot = async t => {
    await page.evaluate(tt => window.seek(tt), t);
    /* The whole body, not #app. The record book, the grade card and the plan builder
       are overlays that live outside the app container, so comparing #app alone reports
       every one of those steps as dead when they are working perfectly. */
    return createHash('sha1').update(await page.evaluate(() => {
      /* Form state is not in the markup. Setting input.value leaves the value
         attribute alone, so a step that types a weight into a set changes nothing
         innerHTML can see and reads as dead. */
      const fields = [...document.querySelectorAll('input,select,textarea')]
        .map(e => e.value + ':' + (e.checked ? 1 : 0)).join(',');
      return document.body.innerHTML + '|' + document.body.className + '|' + fields;
    })).digest('hex');
  };
  const steps = await page.evaluate(() => window.__adkitSteps);
  const dead = [];
  for (const st of steps) {
    if (st.at <= 0) continue;                       // the opening state changes nothing
    const before = await shot(Math.max(0, st.at - 0.05));
    const after = await shot(st.at + 0.35);
    if (before === after) dead.push(`${st.at}s "${st.label}"`);
  }

  /* determinism: the same t twice, with other seeks in between and out of order */
  const a1 = await shot(2.2); await shot(7.0); await shot(0.4);
  const a2 = await shot(2.2);

  const ok = !dead.length && !leaked.length && !errs.length && a1 === a2;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${s.id.padEnd(12)} steps ${steps.length}` +
    `  dead ${dead.length}  leaked ${leaked.length}  errors ${errs.length}` +
    `  seek ${a1 === a2 ? 'stable' : 'DIFFERS'}`);
  for (const d of dead) console.log('       dead step:', d);
  for (const e of [...new Set(errs)].slice(0, 3)) console.log('       error:', e.slice(0, 120));
  for (const l of [...new Set(leaked)].slice(0, 3)) console.log('       leaked:', l.slice(0, 120));
  await ctx.close();
}
await browser.close();
console.log(bad ? `\n${bad} of ${list.length} screens need work` : `\nall ${list.length} screens pass`);
