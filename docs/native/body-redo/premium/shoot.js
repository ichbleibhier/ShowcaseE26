/* node shoot.js: renders P1.png, P1-top.png, P2.png, P3.png and compare.png (393 pt, 2x). Labels are burned in. */
const { chromium } = require('playwright'); const fs = require('fs'); const D = __dirname;
const band = l => `<div style="background:#FFD60A;color:#000;font:800 64px/88px Helvetica,Arial,sans-serif;text-align:center;height:88px;letter-spacing:2px">${l}</div>`;
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2 }); const p = await c.newPage();
  const raw = {};
  for (const k of [1, 2, 3]) {
    await p.goto('file://' + D + '/p' + k + '/index.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
    if (k === 1) await p.screenshot({ path: D + '/p1/top-raw.png' });
    await p.evaluate(() => document.body.classList.add('full'));
    raw[k] = D + '/p' + k + '/raw.png'; await p.screenshot({ path: raw[k], fullPage: true });

  }
  const lab = async (src, label, out) => { const q = await c.newPage(); fs.writeFileSync(D + '/_l.html', `<body style="margin:0;background:#000;width:393px">${band(label)}<img src="file://${src}" width=393 style="display:block"></body>`); await q.goto('file://' + D + '/_l.html'); await q.waitForTimeout(300); await q.screenshot({ path: out, fullPage: true }); await q.close() };
  for (const k of [1, 2, 3]) await lab(raw[k], 'P' + k, D + '/P' + k + '.png');
  await lab(D + '/p1/top-raw.png', 'P1-top', D + '/P1-top.png');
  const q = await c.newPage(); fs.writeFileSync(D + '/_s.html', `<body style="margin:0;background:#000;display:flex;gap:16px;padding:16px;width:max-content;align-items:flex-start">${[1, 2, 3].map(k => `<img src="file://${D}/P${k}.png" width=393>`).join('')}</body>`);
  await q.setViewportSize({ width: 3 * 409 + 16, height: 900 }); await q.goto('file://' + D + '/_s.html'); await q.waitForTimeout(400); await q.screenshot({ path: D + '/compare.png', fullPage: true });
  for (const f of ['_l.html', '_s.html']) fs.unlinkSync(D + '/' + f);
  for (const k of [1, 2, 3]) fs.unlinkSync(raw[k]); fs.unlinkSync(D + '/p1/top-raw.png');
  await b.close();
})();
