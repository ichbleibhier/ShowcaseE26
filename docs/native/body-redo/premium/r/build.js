/* Body tab, round R: Q3 improved. node build.js && node shoot.js (anchors.json is measured by ../q/anchors.js).
   One split figure (front half | back half) in dark glass; each muscle holds liquid up to its recovered %, clipped to
   the muscle's own path, with a soft surface instead of a line. Callouts sit in strict columns; their leaders run
   behind the body and surface as a dot on the muscle. The 7-day capsules, the vials and the charts use the same liquid.
   R1 compact centred ring, then the figure. R2 figure first, ring after. R3 ring beside 63%, then the figure.
   Data: ../../variations/r5/data.json (tools/body-redo/data.mjs on the 2026-11-17 fixture) + the fixture bodyLog. */
const fs = require('fs'); const D = __dirname;
const F = JSON.parse(fs.readFileSync(D + '/../../variations/figure.json'));
const DATA = JSON.parse(fs.readFileSync(D + '/../../variations/r5/data.json'));
const A = JSON.parse(fs.readFileSync(D + '/anchors.json'));

/* ---------- numbers ---------- */
const REC = DATA.rec, SETS = Object.fromEntries(Object.entries(DATA.sets).map(([k, v]) => [k, Math.round(v)]));
const NAME = { chest: 'chest', delts_front: 'front shoulders', delts_side: 'side shoulders', delts_rear: 'rear shoulders', biceps: 'biceps', triceps: 'triceps', forearms: 'forearms', traps: 'traps', upper_back: 'upper back', lats: 'lats', lower_back: 'lower back', abs: 'abs', obliques: 'obliques', glutes: 'glutes', quads: 'quads', hams: 'hamstrings', calves: 'calves', adductors: 'inner thighs', neck: 'neck' };
const state = g => REC[g] >= 85 ? 'ready' : REC[g] >= 50 ? 'mid' : 'rest';
const GROUPS = Object.keys(REC), COUNT = s => GROUPS.filter(g => state(g) === s).length;
const TIRED = DATA.totals.fat, FAT7 = DATA.trends.map(t => t.fat), SETS7 = DATA.trends.map(t => t.sets);
const DAYS = ['wed', 'thu', 'fri', 'sat', 'sun', 'mon', 'tue'];
const WT = [['sep 17', 138], ['sep 24', 137.6], ['oct 6', 139.6], ['oct 17', 139.8]];
const NEXT = 'pull b', TRAIN = ['upper_back', 'delts_rear', 'biceps'];

/* ---------- tokens ---------- */
const C = { bg: '#0A0A0A', ink: '#EBE6DC', ink2: '#BDB7AC', ink3: '#8C877E', hair: '#262421', green: '#9FD8B8', mid: '#6D8578', rest: '#57524C' };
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
svg text{font-family:'Instrument Sans'}
/* type scale 56 / 34 / 22 / 17 / 15 / 13 / 11 */
.d56{font:700 56px/56px 'Inter Display';letter-spacing:-.045em}
.d34{font:800 34px/40px 'Inter Display';letter-spacing:-.04em}
.n34{font:700 34px/40px 'Inter Display';letter-spacing:-.035em}
.d22{font:800 22px/28px 'Inter Display';letter-spacing:-.03em}
.n22{font:700 22px/24px 'Inter Display';letter-spacing:-.02em}
.t15{font:400 15px/20px 'Instrument Sans'}
.t13{font:500 13px/16px 'Instrument Sans'}
.t11{font:500 11px/16px 'Instrument Sans'}
.i2{color:var(--ink2)}.i3{color:var(--ink3)}
.sb{position:fixed;top:0;left:0;right:0;height:54px;z-index:9;display:flex;justify-content:space-between;align-items:center;padding:8px 32px 0;font:600 17px 'Instrument Sans';background:linear-gradient(var(--bg) 70%,rgba(10,10,10,0))}
.sb i{display:block;width:26px;height:12px;border:1.5px solid var(--ink3);border-radius:4px;position:relative}.sb i:after{content:"";position:absolute;inset:1.5px 6px 1.5px 1.5px;background:var(--ink);border-radius:1px}
.page{padding:54px 24px 144px}
.hd{display:flex;justify-content:space-between;align-items:baseline;padding-top:8px;height:48px}
.sec{margin-top:56px}
.sh{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:24px}
.btn{display:flex;align-items:center;justify-content:center;height:56px;border-radius:28px;border:1.5px solid transparent;background:linear-gradient(var(--ink),var(--ink)) padding-box,var(--prism) border-box;color:var(--bg);font:600 17px 'Instrument Sans'}
.pill{display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 14px 0 12px;border-radius:16px;background:rgba(159,216,184,.10);box-shadow:inset 0 0 0 1px rgba(159,216,184,.28);font:500 13px/16px 'Instrument Sans';white-space:nowrap}
.pill i{width:8px;height:8px;border-radius:4px;background:var(--green)}
.seg{display:inline-flex;padding:4px;border-radius:20px;background:#141312;box-shadow:inset 0 0 0 1px rgba(235,230,220,.08)}
.seg b{font:500 13px/16px 'Instrument Sans';color:var(--ink2);padding:8px 16px;border-radius:16px}.seg b.on{background:#2A2825;color:var(--ink)}
.bleed{margin:0 -24px}
/* the real dock with its solid base (kit.tsx dock-base, editorial rgba(18,17,16,1)) */
.dock{position:fixed;left:16px;right:16px;bottom:34px;height:66px;border-radius:33px;padding:6px;display:flex;z-index:9;background:#121110;box-shadow:inset 0 0 0 .5px rgba(235,230,220,.16),0 14px 40px rgba(0,0,0,.55)}
.dock b{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:27px;font:500 11px/13px 'Instrument Sans';color:var(--ink2)}
.dock b.on{background:var(--ink);color:var(--bg);font-weight:600}
body.full{position:relative}body.full .dock,body.full .home{position:absolute}
.home{position:fixed;bottom:8px;left:50%;margin-left:-67px;width:134px;height:5px;border-radius:3px;background:var(--ink);z-index:10}
`;
const ICON = { today: '<path d="M13 3 6.4 13h4.6L9.3 21l8.3-11h-4.6L13 3Z"/>', history: '<circle cx="12" cy="12" r="8.2"/><path d="M12 8v4l3.3 2.2"/>', body: '<path d="M3 12h3.4l1.8-5.2 3 10.4 2-8.6 1.3 3.4H21"/>', plan: '<path d="M8 7h12M4 7h.01M8 12h12M4 12h.01M8 17h9M4 17h.01"/>', research: '<path d="M9.5 3h5M10 3v5.2L5.2 17.4A2 2 0 0 0 7 20.4h10a2 2 0 0 0 1.8-3L14 8.2V3"/><path d="M7.4 14h9.2"/>' };
const dock = `<nav class="dock">${Object.keys(ICON).map(k => `<b class="${k === 'body' ? 'on' : ''}"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>${k}</b>`).join('')}</nav><div class="home"></div>`;

/* ---------- liquid: one material for muscles, vials, capsules and charts ---------- */
/* surface highlight (meniscus) at the top, deeper colour below; objectBoundingBox so it follows each fill */
const LIQ = { ready: ['#C2EBD4', '#A6DCBE', '#6FA88A'], mid: ['#A9BBB0', '#728A7D', '#4A5C52'], rest: ['#8E877F', '#5B5650', '#3B3834'], ink: ['#F5F1EA', '#CFC9BE', '#8F897F'] };
const liqDefs = uid => Object.entries(LIQ).map(([k, c]) => `<linearGradient id="lq${k}${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".035" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>`).join('');

/* ---------- the figure ---------- */
const VB = { front: [0, 95, 727, 1280], back: [718, 95, 727, 1280] };
const P = l => l.map(d => `<path d="${d}"/>`).join('');
function body(view, uid, o = {}) {
  const ox = VB[view][0];
  const all = Object.values(F.MM_REGIONS).map(r => r[view] || []).flat().concat(F.MM_INERT[view]);
  let defs = `<linearGradient id="gl${uid}" gradientUnits="userSpaceOnUse" x1="${ox + 120}" y1="200" x2="${ox + 620}" y2="1250"><stop offset="0" stop-color="#2E2C29"/><stop offset=".55" stop-color="#1D1C1A"/><stop offset="1" stop-color="#141312"/></linearGradient>
  <linearGradient id="sh${uid}" gradientUnits="userSpaceOnUse" x1="${ox + 180}" y1="240" x2="${ox + 480}" y2="760"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient>${liqDefs(uid)}`;
  let s = `<g fill="#0E0D0C" stroke="#0E0D0C" stroke-width="12" stroke-linejoin="round">${P(all)}</g><g fill="#1A1918" stroke="#0B0A09" stroke-width="2">${P(F.MM_INERT[view])}</g>`;
  let liquid = '';
  for (const [k, r] of Object.entries(F.MM_REGIONS)) {
    const p = r[view] || []; if (!p.length || k === 'tibialis') continue;
    const g = F.RG[k]; let inner = P(p); const cl = F.MM_CLIP[k] && F.MM_CLIP[k][view];
    let wrapOpen = '', wrapClose = '';
    if (cl) { const id = 'c' + k + uid; defs += `<clipPath id="${id}">${cl.map(q => `<rect x="${q[0]}" y="${q[1]}" width="${q[2]}" height="${q[3]}"/>`).join('')}</clipPath>`; wrapOpen = `<g clip-path="url(#${id})">`; wrapClose = '</g>' }
    s += `${wrapOpen}<g fill="url(#gl${uid})" stroke="#0B0A09" stroke-width="2.4" stroke-linejoin="round">${inner}</g>${wrapClose}`;
    if (!SETS[g] || o.empty) continue;
    const st = o.flat ? null : state(g);
    const b = (A[view][g].parts[k]) || [A[view][g].x0, A[view][g].y0, A[view][g].x1, A[view][g].y1];
    const lvl = b[3] - (b[3] - b[1]) * REC[g] / 100, mid = 'm' + k + uid;
    defs += `<clipPath id="${mid}">${P(p)}</clipPath>`;
    liquid += `${wrapOpen}<g clip-path="url(#${mid})"><rect x="${b[0] - 6}" y="${lvl}" width="${b[2] - b[0] + 12}" height="${b[3] - lvl + 6}" fill="url(#lq${state(g)}${uid})"/></g>${wrapClose}`;
  }
  return `<defs>${defs}</defs>${s}${liquid}<g fill="url(#sh${uid})">${P(all)}</g>`;
}
const H_OF = w => Math.round(w * 1280 / 727);
const single = (view, w, uid) => `<svg viewBox="${VB[view].join(' ')}" width="${w}" height="${H_OF(w)}" style="display:block;filter:drop-shadow(0 16px 24px rgba(0,0,0,.6))">${body(view, uid)}</svg>`;
function split(w, uid) {
  const half = 363.5;
  return `<svg viewBox="0 95 727 1280" width="${w}" height="${H_OF(w)}" style="display:block;filter:drop-shadow(0 24px 40px rgba(0,0,0,.7))"><defs><clipPath id="hl${uid}"><rect x="-10" y="0" width="${half + 10}" height="2000"/></clipPath><clipPath id="hr${uid}"><rect x="${718 + half}" y="0" width="${half + 10}" height="2000"/></clipPath></defs>
  <g clip-path="url(#hl${uid})">${body('front', uid + 'f')}</g><g transform="translate(-718 0)"><g clip-path="url(#hr${uid})">${body('back', uid + 'b')}</g></g>
  <line x1="${half}" x2="${half}" y1="215" y2="1300" stroke="${C.bg}" stroke-width="3"/></svg>`;
}
/* a point on a muscle (px of a figure w wide). side L = the part on the left of the image, R = right */
function anchor(view, g, w, side, f = .3, fy = .5) {
  const b = A[view][g], s = w / 727, wd = b.x1 - b.x0;
  const x = side === 'L' ? b.x0 + f * wd : b.x1 - f * wd;
  return [(x - VB[view][0]) * s, (b.y0 + fy * (b.y1 - b.y0) - 95) * s];
}
/* the stage: split figure + callouts in strict columns; leaders horizontal then 45 degrees, drawn under the figure */
const LEFT = [['delts_front', .14, .5], ['chest', .4, .75], ['biceps', .1, .5], ['abs', .42, .55], ['quads', .2, .45], ['calves', .22, .35]];
const RIGHT = [['delts_rear', .1, .5], ['upper_back', .36, .55], ['triceps', .08, .55], ['lats', .22, .5], ['glutes', .25, .5], ['hams', .22, .45]];
function stage(w = 236, top = 0) {
  const H = H_OF(w), CW = 361, fx = (CW - w) / 2, COL = 72, GAP = 56;
  let labels = '', under = '', dots = '';
  for (const [list, side, view] of [[LEFT, 'L', 'front'], [RIGHT, 'R', 'back']]) {
    /* cluster layout: each label wants its number centred on its muscle; overlapping labels merge into a block centred on their mean */
    const items = list.map(([g, f, fy]) => { const [ax, ay] = anchor(view, g, w, side, f, fy); const lines = NAME[g].length > 10 ? 2 : 1; return { g, X: fx + ax, Y: ay, h: 24 + 2 + lines * 14 + 10 } });
    let cl = [];
    for (const it of items) {
      cl.push({ its: [it], want: it.Y - 12, h: it.h });
      for (;;) {
        const n = cl.length; if (n < 2) break; const a = cl[n - 2], b = cl[n - 1];
        const at = a.top ?? a.want, bt = b.top ?? b.want;
        if (at + a.h <= bt) break;
        const its = a.its.concat(b.its), h = a.h + b.h;
        const mean = its.reduce((m, q, i) => m + (q.Y - 12 - its.slice(0, i).reduce((t, r) => t + r.h, 0)), 0) / its.length;
        cl.splice(n - 2, 2, { its, want: mean, top: Math.max(0, mean), h });
      }
      const last = cl[cl.length - 1]; if (last.top === undefined) last.top = last.want;
    }
    for (const c of cl) { let y0 = c.top; for (const it of c.its) { it.ly = y0; y0 += it.h } }
    for (const p of items) {
      const y = p.ly + 12, st = state(p.g), col = st === 'ready' ? C.green : C.ink;
      labels += `<div style="position:absolute;${side === 'L' ? 'left:0' : 'right:0'};top:${p.ly}px;width:${COL}px;text-align:${side === 'L' ? 'left' : 'right'}"><div class="n22" style="color:${col}">${REC[p.g]}<span class="t11" style="margin-left:1px">%</span></div><div class="t11 i2" style="line-height:14px;margin-top:2px">${NAME[p.g]}</div></div>`;
      const ex = side === 'L' ? COL + 4 : CW - COL - 4, dy = Math.abs(p.Y - y);
      let tx = side === 'L' ? Math.max(ex, p.X - dy) : Math.min(ex, p.X + dy);
      under += `<path d="M${ex} ${y} L${tx} ${y} L${p.X} ${p.Y}" fill="none" stroke="rgba(235,230,220,.22)" stroke-width="1"/>`;
      dots += `<circle cx="${p.X}" cy="${p.Y}" r="4" fill="rgba(10,10,10,.55)" stroke="${C.ink}" stroke-width="1.5"/>`;
    }
  }
  return `<div style="position:relative;height:${H + 8}px;margin:${top}px -8px 0">
  <svg width="${CW}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible">${under}</svg>
  <div style="position:absolute;left:${fx}px;top:0">${split(w, 'st')}</div>
  <svg width="${CW}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible">${dots}</svg>${labels}
  <div class="t11 i3" style="position:absolute;left:${fx}px;width:${w / 2}px;top:${H - 4}px;text-align:center">front</div><div class="t11 i3" style="position:absolute;left:${fx + w / 2}px;width:${w / 2}px;top:${H - 4}px;text-align:center">back</div></div>`;
}
const key = () => `<div class="t13 i2" style="display:flex;gap:16px;flex-wrap:wrap">${['ready', 'mid', 'rest'].map(s => `<span style="display:inline-flex;align-items:center;gap:8px"><i style="width:8px;height:12px;border-radius:4px;background:linear-gradient(${LIQ[s][0]} 0 2px,${LIQ[s][1]} 2px,${LIQ[s][2]})"></i>${WORD[s]}</span>`).join('')}</div>`;
/* both sides in full: small front and back */
const minis = (w = 64) => `<div style="display:flex;gap:16px;align-items:flex-end">${['front', 'back'].map(v => `<div style="text-align:center">${single(v, w, 'mn' + v + w)}<div class="t11 i3" style="margin-top:4px">${v}</div></div>`).join('')}</div>`;

/* ---------- other pieces ---------- */
function tickRing(cx, cy, R) {
  const ON = Math.round(.63 * 60), k = R / 148;
  return [...Array(60)].map((_, i) => {
    const a = i / 60 * 2 * Math.PI - Math.PI / 2, maj = i % 5 === 0, r1 = (maj ? 132 : 136) * k, r2 = 148 * k;
    return `<line x1="${(cx + r1 * Math.cos(a)).toFixed(2)}" y1="${(cy + r1 * Math.sin(a)).toFixed(2)}" x2="${(cx + r2 * Math.cos(a)).toFixed(2)}" y2="${(cy + r2 * Math.sin(a)).toFixed(2)}" stroke="${i < ON ? C.ink : '#2A2825'}" stroke-width="${maj ? 2.5 : 2}" stroke-linecap="round"/>`
  }).join('');
}
const ring = (D, left = null) => { const R = D / 2 - 2, kn = Math.round(D * .6); return `<div style="position:relative;width:${D}px;height:${D}px;${left === null ? 'margin:0 auto' : ''}"><svg width="${D}" height="${D}" style="position:absolute;inset:0">${tickRing(D / 2, D / 2, R)}</svg><img src="../../obj/g06-vibrant.png" width="${kn}" height="${kn}" style="position:absolute;left:${(D - kn) / 2}px;top:${(D - kn) / 2}px"></div>` };
const LINE = 'recovered · take it easy today', BTN = `<div class="btn">plan an easier workout</div>`;

/* liquid vials: tiredness, muscles ready, workouts */
function vial(v, max, num, label, sub, kind) {
  const H = 96, f = v / max * H;
  return `<div style="display:flex;gap:12px;align-items:flex-end"><div style="position:relative;width:28px;height:${H}px;border-radius:14px;background:linear-gradient(160deg,#2A2826,#151413);box-shadow:inset 0 0 0 1px rgba(235,230,220,.08);overflow:hidden"><i style="position:absolute;left:0;right:0;bottom:0;height:${f}px;background:linear-gradient(${LIQ[kind][0]} 0 2px,${LIQ[kind][1]} 2px,${LIQ[kind][2]})"></i><i style="position:absolute;left:5px;top:6px;width:4px;height:${H - 24}px;border-radius:2px;background:linear-gradient(rgba(255,255,255,.18),rgba(255,255,255,0))"></i></div>
  <div><div class="n34" style="${kind === 'ready' ? 'color:' + C.green : ''}">${num}</div><div class="t11 i3">${sub}</div><div class="t13" style="margin-top:4px">${label}</div></div></div>`;
}
const vials = () => `<div style="display:flex;justify-content:space-between">${vial(TIRED, 100, TIRED, 'tiredness', 'of 100', 'ink')}${vial(COUNT('ready'), 19, COUNT('ready'), 'ready', 'of 19 muscles', 'ready')}${vial(2, 6, 2, 'workouts', 'of 6 this week', 'ink')}</div>`;

/* the 7 days as liquid capsules (sets that day), last workout highlighted */
const week = () => `<div style="display:flex;justify-content:space-between">${SETS7.map((v, i) => { const H = 112, f = v / 20 * H, hi = i === 5; return `<div style="width:36px;text-align:center"><div class="t11 ${hi ? '' : 'i3'}" style="height:16px">${v || ''}</div><div style="position:relative;width:36px;height:${H}px;border-radius:18px;margin-top:8px;background:linear-gradient(160deg,#252321,#131211);box-shadow:inset 0 0 0 1px rgba(235,230,220,.07);overflow:hidden">${v ? `<i style="position:absolute;left:0;right:0;bottom:0;height:${f}px;background:linear-gradient(${hi ? LIQ.ink[0] : '#A9A39A'} 0 2px,${hi ? LIQ.ink[1] : '#6E6962'} 2px,${hi ? LIQ.ink[2] : '#46423D'})"></i>` : ''}<i style="position:absolute;left:6px;top:8px;width:4px;height:${H - 28}px;border-radius:2px;background:linear-gradient(rgba(255,255,255,.16),rgba(255,255,255,0))"></i></div><div class="t11 ${i === 6 ? '' : 'i3'}" style="margin-top:8px">${i === 6 ? 'today' : DAYS[i]}</div></div>` }).join('')}</div>`;

/* edge-to-edge chart with a liquid area under the line */
function chart(vals, { w = 393, h = 152, lo, hi, grid, xl, hiLab, id }) {
  const L = 24, R = w - 24, T = 24, B = h - 32;
  const X = i => L + i * (R - L) / (vals.length - 1), Y = v => B - (v - lo) / (hi - lo) * (B - T);
  const pts = vals.map((v, i) => [X(i), Y(v)]);
  let d = `M${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], m = (a[0] + b[0]) / 2; d += ` C${m} ${a[1]} ${m} ${b[1]} ${b[0]} ${b[1]}` }
  const last = pts[pts.length - 1];
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;overflow:visible"><defs><linearGradient id="ca${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EBE6DC" stop-opacity=".20"/><stop offset="1" stop-color="#EBE6DC" stop-opacity=".02"/></linearGradient></defs>
  ${grid.map(gv => `<line x1="0" x2="${w}" y1="${Y(gv)}" y2="${Y(gv)}" stroke="${C.hair}"/><text x="24" y="${Y(gv) - 6}" fill="${C.ink3}" font-size="11" font-weight="500">${gv}</text>`).join('')}
  <path d="${d} L${R} ${B} L${L} ${B}Z" fill="url(#ca${id})"/>
  <path d="${d}" fill="none" stroke="${C.ink}" stroke-width="2" stroke-linecap="round"/>
  <circle cx="${last[0]}" cy="${last[1]}" r="8" fill="${C.bg}"/><circle cx="${last[0]}" cy="${last[1]}" r="5" fill="${C.ink}"/>
  <text x="${last[0] - 12}" y="${last[1] - 12}" text-anchor="end" fill="${C.ink}" font-size="13" font-weight="600">${hiLab}</text>
  ${xl.map(([i, t]) => `<text x="${X(i)}" y="${h - 8}" text-anchor="${i === 0 ? 'start' : i === vals.length - 1 ? 'end' : 'middle'}" fill="${i === vals.length - 1 ? C.ink2 : C.ink3}" font-size="11" font-weight="500">${t}</text>`).join('')}</svg>`;
}
const trends = () => `<div class="t13 i3">tiredness</div><div style="display:flex;align-items:baseline;gap:8px;margin-top:4px"><span class="n34">${TIRED}</span><span class="t15 i2">of 100 · low</span></div>
  <div class="bleed" style="margin-top:8px">${chart(FAT7, { lo: 0, hi: 20, grid: [10, 20], xl: DAYS.map((d, i) => [i, i === 6 ? 'today' : d]), hiLab: 'today ' + TIRED, id: 't' })}</div>
  <div style="height:40px"></div><div class="t13 i3">weight</div><div style="display:flex;align-items:baseline;gap:8px;margin-top:4px"><span class="n34">139.8</span><span class="t15 i2">lb · up 1.8 since sep 17</span></div>
  <div class="bleed" style="margin-top:8px">${chart(WT.map(x => x[1]), { lo: 137, hi: 141, grid: [138, 140], xl: [[0, 'sep 17'], [3, 'oct 17']], hiLab: '139.8', id: 'w' })}</div>`;
const trainNext = () => `<div class="t13 i3">${NEXT} is next</div><div class="d34" style="margin-top:8px">your back and biceps<br>are ready</div>
  <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:24px">${TRAIN.map(g => `<span class="pill"><i></i>${NAME[g]}</span>`).join('')}</div>`;
const head = (t, meta) => `<div class="sh"><h2 class="d22">${t}</h2>${meta ? `<span class="t13 i3">${meta}</span>` : ''}</div>`;
const page = (id, inner, right = NEXT + ' next') => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=393"><title>Body ${id}</title><style>${css}</style></head><body>
<div class="sb"><span>9:44</span><i></i></div><main class="page"><div class="hd"><h1 class="d34">body</h1><span class="t13 i2">${right}</span></div>${inner}</main>${dock}</body></html>`;
const tail = (extra = '') => `${extra}<div class="sec">${trainNext()}</div>
<div class="sec">${head('last 7 days', '70 sets · 4 workouts')}${week()}</div>
<div class="sec">${head('trends')}${trends()}</div>`;

/* R1: compact centred ring, 63% and the button, then the figure starts on the first screen */
const R1 = `<div style="margin-top:8px">${ring(184)}</div>
<div style="text-align:center;margin-top:16px"><div class="d56">63%</div><div class="t15 i2" style="margin-top:8px">${LINE}</div></div><div style="margin-top:24px">${BTN}</div>
<div class="sec" style="margin-top:48px">${head('muscles', COUNT('ready') + ' of 19 ready')}${stage(236)}
 <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:32px">${key()}</div>
 <div style="display:flex;justify-content:space-between;align-items:center;margin-top:32px;padding-top:24px;border-top:1px solid #262421"><div><div class="t13">both sides</div><div class="t11 i3" style="margin-top:4px">the split shows each<br>muscle once</div></div>${minis(80)}</div></div>
<div class="sec">${vials()}</div>${tail()}`;

/* R2: the figure is the first thing; a front / split / back switch; the ring, 63% and the button follow */
const R2 = `<div style="display:flex;justify-content:center;margin-top:8px"><div class="seg"><b>front</b><b class="on">split</b><b>back</b></div></div>
<div style="margin-top:24px">${stage(244)}</div><div style="margin-top:24px;display:flex;justify-content:center">${key()}</div>
<div class="sec" style="display:flex;gap:24px;align-items:center">${ring(152, 0)}<div><div class="d56">63%</div><div class="t15 i2" style="margin-top:8px">recovered<br>take it easy today</div></div></div>
<div style="margin-top:24px">${BTN}</div>
<div class="sec">${vials()}</div>${tail()}`;

/* R3: ring beside 63%, then the figure; the full front and back sit as a mirrored pair under it */
const R3 = `<div style="display:flex;gap:24px;align-items:center;margin-top:8px">${ring(144, 0)}<div><div class="d56">63%</div><div class="t15 i2" style="margin-top:8px">recovered<br>take it easy today</div></div></div>
<div style="margin-top:24px">${BTN}</div>
<div class="sec" style="margin-top:40px">${head('muscles', 'fill = recovered')}${stage(236)}
 <div style="margin-top:32px">${key()}</div></div>
<div class="sec">${head('front and back', 'every muscle')}<div style="display:flex;justify-content:center;gap:24px">${['front', 'back'].map(v => `<div style="text-align:center">${single(v, 152, 'r3' + v)}<div class="t11 i3" style="margin-top:8px">${v}</div></div>`).join('')}</div></div>
<div class="sec">${vials()}</div>${tail()}`;

const PAGES = { 1: page('R1', R1), 2: page('R2', R2, '63% recovered'), 3: page('R3', R3) };
for (const n in PAGES) { fs.mkdirSync(D + '/r' + n, { recursive: true }); fs.writeFileSync(D + '/r' + n + '/index.html', PAGES[n]) }
console.log('ok', COUNT('ready'), COUNT('mid'), COUNT('rest'));
