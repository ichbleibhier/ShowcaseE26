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
import { mkdirSync, writeFileSync } from 'node:fs';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', '.parity');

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
  page.on('requestfailed', r => {
    /* A media request cancelled because its element was removed reports as a failure.
       That is the loader doing its job - it tries mp4, then webm - and is not a fault.
       Anything else that fails is, so only the abort is forgiven. */
    const why = (r.failure() && r.failure().errorText) || '';
    if (why.includes('ERR_ABORTED')) return;
    errs.push('failed: ' + r.url().split('/').pop() + ' (' + why + ')');
  });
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

  /* Determinism, as the brief states it: the same t, twice, out of order, giving
     pixel-identical frames. Pixels, not markup - two documents can serialise their
     attributes in a different order and paint the same screen, and chasing that
     difference says nothing about the film.

     The reference is a page that has never seeked forward. Comparing two warmed seeks
     is not enough and quietly passed a real leak: once a later step had shown the
     Workout tab, it stayed in the nav for every seek after it, so both samples at the
     same t were equally wrong and matched each other. */
  const shotPNG = async (page, t) => {
    await page.evaluate(async tt => { window.seek(tt); await window.__adkitSettle(); }, t);
    return page.screenshot();
  };
  const fresh = await browser.newContext({ viewport: { width: 393, height: 852 },
    deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' });
  const fp = await fresh.newPage();
  await fp.goto('file://' + join(HERE, '..', 'screens', s.id, 'index.html'), { waitUntil: 'load' });
  await fp.waitForFunction(() => document.documentElement.getAttribute('data-adkit-ready') === '1',
    null, { timeout: 60000 });
  const PROBE_T = Math.min(2.2, s.duration);
  const coldPNG = await shotPNG(fp, PROBE_T);
  await fresh.close();

  await shot(s.duration); await shot(0.4);               // out of order, past every step
  const warmPNG = await shotPNG(page, PROBE_T);
  const pixelSame = coldPNG.equals(warmPNG);
  if (!pixelSame) {
    mkdirSync(OUT, { recursive: true });
    writeFileSync(join(OUT, s.id + '-cold.png'), coldPNG);
    writeFileSync(join(OUT, s.id + '-warm.png'), warmPNG);
  }
  const a1 = pixelSame, a2 = true;

  const ok = !dead.length && !leaked.length && !errs.length && pixelSame;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${s.id.padEnd(12)} steps ${steps.length}` +
    `  dead ${dead.length}  leaked ${leaked.length}  errors ${errs.length}` +
    `  seek ${pixelSame ? 'pixel-identical' : 'DIFFERS'}`);
  for (const d of dead) console.log('       dead step:', d);
  for (const e of [...new Set(errs)].slice(0, 3)) console.log('       error:', e.slice(0, 120));
  for (const l of [...new Set(leaked)].slice(0, 3)) console.log('       leaked:', l.slice(0, 120));
  await ctx.close();
}
await browser.close();
console.log(bad ? `\n${bad} of ${list.length} screens need work` : `\nall ${list.length} screens pass`);
