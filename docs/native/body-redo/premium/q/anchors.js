/* node anchors.js: measures each muscle group's box per view (viewBox units, clip applied) into anchors.json */
const fs = require('fs'); const D = __dirname; const F = JSON.parse(fs.readFileSync(D + '/../../variations/figure.json'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const out = await p.evaluate((F) => {
    const NS = 'http://www.w3.org/2000/svg', res = { front: {}, back: {} };
    for (const view of ['front', 'back']) {
      const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', F.MM_VIEW[view]); document.body.appendChild(svg);
      for (const [k, r] of Object.entries(F.MM_REGIONS)) {
        const ps = r[view] || []; if (!ps.length || k === 'tibialis') continue;
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (const d of ps) { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); svg.appendChild(e); const bb = e.getBBox(); x0 = Math.min(x0, bb.x); y0 = Math.min(y0, bb.y); x1 = Math.max(x1, bb.x + bb.width); y1 = Math.max(y1, bb.y + bb.height) }
        const cl = F.MM_CLIP[k] && F.MM_CLIP[k][view];
        if (cl) { let a = 1e9, bq = 1e9, c = -1e9, d = -1e9; for (const q of cl) { a = Math.min(a, q[0]); bq = Math.min(bq, q[1]); c = Math.max(c, q[0] + q[2]); d = Math.max(d, q[1] + q[3]) } x0 = Math.max(x0, a); y0 = Math.max(y0, bq); x1 = Math.min(x1, c); y1 = Math.min(y1, d) }
        const g = F.RG[k], o = res[view][g] || (res[view][g] = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, parts: {} });
        o.parts[k] = [x0, y0, x1, y1].map(v => Math.round(v));
        o.x0 = Math.min(o.x0, x0); o.y0 = Math.min(o.y0, y0); o.x1 = Math.max(o.x1, x1); o.y1 = Math.max(o.y1, y1);
      }
    }
    for (const v in res) for (const g in res[v]) for (const k of ['x0', 'y0', 'x1', 'y1']) res[v][g][k] = Math.round(res[v][g][k]);
    return res;
  }, F);
  fs.writeFileSync(D + '/anchors.json', JSON.stringify(out)); console.log(JSON.stringify(out).slice(0, 1500)); await b.close();
})();
