/* Body tab, round Q: three restructured concepts where the muscle map and the data are one visual.
   node anchors.js (once, measures muscle boxes) && node build.js && node shoot.js
   Q1 anatomy callouts: big front and back figures, every number tied to its muscle by a leader line, sets as ticks.
   Q2 muscle dial: the hero ring's ticks are the 19 muscles (bar length = recovered); the map below carries the same colours and tags on the muscles.
   Q3 one split figure: front half and back half join at the spine; each muscle fills like a battery to its recovered level.
   Data: ../../variations/r5/data.json (tools/body-redo/data.mjs on the 2026-11-17 fixture) + the fixture bodyLog. Tokens: mobile/src/ui/theme.ts E. */
const fs = require('fs'); const D = __dirname;
const F = JSON.parse(fs.readFileSync(D + '/../../variations/figure.json'));
const DATA = JSON.parse(fs.readFileSync(D + '/../../variations/r5/data.json'));
const A = JSON.parse(fs.readFileSync(D + '/anchors.json'));

/* ---------- numbers ---------- */
const REC = DATA.rec, SETS = Object.fromEntries(Object.entries(DATA.sets).map(([k, v]) => [k, Math.round(v)]));
const NAME = { chest: 'chest', delts_front: 'front shoulders', delts_side: 'side shoulders', delts_rear: 'rear shoulders', biceps: 'biceps', triceps: 'triceps', forearms: 'forearms', traps: 'traps', upper_back: 'upper back', lats: 'lats', lower_back: 'lower back', abs: 'abs', obliques: 'obliques', glutes: 'glutes', quads: 'quads', hams: 'hamstrings', calves: 'calves', adductors: 'inner thighs', neck: 'neck' };
const state = g => REC[g] >= 85 ? 'ready' : REC[g] >= 50 ? 'mid' : 'rest';
const GROUPS = Object.keys(REC);
const COUNT = s => GROUPS.filter(g => state(g) === s).length;             // 8 / 6 / 5
const TIRED = DATA.totals.fat, FAT7 = DATA.trends.map(t => t.fat), SETS7 = DATA.trends.map(t => t.sets);
const DAYS = ['wed', 'thu', 'fri', 'sat', 'sun', 'mon', 'tue'];
const WT = [137.6, 139.6, 139.8]; const WT_ALL = [['sep 17', 138], ['sep 24', 137.6], ['oct 6', 139.6], ['oct 17', 139.8]];
const NEXT = 'pull b', TRAIN = ['upper_back', 'delts_rear', 'biceps'];

/* ---------- tokens ---------- */
const C = { bg: '#0A0A0A', ink: '#EBE6DC', ink2: '#BDB7AC', ink3: '#8C877E', hair: '#262421', green: '#9FD8B8', mid: '#62786C', rest: '#4A4641', none: '#1E1C1A', track: '#22201E' };
const SC = { ready: C.green, mid: C.mid, rest: C.rest };
const WORD = { ready: 'ready', mid: 'recovering', rest: 'needs rest' };
const FONTS = '../../../../../../assets/fonts/';
const css = `
@font-face{font-family:'Inter Display';src:url(${FONTS}InterDisplay-Bold.woff2) format('woff2');font-weight:700}
@font-face{font-family:'Inter Display';src:url(${FONTS}InterDisplay-ExtraBold.woff2) format('woff2');font-weight:800}
@font-face{font-family:'Instrument Sans';src:url(${FONTS}InstrumentSans.ttf) format('truetype');font-weight:400 700}
:root{--bg:${C.bg};--ink:${C.ink};--ink2:${C.ink2};--ink3:${C.ink3};--hair:${C.hair};--green:${C.green};
--prism:linear-gradient(105deg,#ff4f4f 0%,#ffb13b 22%,#ffe86b 40%,#5fe0ff 66%,#6f7dff 86%,#c86bff 100%)}
*{box-sizing:border-box;margin:0;padding:0}
html{background:var(--bg)}
body{width:393px;background:var(--bg);color:var(--ink);font:400 15px/20px 'Instrument Sans',system-ui,sans-serif;-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums;font-feature-settings:"tnum" 1}
svg text{font-family:'Instrument Sans';font-variant-numeric:tabular-nums}
svg .num{font-family:'Inter Display';font-weight:700}
/* type scale 56 / 34 / 22 / 17 / 15 / 13 / 11 */
.d56{font:700 56px/56px 'Inter Display';letter-spacing:-.045em}
.d34{font:800 34px/40px 'Inter Display';letter-spacing:-.04em}
.n34{font:700 34px/40px 'Inter Display';letter-spacing:-.035em}
.d22{font:800 22px/28px 'Inter Display';letter-spacing:-.03em}
.n22{font:700 22px/28px 'Inter Display';letter-spacing:-.02em}
.t17{font:600 17px/24px 'Instrument Sans'}
.t15{font:400 15px/20px 'Instrument Sans'}
.t13{font:500 13px/16px 'Instrument Sans'}
.t11{font:500 11px/16px 'Instrument Sans'}
.i2{color:var(--ink2)}.i3{color:var(--ink3)}.g{color:var(--green)}
.sb{position:fixed;top:0;left:0;right:0;height:54px;z-index:9;display:flex;justify-content:space-between;align-items:center;padding:8px 32px 0;font:600 17px 'Instrument Sans';background:linear-gradient(var(--bg) 70%,rgba(10,10,10,0))}
.sb i{display:block;width:26px;height:12px;border:1.5px solid var(--ink3);border-radius:4px;position:relative}.sb i:after{content:"";position:absolute;inset:1.5px 6px 1.5px 1.5px;background:var(--ink);border-radius:1px}
.page{padding:54px 24px 144px}
.hd{display:flex;justify-content:space-between;align-items:baseline;padding-top:8px;height:48px}
.sec{margin-top:56px}
.sh{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:24px}
.btn{display:flex;align-items:center;justify-content:center;height:56px;border-radius:28px;border:1.5px solid transparent;background:linear-gradient(var(--ink),var(--ink)) padding-box,var(--prism) border-box;color:var(--bg);font:600 17px 'Instrument Sans'}
.pill{display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 14px 0 12px;border-radius:16px;background:rgba(159,216,184,.10);box-shadow:inset 0 0 0 1px rgba(159,216,184,.28);font:500 13px/16px 'Instrument Sans';color:var(--ink);white-space:nowrap}
.pill i{width:8px;height:8px;border-radius:4px;background:var(--green)}
.bleed{margin:0 -24px}
/* the real dock: solid base (kit.tsx dock-base, editorial rgba(18,17,16,1)) under the glass tint, hairline edge */
.dock{position:fixed;left:16px;right:16px;bottom:34px;height:66px;border-radius:33px;padding:6px;display:flex;z-index:9;background:#121110;box-shadow:inset 0 0 0 .5px rgba(235,230,220,.16),0 14px 40px rgba(0,0,0,.55)}
.dock b{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:27px;font:500 11px/13px 'Instrument Sans';color:var(--ink2)}
.dock b.on{background:var(--ink);color:var(--bg);font-weight:600}
body.full{position:relative}body.full .dock,body.full .home{position:absolute}
.home{position:fixed;bottom:8px;left:50%;margin-left:-67px;width:134px;height:5px;border-radius:3px;background:var(--ink);z-index:10}
`;
const ICON = { today: '<path d="M13 3 6.4 13h4.6L9.3 21l8.3-11h-4.6L13 3Z"/>', history: '<circle cx="12" cy="12" r="8.2"/><path d="M12 8v4l3.3 2.2"/>', body: '<path d="M3 12h3.4l1.8-5.2 3 10.4 2-8.6 1.3 3.4H21"/>', plan: '<path d="M8 7h12M4 7h.01M8 12h12M4 12h.01M8 17h9M4 17h.01"/>', research: '<path d="M9.5 3h5M10 3v5.2L5.2 17.4A2 2 0 0 0 7 20.4h10a2 2 0 0 0 1.8-3L14 8.2V3"/><path d="M7.4 14h9.2"/>' };
const dock = `<nav class="dock">${Object.keys(ICON).map(k => `<b class="${k === 'body' ? 'on' : ''}"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>${k}</b>`).join('')}</nav><div class="home"></div>`;

/* ---------- the figure ---------- */
const VB = { front: [0, 95, 727, 1280], back: [718, 95, 727, 1280] };
const P = l => l.map(d => `<path d="${d}"/>`).join('');
/* raw figure layers in viewBox units. mode 'flat' = state colour; 'level' = each muscle filled from the bottom to its recovered %. */
function layers(view, uid, mode = 'flat', o = {}) {
  const all = Object.values(F.MM_REGIONS).map(r => r[view] || []).flat().concat(F.MM_INERT[view]);
  let s = `<g fill="${C.none}" stroke="${C.none}" stroke-width="10" stroke-linejoin="round">${P(all)}</g><g fill="#24221F" stroke="rgba(235,230,220,.14)" stroke-width="2.5">${P(F.MM_INERT[view])}</g>`;
  let defs = '';
  for (const [k, r] of Object.entries(F.MM_REGIONS)) {
    const p = r[view] || []; if (!p.length || k === 'tibialis') continue;
    const g = F.RG[k]; let inner = P(p); const cl = F.MM_CLIP[k] && F.MM_CLIP[k][view];
    if (cl) { const id = 'c' + k + uid; defs += `<clipPath id="${id}">${cl.map(q => `<rect x="${q[0]}" y="${q[1]}" width="${q[2]}" height="${q[3]}"/>`).join('')}</clipPath>`; inner = `<g clip-path="url(#${id})">${inner}</g>` }
    if (!SETS[g]) { s += `<g fill="${C.track}" stroke="rgba(10,10,10,.6)" stroke-width="2.5">${inner}</g>`; continue }
    let col = SC[state(g)]; if (o.focus && !o.focus.includes(g)) col = '#2E2B28';
    if (mode === 'level') {
      const b = A[view][g], h = (b.y1 - b.y0) * REC[g] / 100, lid = 'l' + g + uid, mid = 'm' + k + uid;
      if (!defs.includes(`id="${lid}"`)) defs += `<clipPath id="${lid}"><rect x="${b.x0 - 4}" y="${b.y1 - h}" width="${b.x1 - b.x0 + 8}" height="${h + 4}"/></clipPath>`;
      defs += `<clipPath id="${mid}">${P(p)}</clipPath>`;
      s += `<g fill="#2E2B28" stroke="rgba(235,230,220,.16)" stroke-width="2.5" stroke-linejoin="round">${inner}</g><g clip-path="url(#${lid})" fill="${col}" stroke="rgba(10,10,10,.55)" stroke-width="2.5">${inner}</g>`;
      if (REC[g] < 100) s += `<g clip-path="url(#${mid})"><rect x="${b.x0 - 4}" y="${b.y1 - h - 3}" width="${b.x1 - b.x0 + 8}" height="6" fill="${C.ink}" opacity=".85"/></g>`;
    } else s += `<g fill="${col}" stroke="rgba(10,10,10,.55)" stroke-width="2.5" stroke-linejoin="round">${inner}</g>`;
  }
  return `<defs>${defs}</defs>` + s;
}
const fig = (view, w, uid, mode, o) => `<svg viewBox="${VB[view].join(' ')}" width="${w}" height="${Math.round(w * 1280 / 727)}" style="display:block">${layers(view, uid, mode, o)}</svg>`;
/* a point on a muscle, in px of a figure drawn w wide: side L/R picks one of the pair, f how far in from that edge */
function anchor(view, g, w, side = 'L', f = .22, fy = .5) {
  const b = A[view][g], s = w / 727, wd = b.x1 - b.x0;
  const x = side === 'C' ? (b.x0 + b.x1) / 2 : side === 'L' ? b.x0 + f * wd : b.x1 - f * wd;
  return [(x - VB[view][0]) * s, (b.y0 + fy * (b.y1 - b.y0) - 95) * s];
}

/* ---------- shared pieces ---------- */
function tickRing(cx, cy) {
  const ON = Math.round(.63 * 60);
  return [...Array(60)].map((_, i) => {
    const a = i / 60 * 2 * Math.PI - Math.PI / 2, maj = i % 5 === 0, r1 = maj ? 132 : 136, r2 = 148;
    return `<line x1="${(cx + r1 * Math.cos(a)).toFixed(2)}" y1="${(cy + r1 * Math.sin(a)).toFixed(2)}" x2="${(cx + r2 * Math.cos(a)).toFixed(2)}" y2="${(cy + r2 * Math.sin(a)).toFixed(2)}" stroke="${i < ON ? C.ink : '#2A2825'}" stroke-width="${maj ? 2.5 : 2}" stroke-linecap="round"/>`
  }).join('');
}
const knot = (cx, cy, sz = 180) => `<img src="../../obj/g06-vibrant.png" width="${sz}" height="${sz}" style="position:absolute;left:${cx - sz / 2}px;top:${cy - sz / 2}px">`;
const heroText = (line = 'recovered · take it easy today') => `<div style="text-align:center;margin-top:24px"><div class="d56">63%</div><div class="t15 i2" style="margin-top:8px">${line}</div></div><div class="btn" style="margin-top:32px">plan an easier workout</div>`;
const heroRing = () => `<div style="position:relative;height:320px;margin-top:16px"><svg width="345" height="320" style="position:absolute;inset:0">${tickRing(172.5, 160)}</svg>${knot(172.5, 160)}</div>${heroText()}`;

function gauge(v, max, num, label, sub, accent, size = 96) {
  const r = size / 2 - 4, L = 2 * Math.PI * r * .75, a = L * Math.min(v / max, 1);
  return `<div style="width:${size}px"><div style="position:relative;width:${size}px;height:${size}px"><svg width="${size}" height="${size}" style="transform:rotate(135deg)"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#1F1D1B" stroke-width="6" stroke-linecap="round" stroke-dasharray="${L} 999"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${accent ? C.green : C.ink}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${a} 999"/></svg>
  <div class="n34" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding-bottom:4px">${num}</div><div class="t11 i3" style="position:absolute;left:0;right:0;bottom:0;text-align:center">${sub}</div></div><div class="t13" style="margin-top:8px;text-align:center">${label}</div></div>`;
}
const gauges = () => `<div style="display:flex;justify-content:space-between;padding:0 4px">${gauge(TIRED, 100, TIRED, 'tiredness', 'of 100')}${gauge(COUNT('ready'), 19, COUNT('ready'), 'muscles ready', 'of 19', true)}${gauge(2, 6, 2, 'workouts', 'of 6')}</div>`;
const key = (extra = '') => `<div class="t13 i2" style="display:flex;gap:16px;flex-wrap:wrap">${['ready', 'mid', 'rest'].map(s => `<span style="display:inline-flex;align-items:center;gap:8px"><i style="width:8px;height:8px;border-radius:4px;background:${SC[s]}"></i>${WORD[s]}</span>`).join('')}${extra}</div>`;
const head = (t, meta) => `<div class="sh"><h2 class="d22">${t}</h2>${meta ? `<span class="t13 i3">${meta}</span>` : ''}</div>`;

/* edge-to-edge line chart, grid labelled on the left, one highlighted last point */
function chart(vals, { w = 393, h = 160, lo, hi, grid, xl, hiLab }) {
  const L = 24, R = w - 24, T = 24, B = h - 32;
  const X = i => L + i * (R - L) / (vals.length - 1), Y = v => B - (v - lo) / (hi - lo) * (B - T);
  const pts = vals.map((v, i) => [X(i), Y(v)]);
  let d = `M${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], m = (a[0] + b[0]) / 2; d += ` C${m} ${a[1]} ${m} ${b[1]} ${b[0]} ${b[1]}` }
  const last = pts[pts.length - 1];
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;overflow:visible">
  ${grid.map(gv => `<line x1="0" x2="${w}" y1="${Y(gv)}" y2="${Y(gv)}" stroke="${C.hair}"/><text x="24" y="${Y(gv) - 6}" fill="${C.ink3}" font-size="11" font-weight="500">${gv}</text>`).join('')}
  <path d="${d}" fill="none" stroke="${C.ink2}" stroke-width="2" stroke-linecap="round"/>
  ${pts.slice(0, -1).map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="${C.bg}" stroke="${C.ink3}" stroke-width="1.5"/>`).join('')}
  <line x1="${last[0]}" x2="${last[0]}" y1="${last[1]}" y2="${B}" stroke="${C.ink3}" stroke-dasharray="2 3"/>
  <circle cx="${last[0]}" cy="${last[1]}" r="8" fill="${C.bg}"/><circle cx="${last[0]}" cy="${last[1]}" r="5" fill="${C.ink}"/>
  <text x="${last[0] - 12}" y="${last[1] - 12}" text-anchor="end" fill="${C.ink}" font-size="13" font-weight="600">${hiLab}</text>
  ${xl.map(([i, t]) => `<text x="${X(i)}" y="${h - 8}" text-anchor="${i === 0 ? 'start' : i === vals.length - 1 ? 'end' : 'middle'}" fill="${i === vals.length - 1 ? C.ink2 : C.ink3}" font-size="11" font-weight="500">${t}</text>`).join('')}</svg>`;
}
const tiredChart = () => `<div class="t13 i3">tiredness</div><div style="display:flex;align-items:baseline;gap:8px;margin-top:4px"><span class="n34">${TIRED}</span><span class="t15 i2">of 100 · low</span></div>
  <div class="bleed" style="margin-top:8px">${chart(FAT7, { h: 144, lo: 0, hi: 20, grid: [0, 10, 20], xl: DAYS.map((d, i) => [i, i === 6 ? 'today' : d]), hiLab: 'today ' + TIRED })}</div>`;
const weightChart = () => `<div class="t13 i3">weight</div><div style="display:flex;align-items:baseline;gap:8px;margin-top:4px"><span class="n34">139.8</span><span class="t15 i2">lb · up 1.8 since sep 17</span></div>
  <div class="bleed" style="margin-top:8px">${chart(WT_ALL.map(x => x[1]), { lo: 137, hi: 141, grid: [138, 140], xl: [[0, 'sep 17'], [3, 'oct 17']], hiLab: '139.8' })}</div>`;
const trainNext = (size = 'd34') => `<div class="t13 i3">${NEXT} is next</div><div class="${size}" style="margin-top:8px">your back and biceps<br>are ready</div>
  <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:24px">${TRAIN.map(g => `<span class="pill"><i></i>${NAME[g]}</span>`).join('')}</div>`;
const page = (id, inner, hero = heroRing()) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=393"><title>Body ${id}</title><style>${css}</style></head><body>
<div class="sb"><span>9:44</span><i></i></div><main class="page"><div class="hd"><h1 class="d34">body</h1><span class="t13 i2">${NEXT} next</span></div>${hero}${inner}</main>${dock}</body></html>`;

/* ================= Q1: anatomy callouts ================= */
/* sets as ticks: one 2 pt tick per set */
const ticks = (n, w = 72, color = C.ink3) => `<svg width="${w}" height="8" style="display:block">${[...Array(n)].map((_, i) => `<rect x="${i * 3.5}" y="0" width="2" height="8" rx="1" fill="${color}"/>`).join('')}</svg>`;
function callouts(view, w, left, right, uid) {
  const H = Math.round(w * 1280 / 727), CW = 345, fx = (CW - w) / 2, LH = 64;
  let html = `<div style="position:relative;height:${H}px"><div style="position:absolute;left:${fx}px;top:0">${fig(view, w, uid)}</div>`;
  let lines = '';
  const place = (list, side) => {
    let prev = -1e9;
    for (const [g, as, f, fy] of list) {
      const [ax, ay] = anchor(view, g, w, as, f, fy); const X = fx + ax;
      let y = Math.max(ay - 14, prev + LH); prev = y;
      const st = state(g), col = st === 'ready' ? C.green : C.ink;
      const lx = side === 'L' ? 0 : CW - 72;
      html += `<div style="position:absolute;left:${lx}px;top:${y}px;width:72px;text-align:${side === 'L' ? 'left' : 'right'}"><div class="n22" style="color:${col}">${REC[g]}<span class="t13" style="color:${col};margin-left:1px">%</span></div><div class="t11 i2" style="white-space:nowrap">${NAME[g]}</div><div style="margin-top:4px;display:flex;justify-content:${side === 'L' ? 'flex-start' : 'flex-end'}">${ticks(SETS[g], Math.max(SETS[g] * 3.5, 4), st === 'ready' ? C.green : C.ink3)}</div></div>`;
      const ex = side === 'L' ? 76 : CW - 76, ly = y + 14;
      const kx = side === 'L' ? Math.min(X - 12, fx + 8) : Math.max(X + 12, fx + w - 8);
      lines += `<path d="M${ex} ${ly} L${kx} ${ly} L${X} ${ay}" fill="none" stroke="rgba(235,230,220,.28)" stroke-width="1"/><circle cx="${X}" cy="${ay}" r="3.5" fill="${C.bg}" stroke="${C.ink}" stroke-width="1.5"/>`;
    }
  };
  place(left, 'L'); place(right, 'R');
  return html + `<svg width="${CW}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible">${lines}</svg></div>`;
}
const Q1 = `<div class="sec" style="margin-top:48px">${gauges()}</div>
<div class="sec">${head('muscles', COUNT('ready') + ' of 19 ready')}
 ${key(`<span style="display:inline-flex;align-items:center;gap:8px">${ticks(3, 10)}sets</span>`)}
 <div style="margin-top:32px">${callouts('front', 184, [['delts_front', 'L', .12, .5], ['chest', 'L', .3, .45], ['abs', 'C', 0, .55], ['quads', 'L', .2, .4]], [['delts_side', 'R', .04, .45], ['biceps', 'R', .1, .5], ['forearms', 'R', .12, .45], ['calves', 'R', .25, .35]], 'q1f')}</div>
 <div class="t11 i3" style="text-align:center;margin-top:8px">front</div>
 <div style="margin-top:40px">${callouts('back', 184, [['delts_rear', 'L', .1, .5], ['upper_back', 'L', .3, .5], ['lats', 'L', .18, .5], ['glutes', 'L', .25, .45], ['hams', 'L', .22, .4]], [['traps', 'R', .38, .3], ['triceps', 'R', .1, .55], ['lower_back', 'R', .35, .5], ['calves', 'R', .25, .35]], 'q1b')}</div>
 <div class="t11 i3" style="text-align:center;margin-top:8px">back</div></div>
<div class="sec">${trainNext()}</div>
<div class="sec">${head('trends')}${tiredChart()}<div style="height:40px"></div>${weightChart()}</div>`;

/* ================= Q2: the muscle dial ================= */
const DIAL = [['push', ['chest', 'delts_front', 'delts_side', 'triceps']], ['pull', ['lats', 'upper_back', 'delts_rear', 'biceps', 'traps', 'forearms']], ['legs', ['quads', 'hams', 'glutes', 'calves', 'adductors']], ['core', ['abs', 'obliques', 'lower_back', 'neck']]];
function dial(cx, cy) {
  const slots = DIAL.reduce((n, [, l]) => n + l.length, 0) + DIAL.length, step = 2 * Math.PI / slots;
  let a = -Math.PI / 2 + step / 2 - (DIAL[0][1].length + 1) * step / 2 + Math.PI / 4, s = '', labs = '';
  // start so the push group is centred on the upper-left diagonal
  a = -3 * Math.PI / 4 - (DIAL[0][1].length - 1) * step / 2;
  const r0 = 98, r1 = 136;
  for (const [gname, list] of DIAL) {
    const a0 = a;
    for (const g of list) {
      const c = Math.cos(a), sn = Math.sin(a), rr = r0 + (r1 - r0) * REC[g] / 100;
      s += `<line x1="${cx + r0 * c}" y1="${cy + r0 * sn}" x2="${cx + r1 * c}" y2="${cy + r1 * sn}" stroke="#1C1A18" stroke-width="6" stroke-linecap="round"/>`;
      s += `<line x1="${cx + r0 * c}" y1="${cy + r0 * sn}" x2="${cx + rr * c}" y2="${cy + rr * sn}" stroke="${SC[state(g)]}" stroke-width="6" stroke-linecap="round"/>`;
      a += step;
    }
    const am = (a0 + a - step) / 2, lr = 178, lx = cx + lr * Math.cos(am), ly = cy + lr * Math.sin(am);
    labs += `<text x="${lx}" y="${ly + 4}" text-anchor="${Math.cos(am) < 0 ? 'end' : 'start'}" fill="${C.ink2}" font-size="13" font-weight="500">${gname}</text>`;
    a += step;
  }
  const ON = Math.round(.63 * 60);
  for (let i = 0; i < 60; i++) { const t = i / 60 * 2 * Math.PI - Math.PI / 2, c = Math.cos(t), sn = Math.sin(t), r2 = i % 5 ? 156 : 160; s += `<line x1="${cx + 148 * c}" y1="${cy + 148 * sn}" x2="${cx + r2 * c}" y2="${cy + r2 * sn}" stroke="${i < ON ? C.ink : '#2A2825'}" stroke-width="2" stroke-linecap="round"/>` }
  return s + labs;
}
const heroDial = () => `<div style="position:relative;height:368px;margin-top:8px"><svg width="345" height="368" style="position:absolute;inset:0;overflow:visible">${dial(172.5, 184)}</svg>${knot(172.5, 184, 160)}</div>
 <div class="t11 i3" style="text-align:center;margin-top:0">inner bars: one per muscle, longer = more recovered</div>${heroText()}`;
/* tags drawn on the muscles */
function tagged(view, w, list, uid) {
  const H = Math.round(w * 1280 / 727);
  return `<div style="position:relative;width:${w}px;height:${H}px">${fig(view, w, uid)}${list.map(([g, sd, f, fy]) => { const [x, y] = anchor(view, g, w, sd, f, fy); const st = state(g); return `<span class="t11" style="position:absolute;left:${x}px;top:${y}px;transform:translate(-50%,-50%);height:20px;padding:0 6px;border-radius:10px;display:flex;align-items:center;background:${st === 'ready' ? C.green : '#0E0D0C'};color:${st === 'ready' ? C.bg : C.ink};box-shadow:0 0 0 1px ${st === 'ready' ? 'rgba(10,10,10,.4)' : 'rgba(235,230,220,.22)'};font-weight:600;white-space:nowrap">${REC[g]}</span>` }).join('')}</div>`;
}
const countRow = () => `<div style="display:flex;gap:8px">${['ready', 'mid', 'rest'].map(s => `<div style="flex:1"><div class="n34" style="color:${s === 'ready' ? C.green : C.ink}">${COUNT(s)}</div><div style="display:flex;gap:2px;margin-top:8px">${[...Array(COUNT(s))].map(() => `<i style="width:6px;height:16px;border-radius:3px;background:${SC[s]}"></i>`).join('')}</div><div class="t13 i2" style="margin-top:8px">${WORD[s]}</div></div>`).join('')}</div>`;
const Q2 = `<div class="sec" style="margin-top:48px">${gauges()}</div>
<div class="sec">${head('muscles', 'recovered %')}${key()}
 <div style="display:flex;justify-content:space-between;margin-top:40px">${tagged('front', 168, [['chest', 'L', .3, .45], ['delts_front', 'R', .1, .45], ['abs', 'C', 0, .5], ['biceps', 'L', .06, .55], ['quads', 'R', .2, .35], ['calves', 'L', .2, .35]], 'q2f')}${tagged('back', 168, [['delts_rear', 'L', .08, .5], ['traps', 'C', 0, .2], ['lats', 'R', .2, .5], ['triceps', 'R', .06, .5], ['glutes', 'L', .3, .45], ['hams', 'R', .25, .4]], 'q2b')}</div>
 <div class="t11 i3" style="display:flex;justify-content:space-around;margin-top:8px"><span>front</span><span>back</span></div></div>
<div class="sec">${trainNext()}</div>
<div class="sec">${head('trends')}${tiredChart()}<div style="height:40px"></div>${weightChart()}</div>`;

/* ================= Q3: one split figure, filled like batteries ================= */
function split(w, uid) {
  const H = Math.round(w * 1280 / 727), half = 363.5;
  return `<svg viewBox="0 95 727 1280" width="${w}" height="${H}" style="display:block"><defs><clipPath id="hl${uid}"><rect x="0" y="0" width="${half}" height="2000"/></clipPath><clipPath id="hr${uid}"><rect x="${718 + half}" y="0" width="${half}" height="2000"/></clipPath></defs>
  <g clip-path="url(#hl${uid})">${layers('front', uid + 'f', 'level')}</g><g transform="translate(-718 0)"><g clip-path="url(#hr${uid})">${layers('back', uid + 'b', 'level')}</g></g>
  <line x1="${half}" x2="${half}" y1="200" y2="1300" stroke="rgba(235,230,220,.18)" stroke-width="2" stroke-dasharray="6 10"/></svg>`;
}
function splitCallouts(w) {
  const H = Math.round(w * 1280 / 727), CW = 361, fx = (CW - w) / 2;
  const L = [['delts_front', 'front', 'L', .1, .5], ['chest', 'front', 'L', .3, .45], ['abs', 'front', 'L', .3, .5], ['quads', 'front', 'L', .2, .45], ['calves', 'front', 'L', .25, .35]];
  const R = [['delts_rear', 'back', 'R', .1, .5], ['triceps', 'back', 'R', .06, .55], ['lats', 'back', 'R', .2, .5], ['glutes', 'back', 'R', .25, .45], ['hams', 'back', 'R', .22, .4]];
  let html = '', lines = '';
  for (const [list, side] of [[L, 'L'], [R, 'R']]) {
    let prev = -1e9;
    for (const [g, view, sd, f, fy] of list) {
      let [ax, ay] = anchor(view, g, w, sd, f, fy); const X = fx + ax;
      const y = Math.max(ay - 14, prev + 60); prev = y; const st = state(g), col = st === 'ready' ? C.green : C.ink;
      html += `<div style="position:absolute;${side === 'L' ? 'left:0' : 'right:0'};top:${y}px;text-align:${side === 'L' ? 'left' : 'right'}"><div class="n22" style="color:${col}">${REC[g]}<span class="t13">%</span></div><div class="t11 i2" style="white-space:nowrap">${NAME[g]}</div></div>`;
      const ex = side === 'L' ? 64 : CW - 64, ly = y + 14;
      lines += `<path d="M${ex} ${ly} L${side === 'L' ? Math.min(X - 10, fx) : Math.max(X + 10, fx + w)} ${ly} L${X} ${ay}" fill="none" stroke="rgba(235,230,220,.28)"/><circle cx="${X}" cy="${ay}" r="3.5" fill="${C.bg}" stroke="${C.ink}" stroke-width="1.5"/>`;
    }
  }
  return `<div style="position:relative;height:${H}px;margin:0 -8px"><div style="position:absolute;left:${fx}px;top:0">${split(w, 'q3')}</div>${html}<svg width="${CW}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible">${lines}</svg></div>`;
}
/* the week as seven tall capsules, filled by sets that day */
const week = () => `<div style="display:flex;justify-content:space-between">${SETS7.map((v, i) => `<div style="width:40px;text-align:center"><div class="t11 ${v ? '' : 'i3'}" style="height:16px">${v || ''}</div><div style="position:relative;width:40px;height:120px;border-radius:20px;margin-top:8px;background:#151412;box-shadow:inset 0 0 0 1px rgba(235,230,220,.06);overflow:hidden">${v ? `<i style="position:absolute;left:0;right:0;bottom:0;height:${v / 20 * 120}px;border-radius:20px;background:${i === 5 ? C.ink : '#55514B'}"></i>` : ''}</div><div class="t11 ${i === 6 ? '' : 'i3'}" style="margin-top:8px">${i === 6 ? 'today' : DAYS[i]}</div></div>`).join('')}</div>`;
const Q3 = `<div class="sec" style="margin-top:48px">${gauges()}</div>
<div class="sec">${head('muscles', 'filled = recovered')}
 <div class="t13 i3" style="display:flex;justify-content:space-between;padding:0 72px;margin-bottom:8px"><span>front</span><span>back</span></div>
 ${splitCallouts(232)}
 <div style="margin-top:24px">${key()}</div></div>
<div class="sec">${trainNext()}</div>
<div class="sec">${head('last 7 days', '70 sets · 4 workouts')}${week()}</div>
<div class="sec">${head('trends')}${tiredChart()}<div style="height:40px"></div>${weightChart()}</div>`;

const PAGES = { 1: page('Q1', Q1), 2: page('Q2', Q2, heroDial()), 3: page('Q3', Q3) };
for (const n in PAGES) { fs.mkdirSync(D + '/q' + n, { recursive: true }); fs.writeFileSync(D + '/q' + n + '/index.html', PAGES[n]) }
console.log('counts', COUNT('ready'), COUNT('mid'), COUNT('rest'));
