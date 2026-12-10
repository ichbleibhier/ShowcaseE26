/* Body tab, round T: minimal and editorial, in the app's own language (docs/native/redesign/editorial/editorial-liquid.png):
   flat black, huge lowercase cream display type ending in a full stop, one glass shape (G06) overlapping the type,
   hairline rows, big tabular number trios, one cream pill with the rainbow rim. No glow, no gradients, no 3D.
   The figure is flat: each muscle is a dark shape filled flat in cream up to its recovered %.
   T1 compact ring, 63%, button, then the figure. T2 giant 63 with the knot over it. T3 ring beside 63%, line-drawn figure.
   node build.js && node shoot.js. Data: ../../variations/r5/data.json + the fixture bodyLog. */
const fs = require('fs'); const D = __dirname;
const F = JSON.parse(fs.readFileSync(D + '/../../variations/figure.json'));
const DATA = JSON.parse(fs.readFileSync(D + '/../../variations/r5/data.json'));
const A = JSON.parse(fs.readFileSync(D + '/../r/anchors.json'));
const REC = DATA.rec, SETS = Object.fromEntries(Object.entries(DATA.sets).map(([k, v]) => [k, Math.round(v)]));
const state = g => REC[g] >= 85 ? 'ready' : REC[g] >= 50 ? 'mid' : 'rest';
const GROUPS = Object.keys(REC), COUNT = s => GROUPS.filter(g => state(g) === s).length;
const TIRED = DATA.totals.fat, FAT7 = DATA.trends.map(t => t.fat), SETS7 = DATA.trends.map(t => t.sets);
const DAYS = ['wed', 'thu', 'fri', 'sat', 'sun', 'mon', 'tue'];
const WT = [138, 137.6, 139.6, 139.8];
/* editorial tokens (mobile/src/ui/theme.ts E) */
const E = { bg: '#0A0A0A', ink: '#EBE6DC', ink2: '#BDB7AC', ink3: '#8C877E', hair: '#262421', green: '#9FD8B8', shape: '#1C1B19', line: '#3A3733' };
const FONTS = '../../../../../../assets/fonts/';
const css = `
@font-face{font-family:'Inter Display';src:url(${FONTS}InterDisplay-Bold.woff2) format('woff2');font-weight:700}
@font-face{font-family:'Inter Display';src:url(${FONTS}InterDisplay-ExtraBold.woff2) format('woff2');font-weight:800}
@font-face{font-family:'Instrument Sans';src:url(${FONTS}InstrumentSans.ttf) format('truetype');font-weight:400 700}
:root{--prism:linear-gradient(105deg,#ff4f4f 0%,#ffb13b 22%,#ffe86b 40%,#5fe0ff 66%,#6f7dff 86%,#c86bff 100%)}
*{box-sizing:border-box;margin:0;padding:0}html{background:${E.bg}}
body{width:393px;background:${E.bg};color:${E.ink};font:400 16px/23px 'Instrument Sans',sans-serif;-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums;font-feature-settings:"tnum" 1}
svg text{font-family:'Instrument Sans'}
/* ETYPE: displayXL 112/92, display 84/70, displayM 52/44, displayS 34/30, num 56, numS 34, title 17, body 16, callout 15, label 13 */
.dXL{font:800 112px/92px 'Inter Display';letter-spacing:-.065em}
.dM{font:800 52px/48px 'Inter Display';letter-spacing:-.065em}
.dS{font:800 34px/34px 'Inter Display';letter-spacing:-.06em}
.num{font:700 56px/56px 'Inter Display';letter-spacing:-.045em}
.numS{font:700 34px/36px 'Inter Display';letter-spacing:-.04em}
.title{font:600 17px/22px 'Instrument Sans'}
.body{font:400 16px/23px 'Instrument Sans'}
.call{font:400 15px/21px 'Instrument Sans';color:${E.ink2}}
.lab{font:500 13px/18px 'Instrument Sans';color:${E.ink3}}
.meta{font:500 13px/18px 'Instrument Sans';color:${E.ink2}}
.sb{position:fixed;top:0;left:0;right:0;height:54px;z-index:9;display:flex;justify-content:space-between;align-items:center;padding:8px 32px 0;font:600 17px 'Instrument Sans';background:${E.bg}}
.sb i{display:block;width:26px;height:12px;border:1.5px solid ${E.ink3};border-radius:4px;position:relative}.sb i:after{content:"";position:absolute;inset:1.5px 6px 1.5px 1.5px;background:${E.ink};border-radius:1px}
.page{padding:54px 22px 150px}
.hd{display:flex;justify-content:space-between;align-items:baseline;padding-top:16px}
.sec{margin-top:44px}
.row{display:flex;justify-content:space-between;align-items:baseline;padding:15px 0;border-top:1px solid ${E.hair}}
.btn{display:flex;align-items:center;justify-content:center;height:56px;border-radius:28px;border:1.5px solid transparent;background:linear-gradient(${E.ink},${E.ink}) padding-box,var(--prism) border-box;color:${E.bg};font:600 16px 'Instrument Sans'}
.bleed{margin:0 -22px}
.dock{position:fixed;left:16px;right:16px;bottom:34px;height:66px;border-radius:33px;padding:6px;display:flex;z-index:9;background:#121110;box-shadow:inset 0 0 0 .5px rgba(235,230,220,.16),0 14px 40px rgba(0,0,0,.55)}
.dock b{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:27px;font:500 11px/13px 'Instrument Sans';color:${E.ink2}}
.dock b.on{background:${E.ink};color:${E.bg};font-weight:600}
body.full{position:relative}body.full .dock,body.full .home{position:absolute}
.big .title{font-size:20px;line-height:26px}.big .body{font-size:18px;line-height:26px}.big .call{font-size:17px;line-height:24px}
.big .lab,.big .meta{font-size:15px;line-height:20px}.big .numS{font-size:44px;line-height:46px}.big .num{font-size:72px;line-height:72px}
.big .dS{font-size:46px;line-height:44px}.big .dM{font-size:76px;line-height:68px}.big .row{padding:20px 0}.big .sec{margin-top:64px}.big .btn{height:60px;border-radius:30px;font-size:17px}
.home{position:fixed;bottom:8px;left:50%;margin-left:-67px;width:134px;height:5px;border-radius:3px;background:${E.ink};z-index:10}
`;
const ICON = { today: '<path d="M13 3 6.4 13h4.6L9.3 21l8.3-11h-4.6L13 3Z"/>', history: '<circle cx="12" cy="12" r="8.2"/><path d="M12 8v4l3.3 2.2"/>', body: '<path d="M3 12h3.4l1.8-5.2 3 10.4 2-8.6 1.3 3.4H21"/>', plan: '<path d="M8 7h12M4 7h.01M8 12h12M4 12h.01M8 17h9M4 17h.01"/>', research: '<path d="M9.5 3h5M10 3v5.2L5.2 17.4A2 2 0 0 0 7 20.4h10a2 2 0 0 0 1.8-3L14 8.2V3"/><path d="M7.4 14h9.2"/>' };
const dock = `<nav class="dock">${Object.keys(ICON).map(k => `<b class="${k === 'body' ? 'on' : ''}"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>${k}</b>`).join('')}</nav><div class="home"></div>`;

/* ---------- flat figure ---------- */
const VB = { front: [0, 95, 727, 1280], back: [718, 95, 727, 1280] };
const P = l => l.map(d => `<path d="${d}"/>`).join('');
const H_OF = w => Math.round(w * 1280 / 727);
/* mode 'fill': dark shapes, flat cream to the recovered level (ready muscles fully cream).
   mode 'line': no fills except the ready muscles; everything else a hairline drawing. o.focus: only these muscles show */
function layers(view, u, mode, o = {}) {
  const all = Object.values(F.MM_REGIONS).map(r => r[view] || []).flat().concat(F.MM_INERT[view]);
  let defs = '', s = '';
  if (mode === 'line') s += `<g fill="none" stroke="${E.line}" stroke-width="2.4" stroke-linejoin="round">${P(all)}</g>`;
  else s += `<g fill="${E.bg}" stroke="${E.bg}" stroke-width="8" stroke-linejoin="round">${P(all)}</g><g fill="${E.shape}">${P(F.MM_INERT[view])}</g>`;
  for (const [k, r] of Object.entries(F.MM_REGIONS)) {
    const p = r[view] || []; if (!p.length || k === 'tibialis') continue;
    const g = F.RG[k]; const cl = F.MM_CLIP[k] && F.MM_CLIP[k][view];
    let wo = '', wc = '';
    if (cl) { const id = 'c' + k + u; defs += `<clipPath id="${id}">${cl.map(q => `<rect x="${q[0]}" y="${q[1]}" width="${q[2]}" height="${q[3]}"/>`).join('')}</clipPath>`; wo = `<g clip-path="url(#${id})">`; wc = '</g>' }
    const on = SETS[g] && (!o.focus || o.focus.includes(g));
    if (mode !== 'line') s += `${wo}<g fill="${E.shape}" stroke="${E.bg}" stroke-width="3" stroke-linejoin="round">${P(p)}</g>${wc}`;
    if (!on) continue;
    const col = o.focus ? E.green : E.ink;
    if (mode === 'line') { if (state(g) === 'ready') s += `${wo}<g fill="${col}" stroke="${E.bg}" stroke-width="3">${P(p)}</g>${wc}`; continue }
    const b = A[view][g].parts[k] || [A[view][g].x0, A[view][g].y0, A[view][g].x1, A[view][g].y1];
    const lvl = o.focus ? b[1] - 5 : b[3] - (b[3] - b[1]) * REC[g] / 100, mid = 'm' + k + u;
    defs += `<clipPath id="${mid}">${P(p)}</clipPath>`;
    s += `${wo}<g clip-path="url(#${mid})"><rect x="${b[0] - 6}" y="${lvl}" width="${b[2] - b[0] + 12}" height="${b[3] - lvl + 6}" fill="${col}"/></g>${wc}`;
  }
  return `<defs>${defs}</defs>${s}`;
}
const fig = (view, w, u, mode = 'fill', o) => `<svg viewBox="${VB[view].join(' ')}" width="${w}" height="${H_OF(w)}" style="display:block">${layers(view, u, mode, o)}</svg>`;
function split(w, u, mode = 'fill') {
  const half = 363.5;
  return `<svg viewBox="0 95 727 1280" width="${w}" height="${H_OF(w)}" style="display:block"><defs><clipPath id="hl${u}"><rect x="-20" y="0" width="${half + 20}" height="2000"/></clipPath><clipPath id="hr${u}"><rect x="${718 + half}" y="0" width="${half + 20}" height="2000"/></clipPath></defs>
  <g clip-path="url(#hl${u})">${layers('front', u + 'f', mode)}</g><g transform="translate(-718 0)"><g clip-path="url(#hr${u})">${layers('back', u + 'b', mode)}</g></g>
  <line x1="${half}" x2="${half}" y1="215" y2="1300" stroke="${E.bg}" stroke-width="4"/></svg>`;
}

/* ---------- pieces ---------- */
function tickRing(cx, cy, R) {
  const ON = Math.round(.63 * 60), k = R / 148;
  return [...Array(60)].map((_, i) => { const a = i / 60 * 2 * Math.PI - Math.PI / 2, maj = i % 5 === 0, r1 = (maj ? 132 : 136) * k, r2 = 148 * k;
    return `<line x1="${(cx + r1 * Math.cos(a)).toFixed(2)}" y1="${(cy + r1 * Math.sin(a)).toFixed(2)}" x2="${(cx + r2 * Math.cos(a)).toFixed(2)}" y2="${(cy + r2 * Math.sin(a)).toFixed(2)}" stroke="${i < ON ? E.ink : '#2A2825'}" stroke-width="${maj ? 2.5 : 2}" stroke-linecap="round"/>` }).join('');
}
const ring = (Dm, center = true) => { const kn = Math.round(Dm * .6); return `<div style="position:relative;width:${Dm}px;height:${Dm}px;${center ? 'margin:0 auto' : 'flex:none'}"><svg width="${Dm}" height="${Dm}" style="position:absolute;inset:0">${tickRing(Dm / 2, Dm / 2, Dm / 2 - 2)}</svg><img src="../../obj/g06-vibrant.png" width="${kn}" height="${kn}" style="position:absolute;left:${(Dm - kn) / 2}px;top:${(Dm - kn) / 2}px"></div>` };
const BTN = `<div class="btn">plan an easier workout</div>`;
const header = `<div class="hd"><span class="title">body</span><span class="meta">pull b next</span></div>`;
const trio = () => `<div style="display:flex;justify-content:space-between">${[[TIRED, 'tiredness'], [COUNT('ready'), 'muscles ready'], [2, 'workouts']].map(([n, l], i) => `<div style="text-align:${i === 0 ? 'left' : i === 2 ? 'right' : 'center'}"><div class="numS">${n}</div><div class="call">${l}</div></div>`).join('')}</div>`;
/* the body sentence: two short lines, the second in the one accent */
const sentence = () => `<div class="dS">chest and shoulders<br>need rest.</div><div class="call" style="margin-top:12px">fill shows how recovered each muscle is.</div>`;
/* the train-next moment: a giant display word, like the plan tab's "pull a." */
const trainNext = (small = false) => `<div class="lab">today, if you train</div><div class="${small ? 'dM' : 'dXL'}" style="margin-top:8px">pull b.</div><div class="body" style="margin-top:${small ? 16 : 36}px">your back and biceps are fully rested.</div>
 ${['upper back', 'rear shoulders', 'biceps'].map((n, i) => `<div class="row"${i === 0 ? ' style="margin-top:24px"' : ''}><span class="body">${n}</span><span class="meta" style="color:${E.green}">100%</span></div>`).join('')}<div style="border-top:1px solid ${E.hair}"></div>`;
/* week: seven slim flat capsules, filled flat by sets */
const week = (cw = 32, ch = 120) => `<div class="row" style="border:0;padding-top:0"><span class="title">last 7 days</span><span class="meta">70 sets · 4 workouts</span></div>
 <div style="display:flex;justify-content:space-between;margin-top:16px">${SETS7.map((v, i) => `<div style="width:${cw}px;text-align:center"><div style="position:relative;width:${cw}px;height:${ch}px;border-radius:${cw / 2}px;background:${E.shape};overflow:hidden">${v ? `<i style="position:absolute;left:0;right:0;bottom:0;height:${v / 20 * ch}px;background:${i === 5 ? E.ink : '#4A4641'}"></i>` : ''}</div><div class="lab" style="margin-top:8px;${i === 6 ? 'color:' + E.ink2 : ''}">${i === 6 ? 'today' : DAYS[i]}</div></div>`).join('')}</div>`;
/* plain editorial line: hairline grid, one point marked */
function line(vals, { w = 393, h = 120, lo, hi, last, sw = 2 }) {
  const L = 22, R = w - 22, T = 16, B = h - 16, X = i => L + i * (R - L) / (vals.length - 1), Y = v => B - (v - lo) / (hi - lo) * (B - T);
  const pts = vals.map((v, i) => [X(i), Y(v)]); let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], m = (a[0] + b[0]) / 2; d += ` C${m} ${a[1]} ${m} ${b[1]} ${b[0]} ${b[1]}` }
  const p = pts[pts.length - 1];
  return `<svg width="${w}" height="${h}" style="display:block;overflow:visible"><line x1="0" x2="${w}" y1="${B}" y2="${B}" stroke="${E.hair}"/><path d="${d}" fill="none" stroke="${E.ink}" stroke-width="${sw}" stroke-linecap="round"/><circle cx="${p[0]}" cy="${p[1]}" r="${sw + 3}" fill="${E.ink}"/></svg>`;
}
const trends = (h = 120, sw = 2) => `<div class="row" style="border:0;padding-top:0"><span class="title">tiredness</span><span class="meta">7 days</span></div>
 <div style="display:flex;align-items:baseline;gap:8px"><span class="num">${TIRED}</span><span class="call">of 100 · low</span></div><div class="bleed" style="margin-top:8px">${line(FAT7, { lo: 0, hi: 20, h, sw })}</div>
 <div class="row" style="border:0;margin-top:32px;padding-top:0"><span class="title">weight</span><span class="meta">since sep 17</span></div>
 <div style="display:flex;align-items:baseline;gap:8px"><span class="num">139.8</span><span class="call">lb · up 1.8</span></div><div class="bleed" style="margin-top:8px">${line(WT, { lo: 137, hi: 141, h, sw })}</div>`;
const page = (id, inner, cls = '') => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=393"><title>Body ${id}</title><style>${css}</style></head><body class="${cls}">
<div class="sb"><span>9:44</span><i></i></div><main class="page">${header}${inner}</main>${dock}</body></html>`;
const figBlock = (w, mode = 'fill') => `<div style="display:flex;justify-content:center">${split(w, 'f' + w + mode, mode)}</div><div class="lab" style="display:flex;justify-content:center;gap:${w / 2 - 20}px;margin-top:8px"><span>front</span><span>back</span></div>`;

/* T1: R1's order, editorial */
const T1 = `<div style="margin-top:24px">${ring(168)}</div>
<div style="text-align:center;margin-top:16px"><div class="num">63%</div><div class="call" style="margin-top:4px">recovered · take it easy today</div></div><div style="margin-top:24px">${BTN}</div>
<div class="sec">${sentence()}</div><div style="margin-top:24px">${figBlock(250)}</div>
<div class="sec">${trio()}</div>
<div class="sec">${trainNext()}</div>
<div class="sec">${week()}</div>
<div class="sec">${trends()}</div>`;

/* T2: the History-style hero: a giant 63 with the knot laid over it */
const T2 = `<div class="bleed" style="position:relative;height:260px;margin-top:8px;overflow:hidden">
 <svg width="196" height="196" style="position:absolute;right:6px;top:-6px">${tickRing(98, 98, 96)}</svg>
 <div style="position:absolute;left:14px;top:20px;font:800 236px/200px 'Inter Display';letter-spacing:-.07em">63<span style="font-size:56px;letter-spacing:-.04em;vertical-align:top;line-height:56px;margin-left:6px">%</span></div>
 <img src="../../obj/g06-vibrant.png" width="118" height="118" style="position:absolute;right:45px;top:33px"></div>
<div class="body" style="margin-top:0">recovered. take it easy today.</div><div style="margin-top:24px">${BTN}</div>
<div class="sec">${sentence()}</div><div style="margin-top:24px">${figBlock(250)}</div>
<div class="sec">${trio()}</div>
<div class="sec">${trainNext()}</div>
<div class="sec">${week()}</div>
<div class="sec">${trends()}</div>`;

/* T3: ring beside 63%, a line-drawn figure where only the ready muscles are solid */
const T3 = `<div style="display:flex;gap:16px;align-items:center;margin-top:24px;margin-left:-6px">${ring(168, false)}<div><div style="font:800 78px/72px 'Inter Display';letter-spacing:-.06em">63%</div><div class="call" style="margin-top:8px">recovered<br>take it easy today</div></div></div>
<div style="margin-top:28px">${BTN}</div>
<div class="sec"><div class="dS">your back<br>is ready.</div><div class="call" style="margin-top:16px">solid = ready to train.<br>chest and shoulders need rest.</div></div>
<div class="bleed" style="margin-top:32px;display:flex;justify-content:center;gap:4px">${['front', 'back'].map(v => `<div style="text-align:center">${fig(v, 190, 't3' + v, 'line')}<div class="lab" style="margin-top:8px">${v}</div></div>`).join('')}</div>
<div class="sec">${['tiredness', 'muscles ready', 'workouts this week'].map((l, i) => `<div class="row" style="align-items:center"><span class="body">${l}</span><span class="numS" style="${i === 1 ? 'color:' + E.green : ''}">${[TIRED, COUNT('ready') + '<span class="call" style="margin-left:6px">of 19</span>', '2<span class="call" style="margin-left:6px">of 6</span>'][i]}</span></div>`).join('')}<div style="border-top:1px solid ${E.hair}"></div></div>
<div class="sec">${trainNext(true)}</div>
<div class="sec">${week(40, 160)}</div>
<div class="sec">${trends(150, 3)}</div>`;

const PAGES = { 1: page('T1', T1), 2: page('T2', T2), 3: page('T3', T3, 'big') };
for (const n in PAGES) { fs.mkdirSync(D + '/t' + n, { recursive: true }); fs.writeFileSync(D + '/t' + n + '/index.html', PAGES[n]) }
console.log('ok');
