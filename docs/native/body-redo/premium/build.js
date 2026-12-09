/* Premium Body tab, P1-P3. node build.js  writes p1/ p2/ p3/ index.html; node shoot.js renders the PNGs.
   Data: ../variations/r5/data.json (tools/body-redo/data.mjs on tests/fixtures/state-2026-11-17.json) and the fixture's bodyLog.
   Tokens are the phone app's editorial ones (mobile/src/ui/theme.ts E + ETYPE, tokens.ts ED); the one accent is E.green. */
const fs = require('fs'); const D = __dirname;
const F = JSON.parse(fs.readFileSync(D + '/../variations/figure.json'));
const DATA = JSON.parse(fs.readFileSync(D + '/../variations/r5/data.json'));

/* ---------- numbers (all from the fixture) ---------- */
const REC = DATA.rec, SETS = Object.fromEntries(Object.entries(DATA.sets).map(([k, v]) => [k, Math.round(v)]));
const NAME = { chest: 'chest', delts_front: 'front shoulders', delts_side: 'side shoulders', delts_rear: 'rear shoulders', biceps: 'biceps', triceps: 'triceps', forearms: 'forearms', traps: 'traps', upper_back: 'upper back', lats: 'lats', lower_back: 'lower back', abs: 'abs', obliques: 'obliques', glutes: 'glutes', quads: 'quads', hams: 'hamstrings', calves: 'calves', adductors: 'inner thighs', neck: 'neck' };
const state = g => REC[g] >= 85 ? 'ready' : REC[g] >= 50 ? 'mid' : 'rest';
const GROUPS = Object.keys(REC);
const READY_N = GROUPS.filter(g => state(g) === 'ready').length;            // 8
const TIRED = DATA.totals.fat;                                                // 15
const FAT7 = DATA.trends.map(t => t.fat);                                    // 9 12 8 6 11 15 15
const DAYS = ['wed', 'thu', 'fri', 'sat', 'sun', 'mon', 'tue'];
const WT = [['sep 17', 138], ['sep 24', 137.6], ['oct 6', 139.6], ['oct 17', 139.8]];
const WORKOUTS = 2, PLAN_N = 6;                                               // sun pullA... sun legsA + mon pushB this week; 6-day push/pull/legs split
const NEXT = 'pull b';
const TRAIN = ['upper_back', 'delts_rear', 'biceps'];                         // pull muscles, 100% recovered, 4-8 sets this week
const FRONT_ROWS = ['chest', 'delts_front', 'delts_side', 'quads', 'biceps'];
const BACK_ROWS = ['triceps', 'lats', 'traps', 'upper_back', 'delts_rear'];

/* ---------- tokens ---------- */
const C = { bg: '#0A0A0A', ink: '#EBE6DC', ink2: '#BDB7AC', ink3: '#8C877E', hair: '#262421', green: '#9FD8B8', mid: '#62786C', rest: '#4A4641', none: '#1E1C1A' };
const MAPC = { ready: C.green, mid: C.mid, rest: C.rest };
const WORD = { ready: 'ready', mid: 'recovering', rest: 'needs rest' };
const FONTS = '../../../../../assets/fonts/';
const css = `
@font-face{font-family:'Inter Display';src:url(${FONTS}InterDisplay-Bold.woff2) format('woff2');font-weight:700}
@font-face{font-family:'Inter Display';src:url(${FONTS}InterDisplay-ExtraBold.woff2) format('woff2');font-weight:800}
@font-face{font-family:'Instrument Sans';src:url(${FONTS}InstrumentSans.ttf) format('truetype');font-weight:400 700}
:root{--bg:${C.bg};--ink:${C.ink};--ink2:${C.ink2};--ink3:${C.ink3};--hair:${C.hair};--green:${C.green};
--prism:linear-gradient(105deg,#ff4f4f 0%,#ffb13b 22%,#ffe86b 40%,#5fe0ff 66%,#6f7dff 86%,#c86bff 100%)}
*{box-sizing:border-box;margin:0;padding:0}
html{background:var(--bg)}
body{width:393px;background:var(--bg);color:var(--ink);font:400 15px/20px 'Instrument Sans',system-ui,sans-serif;-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums;font-feature-settings:"tnum" 1}
/* type scale: 56 / 34 / 22 / 17 / 15 / 13 / 11, line heights on the 4 pt half-grid */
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
.page{padding:54px 24px 136px}
.hd{display:flex;justify-content:space-between;align-items:baseline;padding-top:8px;height:48px}
.sec{margin-top:56px}
.sh{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:24px}
.rule{height:1px;background:var(--hair)}
.btn{display:flex;align-items:center;justify-content:center;height:56px;border-radius:28px;border:1.5px solid transparent;background:linear-gradient(var(--ink),var(--ink)) padding-box,var(--prism) border-box;color:var(--bg);font:600 17px 'Instrument Sans'}
.cap{position:relative;overflow:hidden;background:linear-gradient(180deg,#171614,#0F0E0D 70%);box-shadow:inset 0 0 0 1px rgba(235,230,220,.09),inset 0 1px 0 rgba(235,230,220,.14),0 24px 48px -24px rgba(0,0,0,.8)}
.cap .lbl{position:absolute;top:24px;left:0;right:0;text-align:center}
.pill{display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 12px 0 10px;border-radius:16px;background:rgba(235,230,220,.05);box-shadow:inset 0 0 0 1px rgba(235,230,220,.09);font:500 13px/16px 'Instrument Sans';color:var(--ink);white-space:nowrap}
.pill i{width:8px;height:8px;border-radius:4px;flex:none}
.pill.ready{background:rgba(159,216,184,.10);box-shadow:inset 0 0 0 1px rgba(159,216,184,.28)}
.pill b{font-weight:500;color:var(--ink2)}
.bleed{margin:0 -24px}
.dock{position:fixed;left:16px;right:16px;bottom:34px;height:66px;border-radius:33px;padding:6px;display:flex;z-index:9;background:rgba(18,17,16,.62);backdrop-filter:blur(24px) saturate(140%);-webkit-backdrop-filter:blur(24px);box-shadow:inset 0 0 0 .5px rgba(235,230,220,.16),0 14px 40px rgba(0,0,0,.55)}
.dock b{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:27px;font:500 11px/13px 'Instrument Sans';color:var(--ink2)}
.dock b.on{background:var(--ink);color:var(--bg);font-weight:600}
body.full{position:relative}body.full .dock,body.full .home{position:absolute}
.home{position:fixed;bottom:8px;left:50%;margin-left:-67px;width:134px;height:5px;border-radius:3px;background:var(--ink);z-index:10}
`;

/* ---------- pieces ---------- */
const ICON = { today: '<path d="M13 3 6.4 13h4.6L9.3 21l8.3-11h-4.6L13 3Z"/>', history: '<circle cx="12" cy="12" r="8.2"/><path d="M12 8v4l3.3 2.2"/>', body: '<path d="M3 12h3.4l1.8-5.2 3 10.4 2-8.6 1.3 3.4H21"/>', plan: '<path d="M8 7h12M4 7h.01M8 12h12M4 12h.01M8 17h9M4 17h.01"/>', research: '<path d="M9.5 3h5M10 3v5.2L5.2 17.4A2 2 0 0 0 7 20.4h10a2 2 0 0 0 1.8-3L14 8.2V3"/><path d="M7.4 14h9.2"/>' };
const dock = `<nav class="dock">${Object.keys(ICON).map(k => `<b class="${k === 'body' ? 'on' : ''}"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>${k}</b>`).join('')}</nav><div class="home"></div>`;

function fig(view, w, o = {}) {
  const vb = F.MM_VIEW[view].split(' ').map(Number), h = Math.round(w * vb[3] / vb[2]);
  const P = l => l.map(d => `<path d="${d}"/>`).join('');
  const all = Object.values(F.MM_REGIONS).map(r => r[view] || []).flat().concat(F.MM_INERT[view]);
  const uid = view + w + (o.id || '');
  let s = `<svg viewBox="${F.MM_VIEW[view]}" width="${w}" height="${h}" style="display:block"><g fill="${C.none}" stroke="${C.none}" stroke-width="10" stroke-linejoin="round">${P(all)}</g><g fill="#24221F" stroke="rgba(235,230,220,.16)" stroke-width="2.5">${P(F.MM_INERT[view])}</g>`;
  for (const [k, r] of Object.entries(F.MM_REGIONS)) {
    const p = r[view] || []; if (!p.length || k === 'tibialis') continue;
    const g = F.RG[k]; let c = SETS[g] ? MAPC[state(g)] : C.none;
    const op = 1; if (o.focus && !o.focus.includes(g) && SETS[g]) c = '#2E2B28';
    let inner = P(p); const cl = F.MM_CLIP[k] && F.MM_CLIP[k][view];
    if (cl) { const id = 'c' + k + uid; inner = `<defs><clipPath id="${id}">${cl.map(q => `<rect x="${q[0]}" y="${q[1]}" width="${q[2]}" height="${q[3]}"/>`).join('')}</clipPath></defs><g clip-path="url(#${id})">${inner}</g>` }
    s += `<g fill="${c}" opacity="${op}" stroke="rgba(10,10,10,.55)" stroke-width="2.5" stroke-linejoin="round">${inner}</g>`;
  }
  return s + '</svg>';
}

function hero() {
  const cx = 172.5, cy = 160, ON = Math.round(.63 * 60);
  const t = [...Array(60)].map((_, i) => {
    const a = i / 60 * 2 * Math.PI - Math.PI / 2, maj = i % 5 === 0, r1 = maj ? 132 : 136, r2 = 148, on = i < ON;
    return `<line x1="${(cx + r1 * Math.cos(a)).toFixed(2)}" y1="${(cy + r1 * Math.sin(a)).toFixed(2)}" x2="${(cx + r2 * Math.cos(a)).toFixed(2)}" y2="${(cy + r2 * Math.sin(a)).toFixed(2)}" stroke="${on ? C.ink : '#2A2825'}" stroke-width="${maj ? 2.5 : 2}" stroke-linecap="round"/>`
  }).join('');
  return `<div style="position:relative;height:320px;margin-top:16px"><svg width="345" height="320" style="position:absolute;inset:0">${t}</svg>
  <img src="../obj/g06-vibrant.png" width="180" height="180" style="position:absolute;left:${cx - 90}px;top:${cy - 90}px">
  </div><div style="text-align:center;margin-top:24px"><div class="d56">63%</div><div class="t15 i2" style="margin-top:8px">recovered · take it easy today</div></div>
  <div class="btn" style="margin-top:32px">plan an easier workout</div>`;
}

/* 270-degree arc gauge */
function gauge(v, max, num, label, sub, accent, size = 96) {
  const r = size / 2 - 4, L = 2 * Math.PI * r * .75, a = L * Math.min(v / max, 1);
  return `<div style="width:${size}px"><div style="position:relative;width:${size}px;height:${size}px"><svg width="${size}" height="${size}" style="transform:rotate(135deg)"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#1F1D1B" stroke-width="6" stroke-linecap="round" stroke-dasharray="${L} 999"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${accent ? C.green : C.ink}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${a} 999"/></svg>
  <div class="n34" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding-bottom:4px">${num}</div><div class="t11 i3" style="position:absolute;left:0;right:0;bottom:0;text-align:center">${sub}</div></div><div class="t13" style="margin-top:8px;text-align:center">${label}</div></div>`;
}
const gauges = () => `<div style="display:flex;justify-content:space-between;padding:0 4px">${gauge(TIRED, 100, TIRED, 'tiredness', 'of 100')}${gauge(READY_N, 19, READY_N, 'muscles ready', 'of 19', true)}${gauge(WORKOUTS, PLAN_N, WORKOUTS, 'workouts', 'of ' + PLAN_N)}</div>`;

const pill = (g, opt = {}) => `<span class="pill ${state(g) === 'ready' ? 'ready' : ''}"><i style="background:${MAPC[state(g)]}"></i>${NAME[g]}${opt.pct === false ? '' : ` <b>${REC[g]}%</b>`}</span>`;
const key = `<div class="t13 i2" style="display:flex;gap:16px">${['ready', 'mid', 'rest'].map(s => `<span style="display:inline-flex;align-items:center;gap:8px"><i style="width:8px;height:8px;border-radius:4px;background:${MAPC[s]}"></i>${WORD[s]}</span>`).join('')}</div>`;

/* one muscle row: name + recovered pill, then the sets bar with a direct label */
function mrow(g, w) {
  const f = Math.max(SETS[g] / 20 * (w - 32), 4), st = state(g);
  return `<div style="height:56px;display:flex;flex-direction:column;justify-content:center">
  <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="t15">${NAME[g]}</span><span class="t13" style="display:inline-flex;align-items:center;gap:8px;color:${st === 'ready' ? C.green : C.ink2}"><i style="width:6px;height:6px;border-radius:3px;background:${MAPC[st]}"></i>${REC[g]}%</span></div>
  <div style="display:flex;align-items:center;gap:8px;margin-top:8px"><i style="display:block;width:${f}px;height:4px;border-radius:2px;background:${C.ink3}"></i><span class="t11 i2">${SETS[g]}</span></div></div>`;
}
const capsule = (view, w, h, figW, id, label = true) => `<div class="cap" style="width:${w}px;height:${h}px;border-radius:${w / 2}px;flex:none">${label ? `<div class="lbl t13 i3">${view}</div>` : ''}<div style="position:absolute;left:${(w - figW) / 2}px;top:${Math.round((label ? 48 : 0) + (h - (label ? 48 : 0) - Math.round(figW * 1280 / 727)) / 2)}px">${fig(view, figW, { id })}</div></div>`;

/* edge-to-edge line chart: hairline grid labelled at the right edge, two x labels, one highlighted point with a direct label */
function chart(vals, { w = 393, h = 168, lo, hi, grid, xl, fmt = v => v, hiLab, id }) {
  const L = 24, R = w - 24, T = 24, B = h - 32;
  const X = i => L + i * (R - L) / (vals.length - 1), Y = v => B - (v - lo) / (hi - lo) * (B - T);
  const pts = vals.map((v, i) => [X(i), Y(v)]);
  let d = `M${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], m = (a[0] + b[0]) / 2; d += ` C${m} ${a[1]} ${m} ${b[1]} ${b[0]} ${b[1]}` }
  const last = pts[pts.length - 1];
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;overflow:visible">
  ${grid.map(gv => `<line x1="0" x2="${w}" y1="${Y(gv)}" y2="${Y(gv)}" stroke="${C.hair}" stroke-width="1"/><text x="24" y="${Y(gv) - 6}" text-anchor="start" fill="${C.ink3}" font-size="11" font-weight="500">${gv}</text>`).join('')}
  <path d="${d}" fill="none" stroke="${C.ink2}" stroke-width="2" stroke-linecap="round"/>
  ${pts.slice(0, -1).map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="${C.bg}" stroke="${C.ink3}" stroke-width="1.5"/>`).join('')}
  <line x1="${last[0]}" x2="${last[0]}" y1="${last[1]}" y2="${B}" stroke="${C.ink3}" stroke-width="1" stroke-dasharray="2 3"/>
  <circle cx="${last[0]}" cy="${last[1]}" r="8" fill="${C.bg}"/><circle cx="${last[0]}" cy="${last[1]}" r="5" fill="${C.ink}"/>
  <text x="${last[0] - 12}" y="${last[1] - 12}" text-anchor="end" fill="${C.ink}" font-size="13" font-weight="600">${hiLab}</text>
  ${xl.map(([i, t]) => `<text x="${X(i)}" y="${h - 8}" text-anchor="${i === 0 ? 'start' : i === vals.length - 1 ? 'end' : 'middle'}" fill="${i === vals.length - 1 ? C.ink2 : C.ink3}" font-size="11" font-weight="500">${t}</text>`).join('')}
  </svg>`;
}
const weightBlock = (title = true) => `${title ? `<div class="t13 i3">weight</div>` : ''}<div style="display:flex;align-items:baseline;gap:8px;margin-top:4px"><span class="n34">139.8</span><span class="t15 i2">lb · up 1.8 since sep 17</span></div>
  <div class="bleed" style="margin-top:16px">${chart(WT.map(x => x[1]), { lo: 137, hi: 141, grid: [138, 140], xl: [[0, 'sep 17'], [3, 'oct 17']], hiLab: '139.8', id: 'w' })}</div>`;
const tiredBlock = (title = true) => `${title ? `<div class="t13 i3">tiredness</div>` : ''}<div style="display:flex;align-items:baseline;gap:8px;margin-top:4px"><span class="n34">${TIRED}</span><span class="t15 i2">of 100 · low, up from 6 on sat</span></div>
  <div class="bleed" style="margin-top:16px">${chart(FAT7, { h: 144, lo: 0, hi: 20, grid: [0, 10, 20], xl: DAYS.map((d, i) => [i, i === 6 ? 'today' : d]), hiLab: 'today ' + TIRED, id: 't' })}</div>`;

const trainNext = (big = true) => `<div class="t13 i3">${NEXT} is next</div>
  <div class="${big ? 'd34' : 'd22'}" style="margin-top:8px">your back and biceps<br>are ready</div>
  <p class="t15 i2" style="margin-top:16px;max-width:320px">Fully rested, with only 4 to 8 sets in the last 7 days. Chest and triceps are still recovering, so keep pushing light.</p>
  <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:24px">${TRAIN.map(g => pill(g, { pct: false })).join('')}</div>`;

const head = (t, meta) => `<div class="sh"><h2 class="d22">${t}</h2>${meta ? `<span class="t13 i3">${meta}</span>` : ''}</div>`;
const page = (id, inner) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=393"><title>Body ${id}</title><style>${css}</style></head><body>
<div class="sb"><span>9:44</span><i></i></div><main class="page"><div class="hd"><h1 class="d34">body</h1><span class="t13 i2">${NEXT} next</span></div>${hero()}${inner}</main>${dock}</body></html>`;

const P = {};
/* P1: answer-led. gauges, then a zig-zag of capsule + per-muscle rows (recovered pill + sets bar), then what to train, then trends */
const colW = 345 - 144 - 24;
P[1] = `<div class="sec" style="margin-top:48px">${gauges()}</div>
<div class="sec">${head('muscles', READY_N + ' of 19 ready')}${key}
 <div style="display:flex;gap:24px;margin-top:24px;align-items:center">${capsule('front', 144, 336, 120, 'p1f')}<div style="flex:1"><div class="t11 i3" style="display:flex;justify-content:space-between;margin-bottom:4px"><span>sets, last 7 days</span><span>recovered</span></div>${FRONT_ROWS.map(g => mrow(g, colW)).join('')}</div></div>
 <div style="display:flex;gap:24px;margin-top:24px;align-items:center"><div style="flex:1"><div class="t11 i3" style="display:flex;justify-content:space-between;margin-bottom:4px"><span>sets, last 7 days</span><span>recovered</span></div>${BACK_ROWS.map(g => mrow(g, colW)).join('')}</div>${capsule('back', 144, 336, 120, 'p1b')}</div></div>
<div class="sec"><div class="rule" style="margin-bottom:32px"></div>${trainNext()}</div>
<div class="sec">${head('trends')}${tiredBlock()}<div style="height:40px"></div>${weightBlock()}</div>`;

/* P2: map-first. both capsules side by side, the pills grouped under them, then N3's half-bleed map with sets bars, then trends */
const bars = list => list.map(g => { const w = 160; return `<div style="margin-bottom:16px"><div style="display:flex;justify-content:space-between" class="t15"><span>${NAME[g]}</span><span class="${TRAIN.includes(g) ? 'g' : 'i2'}">${SETS[g]}</span></div><div style="margin-top:8px;height:4px;border-radius:2px;background:#1A1917"><i style="display:block;height:4px;border-radius:2px;width:${SETS[g] / 20 * 100}%;background:${TRAIN.includes(g) ? C.green : C.ink2}"></i></div></div>` }).join('');
const rest = GROUPS.filter(g => state(g) === 'rest').sort((a, b) => REC[a] - REC[b]);
const ready = GROUPS.filter(g => state(g) === 'ready' && SETS[g]);
P[2] = `<div class="sec" style="margin-top:48px">${gauges()}</div>
<div class="sec">${head('muscles', READY_N + ' of 19 ready')}
 <div style="display:flex;gap:16px">${capsule('front', 164, 392, 140, 'p2f')}${capsule('back', 164, 392, 140, 'p2b')}</div>
 <div style="margin-top:32px"><div class="t13 i3">needs rest</div><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">${rest.map(g => pill(g)).join('')}</div></div>
 <div style="margin-top:24px"><div class="t13 i3">ready</div><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">${ready.map(g => pill(g, { pct: false })).join('')}</div></div></div>
<div class="sec">${head('last 7 days', '70 sets')}
 <div class="bleed" style="position:relative;height:400px;overflow:hidden"><div style="position:absolute;left:-72px;top:0">${fig('back', 250, { id: 'p2m', focus: TRAIN })}</div>
 <div style="position:absolute;left:192px;right:24px;top:8px"><div class="t11 i3" style="margin-bottom:16px">sets per muscle</div>${bars(['chest', 'triceps', 'delts_front', 'lats', 'biceps', 'upper_back', 'delts_rear'])}</div></div></div>
<div class="sec" style="margin-top:32px"><div class="rule" style="margin-bottom:32px"></div>${trainNext(false)}</div>
<div class="sec">${head('trends')}${tiredBlock()}<div style="height:40px"></div>${weightBlock()}</div>`;

/* P3: question-led chapters. numbered plain questions down a left rail; N4's three-column capsule row with the pills between */
const ch = (n, q) => `<div style="display:flex;gap:16px;align-items:baseline;margin-bottom:24px"><span class="t13 i3" style="width:24px">0${n}</span><h2 class="d22">${q}</h2></div>`;
const mid = ['quads', 'chest', 'delts_front', 'triceps', 'abs', 'calves', 'biceps'];
P[3] = `<div class="sec" style="margin-top:56px">${ch(1, 'how recovered am I?')}${gauges()}<p class="t15 i2" style="margin-top:24px">Low tiredness overall, but five muscles you worked hard still need rest.</p></div>
<div class="sec">${ch(2, 'which muscles are ready?')}
 <div style="display:flex;gap:8px;align-items:center">${capsule('front', 96, 304, 84, 'p3f', true)}
 <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:8px">${mid.map(g => `<span class="pill ${state(g) === 'ready' ? 'ready' : ''}" style="justify-content:space-between;padding:0 12px"><span>${NAME[g] === 'front shoulders' ? 'front delts' : NAME[g]}</span><b style="color:${state(g) === 'ready' ? C.green : C.ink2}">${REC[g]}%</b></span>`).join('')}</div>
 ${capsule('back', 96, 304, 84, 'p3b', true)}</div><div style="margin-top:24px">${key}</div></div>
<div class="sec">${ch(3, 'what should I train?')}${trainNext(false)}
 <div style="margin-top:32px" class="t11 i3">sets, last 7 days</div><div style="margin-top:16px">${bars(['chest', 'triceps', 'delts_front', 'lats', 'biceps', 'upper_back', 'delts_rear'])}</div></div>
<div class="sec">${ch(4, 'how am I trending?')}${tiredBlock()}<div style="height:40px"></div>${weightBlock()}</div>`;

for (const n in P) { fs.mkdirSync(D + '/p' + n, { recursive: true }); fs.writeFileSync(D + '/p' + n + '/index.html', page('P' + n, P[n])) }
console.log('ready', READY_N, 'sets', SETS);
