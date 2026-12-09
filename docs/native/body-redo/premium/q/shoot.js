/* node shoot.js: Q1-Q3 full pages, Qn-top first screens, compare.png (393 pt at 2x). Labels burned in. */
const { chromium } = require('playwright'); const fs = require('fs'); const D = __dirname;
const band = l => `<div style="background:#FFD60A;color:#000;font:800 56px/88px Helvetica,Arial,sans-serif;text-align:center;height:88px;letter-spacing:1px">${l}</div>`;
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2 }); const p = await c.newPage();
  const tmp = [];
  const lab = async (src, label, out) => { const q = await c.newPage(); fs.writeFileSync(D + '/_l.html', `<body style="margin:0;background:#000;width:393px">${band(label)}<img src="file://${src}" width=393 style="display:block"></body>`); await q.goto('file://' + D + '/_l.html'); await q.waitForTimeout(300); await q.screenshot({ path: out, fullPage: true }); await q.close() };
  for (const k of [1, 2, 3]) {
    await p.goto('file://' + D + '/q' + k + '/index.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
    const top = D + '/q' + k + '/top-raw.png', full = D + '/q' + k + '/raw.png'; tmp.push(top, full);
    await p.screenshot({ path: top });
    await p.evaluate(() => document.body.classList.add('full')); await p.screenshot({ path: full, fullPage: true });
    await lab(full, 'Q' + k, D + '/Q' + k + '.png'); await lab(top, 'Q' + k + '-top', D + '/Q' + k + '-top.png');
  }
  const q = await c.newPage(); fs.writeFileSync(D + '/_s.html', `<body style="margin:0;background:#000;display:flex;gap:16px;padding:16px;width:max-content;align-items:flex-start">${[1, 2, 3].map(k => `<img src="file://${D}/Q${k}.png" width=393>`).join('')}</body>`);
  await q.setViewportSize({ width: 3 * 409 + 16, height: 900 }); await q.goto('file://' + D + '/_s.html'); await q.waitForTimeout(400); await q.screenshot({ path: D + '/compare.png', fullPage: true });
  for (const f of ['/_l.html', '/_s.html']) fs.unlinkSync(D + f); for (const f of tmp) fs.unlinkSync(f);
  await b.close();
})();
