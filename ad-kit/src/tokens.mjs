/* tokens.json, read out of the running app rather than copied from the source.

   The brief says "taken from the code, not guessed", and reading the CSS text is still
   a kind of guess: half these values are custom properties defined in terms of other
   custom properties, several are overridden per screen, and the dark-glass tokens live
   in glass/tokens.css while the older ones live in index.html. The only place they are
   all resolved is a browser that has loaded the app.

   So this opens a built screen, reads every --custom-property off :root, resolves each
   to its computed value, and groups them. Anything the app does not define does not
   appear.
*/
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export async function buildTokens(KIT, REPO) {
  const page0 = join(KIT, 'screens', '01-today', 'index.html');
  if (!existsSync(page0)) { console.log('  tokens.json skipped (build the pages first)'); return; }

  const { chromium } = await import('../../tests/specs/_e26.mjs');
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3 });
  await ctx.route('**/*', r => {
    const u = r.request().url();
    return (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:'))
      ? r.continue() : r.abort();
  });
  const page = await ctx.newPage();
  await page.goto('file://' + page0, { waitUntil: 'load' });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-adkit-ready') === '1',
    null, { timeout: 60000 });

  const raw = await page.evaluate(() => {
    const root = document.documentElement;
    const cs = getComputedStyle(root);
    const names = new Set();
    for (const sheet of document.styleSheets) {
      let rules; try { rules = sheet.cssRules; } catch { continue; }
      for (const rule of rules) {
        if (!rule.style) continue;
        if (rule.selectorText && !/^(:root|html|body)\b/.test(rule.selectorText)) continue;
        for (const p of rule.style) if (p.startsWith('--')) names.add(p);
      }
    }
    const vars = {};
    for (const n of [...names].sort()) {
      const v = cs.getPropertyValue(n).trim();
      if (v) vars[n] = v;
    }

    /* A handful of facts that are not custom properties: what the body and the big
       numerals are actually set in, and the real radii of the shapes on screen. */
    const sample = (sel, props) => {
      const el = document.querySelector(sel); if (!el) return null;
      const s = getComputedStyle(el); const o = {};
      for (const p of props) o[p] = s[p];
      return o;
    };
    return {
      vars,
      body: sample('body', ['fontFamily', 'fontSize', 'backgroundColor', 'color']),
      hero: sample('.dg-hero .hero-word, .hero-word', ['fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight', 'color']),
      screenTitle: sample('.dg-top h1, .dg-top .dg-title, .dg-top', ['fontFamily', 'fontSize', 'fontWeight', 'color']),
      card: sample('.card, [data-today-extra] > .card', ['backgroundColor', 'borderColor', 'borderRadius', 'backdropFilter', 'boxShadow']),
      navBar: sample('body > nav', ['backgroundColor', 'borderRadius', 'backdropFilter', 'boxShadow', 'height']),
      startButton: sample('#startBtn', ['backgroundColor', 'color', 'borderRadius', 'fontSize', 'fontWeight', 'height']),
      fontsLoaded: [...document.fonts].map(f => f.family + ' ' + f.weight).filter((v, i, a) => a.indexOf(v) === i).sort(),
    };
  });
  await browser.close();

  /* group by what the value is, so the file is usable rather than one flat list */
  const isColor = v => /^(#|rgb|hsl|color\()/i.test(v);
  const isTime = v => /^[\d.]+m?s$/.test(v);
  const isEase = v => /^(cubic-bezier|steps|linear|ease)/.test(v);
  const isLen = v => /^-?[\d.]+(px|rem|em|%)$/.test(v);

  const out = { colors: {}, type: {}, radii: {}, spacing: {}, motion: { durations: {}, easings: {} },
                glass: {}, shadows: {}, other: {} };
  for (const [k, v] of Object.entries(raw.vars)) {
    if (/shadow/i.test(k)) out.shadows[k] = v;
    else if (/blur|glass|backdrop|film|frost/i.test(k) && !isColor(v)) out.glass[k] = v;
    else if (isColor(v)) out.colors[k] = v;
    else if (isTime(v)) out.motion.durations[k] = v;
    else if (isEase(v)) out.motion.easings[k] = v;
    else if (/radius|^--r(-|$)/.test(k)) out.radii[k] = v;
    else if (/font|^--fs-|track|leading/i.test(k)) out.type[k] = v;
    else if (/pad|gap|space|inset/i.test(k)) out.spacing[k] = v;
    else if (isLen(v)) out.spacing[k] = v;
    else out.other[k] = v;
  }

  const fonts = {
    families: {
      display: raw.vars['--disp'] || null,
      mono: raw.vars['--mono'] || null,
      sans: raw.vars['--sans'] || null,
      darkGlass: raw.vars['--e26-font'] || null,
    },
    files: {
      'IBM Plex Mono': { weights: [400, 500, 600, 700], licence: 'SIL OFL 1.1',
        source: 'https://github.com/IBM/plex', bundled: 'fonts/*.woff2 (latin + subsets, from Google Fonts)' },
      'IBM Plex Sans': { weights: [400, 500, 600], licence: 'SIL OFL 1.1',
        source: 'https://github.com/IBM/plex', bundled: 'fonts/*.woff2' },
      'Instrument Sans': { weights: '100–900 variable', licence: 'SIL OFL 1.1',
        source: 'https://fonts.google.com/specimen/Instrument+Sans',
        bundled: 'fonts/InstrumentSans.ttf (copied from assets/fonts/)' },
    },
    loadedInPage: raw.fontsLoaded,
  };

  writeFileSync(join(KIT, 'tokens.json'), JSON.stringify({
    note: 'Read from a built kit page with getComputedStyle on :root, so every value is '
        + 'the resolved one the browser uses. Not transcribed from the source.',
    appVersion: (readFileSync(join(REPO, 'index.html'), 'utf8').match(/const APP_VERSION = "([^"]+)"/) || [])[1],
    viewport: { css: [393, 852], devicePixelRatio: 3, output: [1179, 2556] },
    fonts,
    measured: {
      body: raw.body, heroNumerals: raw.hero, screenTitle: raw.screenTitle,
      card: raw.card, tabBar: raw.navBar, primaryButton: raw.startButton,
    },
    ...out,
  }, null, 1));
  const n = Object.values(out).reduce((a, g) => a + (g.durations ? Object.keys(g.durations).length + Object.keys(g.easings).length : Object.keys(g).length), 0);
  console.log(`  tokens.json  ${n} tokens`);
}
