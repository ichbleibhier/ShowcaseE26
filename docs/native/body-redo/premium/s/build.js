/* Body tab, round S: R1's layout (compact ring, 63%, button, the body on the first screen) made premium and 3D.
   node build.js && node shoot.js. Material engine in lib.js (lit dark glass, glowing liquid, rim light).
   S1 studio: the body under a spotlight with 4 big callouts (2 need rest, 2 ready); orbs, a chambered week tube, liquid lines.
   S2 one line: no callouts, one sentence and one tap example on the body; test tubes for the numbers and a 7-tube week rack.
   S3 chips: 3 glass chips sit on the muscles themselves; a ranked row of orbs; the week as a liquid tank. */
const fs = require('fs'); const D = __dirname;
const L = require('./lib.js');
const { REC, SETS, NAME, state, C, LQ, DATA } = L;
const GROUPS = Object.keys(REC), COUNT = s => GROUPS.filter(g => state(g) === s).length;
const TIRED = DATA.totals.fat, FAT7 = DATA.trends.map(t => t.fat), SETS7 = DATA.trends.map(t => t.sets);
const DAYS = ['wed', 'thu', 'fri', 'sat', 'sun', 'mon', 'tue'];
const WT = [['sep 17', 138], ['sep 24', 137.6], ['oct 6', 139.6], ['oct 17', 139.8]];
const NEXT = 'pull b', TRAIN = ['upper_back', 'delts_rear', 'biceps'];

const FONTS = '../../../../../../assets/fonts/';
const css = `
@font-face{font-family:'Inter Display';src:url(${FONTS}InterDisplay-Bold.woff2) format('woff2');font-weight:700}
@font-face{font-family:'Inter Display';src:url(${FONTS}InterDisplay-ExtraBold.woff2) format('woff2');font-weight:800}
@font-face{font-family:'Instrument Sans';src:url(${FONTS}InstrumentSans.ttf) format('truetype');font-weight:400 700}
:root{--bg:${C.bg};--ink:${C.ink};--ink2:${C.ink2};--ink3:${C.ink3};--green:${C.green};
--prism:linear-gradient(105deg,#ff4f4f 0%,#ffb13b 22%,#ffe86b 40%,#5fe0ff 66%,#6f7dff 86%,#c86bff 100%)}
*{box-sizing:border-box;margin:0;padding:0}
html{background:var(--bg)}
body{width:393px;background:var(--bg);color:var(--ink);font:400 15px/20px 'Instrument Sans',system-ui,sans-serif;-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums;font-feature-settings:"tnum" 1}
svg text{font-family:'Instrument Sans'}
/* type scale 56 / 34 / 22 / 17 / 15 / 13 / 11 */
.d56{font:700 56px/56px 'Inter Display';letter-spacing:-.045em}
.d34{font:800 34px/40px 'Inter Display';letter-spacing:-.04em}
.n34{font:700 34px/36px 'Inter Display';letter-spacing:-.035em}
.d22{font:800 22px/28px 'Inter Display';letter-spacing:-.03em}
.n22{font:700 22px/24px 'Inter Display';letter-spacing:-.02em}
.t17{font:600 17px/24px 'Instrument Sans'}
.t15{font:400 15px/20px 'Instrument Sans'}
.t13{font:500 13px/16px 'Instrument Sans'}
.t11{font:500 11px/16px 'Instrument Sans'}
.i2{color:var(--ink2)}.i3{color:var(--ink3)}.g{color:var(--green)}
.sb{position:fixed;top:0;left:0;right:0;height:54px;z-index:9;display:flex;justify-content:space-between;align-items:center;padding:8px 32px 0;font:600 17px 'Instrument Sans';background:linear-gradient(var(--bg) 70%,rgba(10,10,10,0))}
.sb i{display:block;width:26px;height:12px;border:1.5px solid var(--ink3);border-radius:4px;position:relative}.sb i:after{content:"";position:absolute;inset:1.5px 6px 1.5px 1.5px;background:var(--ink);border-radius:1px}
.page{padding:54px 24px 144px}
.hd{display:flex;justify-content:space-between;align-items:baseline;padding-top:8px;height:48px}
.sec{margin-top:64px}
.sh{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:24px}
.btn{display:flex;align-items:center;justify-content:center;height:56px;border-radius:28px;border:1.5px solid transparent;background:linear-gradient(var(--ink),var(--ink)) padding-box,var(--prism) border-box;color:var(--bg);font:600 17px 'Instrument Sans'}
.pill{display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 14px 0 12px;border-radius:16px;background:rgba(159,216,184,.10);box-shadow:inset 0 0 0 1px rgba(159,216,184,.28);font:500 13px/16px 'Instrument Sans';white-space:nowrap}
.pill i{width:8px;height:8px;border-radius:4px;background:var(--green);box-shadow:0 0 8px rgba(159,216,184,.8)}
.chip{position:absolute;padding:8px 12px;border-radius:16px;background:rgba(20,19,18,.72);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),inset 0 0 0 1px rgba(255,255,255,.08),0 8px 24px rgba(0,0,0,.5);white-space:nowrap}
.bleed{margin:0 -24px}
.dock{position:fixed;left:16px;right:16px;bottom:34px;height:66px;border-radius:33px;padding:6px;display:flex;z-index:9;background:#121110;box-shadow:inset 0 0 0 .5px rgba(235,230,220,.16),0 14px 40px rgba(0,0,0,.55)}
.dock b{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:27px;font:500 11px/13px 'Instrument Sans';color:var(--ink2)}
.dock b.on{background:var(--ink);color:var(--bg);font-weight:600}
body.full{position:relative}body.full .dock,body.full .home{position:absolute}
.home{position:fixed;bottom:8px;left:50%;margin-left:-67px;width:134px;height:5px;border-radius:3px;background:var(--ink);z-index:10}
`;
const ICON = { today: '<path d="M13 3 6.4 13h4.6L9.3 21l8.3-11h-4.6L13 3Z"/>', history: '<circle cx="12" cy="12" r="8.2"/><path d="M12 8v4l3.3 2.2"/>', body: '<path d="M3 12h3.4l1.8-5.2 3 10.4 2-8.6 1.3 3.4H21"/>', plan: '<path d="M8 7h12M4 7h.01M8 12h12M4 12h.01M8 17h9M4 17h.01"/>', research: '<path d="M9.5 3h5M10 3v5.2L5.2 17.4A2 2 0 0 0 7 20.4h10a2 2 0 0 0 1.8-3L14 8.2V3"/><path d="M7.4 14h9.2"/>' };
const dock = `<nav class="dock">${Object.keys(ICON).map(k => `<b class="${k === 'body' ? 'on' : ''}"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>${k}</b>`).join('')}</nav><div class="home"></div>`;

/* ---------- R1's top: compact ring, 63%, line, button ---------- */
function tickRing(cx, cy, R) {
  const ON = Math.round(.63 * 60), k = R / 148;
  return [...Array(60)].map((_, i) => { const a = i / 60 * 2 * Math.PI - Math.PI / 2, maj = i % 5 === 0, r1 = (maj ? 132 : 136) * k, r2 = 148 * k;
    return `<line x1="${(cx + r1 * Math.cos(a)).toFixed(2)}" y1="${(cy + r1 * Math.sin(a)).toFixed(2)}" x2="${(cx + r2 * Math.cos(a)).toFixed(2)}" y2="${(cy + r2 * Math.sin(a)).toFixed(2)}" stroke="${i < ON ? C.ink : '#2A2825'}" stroke-width="${maj ? 2.5 : 2}" stroke-linecap="round"/>` }).join('');
}
const top = () => `<div style="position:relative;width:184px;height:184px;margin:8px auto 0"><svg width="184" height="184" style="position:absolute;inset:0">${tickRing(92, 92, 90)}</svg><img src="../../obj/g06-vibrant.png" width="110" height="110" style="position:absolute;left:37px;top:37px"></div>
<div style="text-align:center;margin-top:16px"><div class="d56">63%</div><div class="t15 i2" style="margin-top:8px">recovered · take it easy today</div></div><div class="btn" style="margin-top:24px">plan an easier workout</div>`;

/* ---------- body stages ---------- */
const W = 393;
/* S1: spotlight + 4 big callouts in two columns (left: needs rest, front muscles; right: ready, back muscles) */
function stageCallouts(fw = 256) {
  const H = L.H_OF(fw), SH = H + 48, fx = (W - fw) / 2, top0 = 16;
  const left = [['chest', .42, .72], ['quads', .18, .42]], right = [['upper_back', .36, .6], ['delts_rear', .1, .55]];
  let under = '', dots = '', labs = '';
  const put = (list, side, view) => {
    const pts = list.map(([g, f, fy]) => { const [ax, ay] = L.anchor(view, g, fw, side, f, fy); return { g, X: fx + ax, Y: top0 + ay } }).sort((a, b) => a.Y - b.Y);
    let prev = -1e9;
    for (const p of pts) {
      const y = Math.max(p.Y, prev + 76); prev = y; const ready = state(p.g) === 'ready';
      labs += `<div style="position:absolute;${side === 'L' ? 'left:24px' : 'right:24px'};top:${y - 20}px;text-align:${side === 'L' ? 'left' : 'right'}"><div class="n34" style="color:${ready ? C.green : C.ink};${ready ? 'text-shadow:0 0 18px rgba(159,216,184,.45)' : ''}">${REC[p.g]}<span class="t13">%</span></div><div class="t13 i2" style="margin-top:2px">${NAME[p.g]}</div></div>`;
      const ex = side === 'L' ? 96 : W - 96, dy = Math.abs(p.Y - y), tx = side === 'L' ? Math.max(ex, p.X - dy) : Math.min(ex, p.X + dy);
      under += `<path d="M${ex} ${y - 2} L${tx} ${y - 2} L${p.X} ${p.Y}" fill="none" stroke="rgba(235,230,220,.25)"/>`;
      dots += `<circle cx="${p.X}" cy="${p.Y}" r="9" fill="${ready ? 'rgba(159,216,184,.18)' : 'rgba(235,230,220,.10)'}"/><circle cx="${p.X}" cy="${p.Y}" r="3.5" fill="${ready ? C.green : C.ink}"/>`;
    }
  };
  put(left, 'L', 'front'); put(right, 'R', 'back');
  return `<div class="bleed" style="position:relative;height:${SH}px">${L.studio(W, SH, W / 2, SH * .42)}
  <div class="t11 i3" style="position:absolute;left:24px;top:0;letter-spacing:.02em">needs rest</div><div class="t11 i3" style="position:absolute;right:24px;top:0;letter-spacing:.02em">ready</div>
  <svg width="${W}" height="${SH}" style="position:absolute;left:0;top:0">${under}</svg>
  <div style="position:absolute;left:${fx}px;top:${top0}px">${L.figure('split', fw, 's1')}</div>
  <svg width="${W}" height="${SH}" style="position:absolute;left:0;top:0">${dots}</svg>${labs}
  <div class="t11 i3" style="position:absolute;left:${fx}px;width:${fw / 2}px;top:${top0 + H + 4}px;text-align:center">front</div><div class="t11 i3" style="position:absolute;left:${fx + fw / 2}px;width:${fw / 2}px;top:${top0 + H + 4}px;text-align:center">back</div></div>`;
}
/* S2: one sentence, no callouts, one tapped example */
function stageQuiet(fw = 280) {
  const H = L.H_OF(fw), SH = H + 40, fx = (W - fw) / 2, top0 = 8;
  const [cx, cy] = L.anchor('front', 'chest', fw, 'L', .42, .6), X = fx + cx, Y = top0 + cy;
  return `<div class="bleed" style="position:relative;height:${SH}px">${L.studio(W, SH, W / 2, SH * .42)}
  <div style="position:absolute;left:${fx}px;top:${top0}px">${L.figure('split', fw, 's2')}</div>
  <svg width="${W}" height="${SH}" style="position:absolute;left:0;top:0"><circle cx="${X}" cy="${Y}" r="16" fill="none" stroke="rgba(235,230,220,.5)" stroke-width="1.5"/><circle cx="${X}" cy="${Y}" r="26" fill="none" stroke="rgba(235,230,220,.18)"/><path d="M${X - 26} ${Y} L48 ${Y}" stroke="rgba(235,230,220,.3)"/></svg>
  <div class="chip" style="left:16px;top:${Y - 34}px"><div class="n22">20<span class="t11">%</span></div><div class="t11 i2">chest</div></div>
  <div class="t11 i3" style="position:absolute;right:24px;top:${top0 + H - 24}px">tap any muscle</div></div>`;
}
/* S3: three glass chips placed on the muscles */
function stageChips(fw = 264) {
  const H = L.H_OF(fw), SH = H + 40, fx = (W - fw) / 2, top0 = 8;
  const chips = [['chest', 'front', 'L', .4, .62, -1], ['triceps', 'back', 'R', .06, .6, 1], ['upper_back', 'back', 'R', .36, .55, 1]];
  let html = '', marks = '', prevR = -1e9;
  const pts = chips.map(([g, v, sd, f, fy, dir]) => { const [ax, ay] = L.anchor(v, g, fw, sd, f, fy); return { g, dir, X: fx + ax, Y: top0 + ay } }).sort((a, b) => a.Y - b.Y);
  for (const p of pts) {
    let cy = p.Y; if (p.dir > 0) { cy = Math.max(p.Y, prevR + 72); prevR = cy }
    const ready = state(p.g) === 'ready', ex = p.dir < 0 ? 100 : W - 108, dy = Math.abs(cy - p.Y), tx = p.dir < 0 ? Math.max(ex, p.X - 10 - dy) : Math.min(ex, p.X + 10 + dy);
    marks += `<circle cx="${p.X}" cy="${p.Y}" r="4" fill="${ready ? C.green : C.ink}"/><circle cx="${p.X}" cy="${p.Y}" r="10" fill="none" stroke="${ready ? 'rgba(159,216,184,.5)' : 'rgba(235,230,220,.35)'}"/>`;
    marks += `<path d="M${ex} ${cy} L${tx} ${cy} L${p.X + (p.dir < 0 ? -10 : 10)} ${p.Y}" fill="none" stroke="rgba(235,230,220,.25)"/>`;
    html += `<div class="chip" style="${p.dir < 0 ? 'left:16px' : 'right:16px'};top:${cy - 26}px;text-align:${p.dir < 0 ? 'left' : 'right'}"><div class="n22" style="color:${ready ? C.green : C.ink}">${REC[p.g]}<span class="t11">%</span></div><div class="t11 i2">${NAME[p.g]}</div></div>`;
  }
  return `<div class="bleed" style="position:relative;height:${SH}px">${L.studio(W, SH, W / 2, SH * .42)}
  <div style="position:absolute;left:${fx}px;top:${top0}px">${L.figure('split', fw, 's3')}</div>
  <svg width="${W}" height="${SH}" style="position:absolute;left:0;top:0">${marks}</svg>${html}</div>`;
}
const legend = () => `<div class="t13 i2" style="display:flex;gap:16px;justify-content:center">${['ready', 'mid', 'rest'].map(s => `<span style="display:inline-flex;align-items:center;gap:8px"><i style="width:10px;height:10px;border-radius:5px;background:radial-gradient(circle at 35% 30%,${LQ[s][0]},${LQ[s][1]} 45%,${LQ[s][2]});${s === 'ready' ? 'box-shadow:0 0 8px rgba(159,216,184,.6)' : ''}"></i>${s === 'ready' ? 'ready' : s === 'mid' ? 'recovering' : 'needs rest'}</span>`).join('')}</div>`;

/* ---------- bottom half pieces ---------- */
const head = (t, meta) => `<div class="sh"><h2 class="d22">${t}</h2>${meta ? `<span class="t13 i3">${meta}</span>` : ''}</div>`;
/* train next as a hero: big words + a lit back figure where only the next workout's muscles hold liquid */
const trainHero = () => `<div class="bleed" style="position:relative;height:320px;overflow:hidden">${L.studio(W, 320, 300, 150)}
  <div style="position:absolute;right:-24px;top:8px">${L.figure('back', 176, 'tn', { focus: TRAIN })}</div>
  <div style="position:absolute;left:24px;top:40px;width:210px"><div class="t13 i3">${NEXT} is next</div><div class="d34" style="margin-top:8px">your back and biceps are ready</div>
  <div style="display:flex;flex-direction:column;gap:8px;margin-top:24px;align-items:flex-start">${TRAIN.map(g => `<span class="pill"><i></i>${NAME[g]}</span>`).join('')}</div></div></div>`;
const orbs = () => `<div style="display:flex;justify-content:space-between">${[[TIRED / 100, 'ink', TIRED, 'tiredness', 'of 100 · low'], [COUNT('ready') / 19, 'ready', COUNT('ready'), 'ready', 'of 19 muscles'], [2 / 6, 'ink', 2, 'workouts', 'of 6 this week']].map(([f, k, n, l, s]) => `<div style="width:96px;text-align:center">${L.orb(96, f, k)}<div class="n34" style="margin-top:16px;${k === 'ready' ? 'color:' + C.green : ''}">${n}</div><div class="t13">${l}</div><div class="t11 i3">${s}</div></div>`).join('')}</div>`;
const weekTube = () => `${head('last 7 days', '70 sets · 4 workouts')}<div class="t11" style="display:flex;margin-bottom:8px">${SETS7.map((v, i) => `<span style="flex:1;text-align:center;color:${i === 5 ? C.ink : C.ink3}">${v || ''}</span>`).join('')}</div>${L.chamberTube(345, 72, SETS7.map(v => v / 20), 5)}<div class="t11" style="display:flex;margin-top:8px">${DAYS.map((d, i) => `<span style="flex:1;text-align:center;color:${i >= 5 ? C.ink2 : C.ink3}">${i === 6 ? 'today' : d}</span>`).join('')}</div>`;
const weekRack = () => `${head('last 7 days', '70 sets · 4 workouts')}<div style="display:flex;justify-content:space-between;align-items:flex-end">${SETS7.map((v, i) => `<div style="text-align:center"><div class="t11 ${i === 5 ? '' : 'i3'}" style="height:16px;margin-bottom:8px">${v || ''}</div>${L.tube(36, 152, v / 20, i === 5 ? 'ink' : 'rest', i === 5)}<div class="t11 ${i === 6 ? '' : 'i3'}" style="margin-top:8px">${i === 6 ? 'today' : DAYS[i]}</div></div>`).join('')}</div>`;
const tubes = () => `<div style="display:flex;justify-content:space-between">${[[TIRED / 100, 'ink', TIRED, 'tiredness', 'of 100'], [COUNT('ready') / 19, 'ready', COUNT('ready'), 'ready', 'of 19 muscles'], [2 / 6, 'ink', 2, 'workouts', 'of 6 this week']].map(([f, k, n, l, s]) => `<div style="display:flex;gap:12px;align-items:flex-end">${L.tube(32, 128, f, k, true)}<div><div class="n34" style="${k === 'ready' ? 'color:' + C.green + ';text-shadow:0 0 18px rgba(159,216,184,.45)' : ''}">${n}</div><div class="t11 i3">${s}</div><div class="t13" style="margin-top:4px">${l}</div></div></div>`).join('')}</div>`;
/* the week as one liquid tank: sets per day as a liquid surface */
function weekTank() {
  /* honest per-day liquid: each day is a flat level; the surface only bends briefly between days */
  const w = 345, h = 150, cw = w / 7, t = cw * .16, ys = v => h - 14 - v / 20 * (h - 40);
  const lv = SETS7.map(ys); let d = `M0 ${lv[0]}`;
  for (let i = 0; i < 7; i++) { const x1 = (i + 1) * cw; if (i < 6) d += ` L${x1 - t} ${lv[i]} C${x1} ${lv[i]} ${x1} ${lv[i + 1]} ${x1 + t} ${lv[i + 1]}`; else d += ` L${w} ${lv[i]}` }
  const mx = 5.5 * cw, my = lv[5];
  return `${head('last 7 days', '70 sets · 4 workouts')}<div style="position:relative"><svg width="${w}" height="${h}" style="display:block;overflow:visible"><defs><clipPath id="tk"><rect x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" rx="28"/></clipPath>
  <linearGradient id="tkb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F1D1B"/><stop offset="1" stop-color="#0C0B0B"/></linearGradient><linearGradient id="tkl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${LQ.ink[1]}" stop-opacity=".85"/><stop offset="1" stop-color="${LQ.ink[2]}" stop-opacity=".5"/></linearGradient>
  <linearGradient id="tks" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".2" stop-color="#fff" stop-opacity="0"/></linearGradient><filter id="tkg"><feGaussianBlur stdDeviation="6"/></filter></defs>
  <rect width="${w}" height="${h}" rx="30" fill="url(#tkb)"/><g clip-path="url(#tk)"><path d="${d} L${w} ${h} L0 ${h}Z" fill="url(#tkl)"/><path d="${d}" fill="none" stroke="#fff" stroke-width="3" opacity=".6" filter="url(#tkg)"/><path d="${d}" fill="none" stroke="#fff" stroke-width="1.5" opacity=".9"/>
  ${[1, 2, 3, 4, 5, 6].map(i => `<line x1="${i * cw}" x2="${i * cw}" y1="0" y2="${h}" stroke="rgba(255,255,255,.05)"/>`).join('')}<rect width="${w}" height="${h}" fill="url(#tks)"/></g>
  <rect x=".75" y=".75" width="${w - 1.5}" height="${h - 1.5}" rx="29.25" fill="none" stroke="rgba(255,255,255,.13)" stroke-width="1.5"/>
  <circle cx="${mx}" cy="${my}" r="6" fill="#fff"/><text x="${mx}" y="${my - 14}" text-anchor="middle" fill="${C.ink}" font-size="13" font-weight="600">13 mon</text></svg>
  <div class="t11" style="display:flex;padding-top:8px">${DAYS.map((d, i) => `<span style="flex:1;text-align:center;color:${i === 6 ? C.ink2 : C.ink3}">${i === 6 ? 'today' : d}</span>`).join('')}</div></div>`;
}
const trends = (tired = true) => `${head('trends')}${tired ? `<div class="t13 i3">tiredness</div><div style="display:flex;align-items:baseline;gap:8px;margin-top:4px"><span class="n34">${TIRED}</span><span class="t15 i2">of 100 · low</span></div>
  <div class="bleed" style="margin-top:8px">${L.liquidLine(FAT7, { lo: 0, hi: 20, grid: [10, 20], xl: DAYS.map((d, i) => [i, i === 6 ? 'today' : d]), hiLab: 'today ' + TIRED, area: true })}</div><div style="height:40px"></div>` : ''}
  <div class="t13 i3">weight</div><div style="display:flex;align-items:baseline;gap:8px;margin-top:4px"><span class="n34">139.8</span><span class="t15 i2">lb · up 1.8 since sep 17</span></div>
  <div class="bleed" style="margin-top:8px">${L.liquidLine(WT.map(x => x[1]), { lo: 137, hi: 141, grid: [138, 140], xl: [[0, 'sep 17'], [3, 'oct 17']], hiLab: '139.8' })}</div>`;
const page = (id, inner) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=393"><title>Body ${id}</title><style>${css}</style></head><body>
<div class="sb"><span>9:44</span><i></i></div><main class="page"><div class="hd"><h1 class="d34">body</h1><span class="t13 i2">${NEXT} next</span></div>${top()}${inner}</main>${dock}</body></html>`;

const S1 = `<div style="margin-top:40px">${stageCallouts()}</div><div style="margin-top:16px">${legend()}</div>
<div class="sec">${trainHero()}</div>
<div class="sec" style="margin-top:40px">${orbs()}</div>
<div class="sec">${weekTube()}</div>
<div class="sec">${trends()}</div>`;

const S2 = `<div style="margin-top:40px"><div class="d22">chest and shoulders need rest.<br><span class="g" style="text-shadow:0 0 18px rgba(159,216,184,.4)">your back is ready.</span></div></div>
<div style="margin-top:16px">${stageQuiet()}</div><div style="margin-top:8px">${legend()}</div>
<div class="sec">${tubes()}</div>
<div class="sec">${trainHero()}</div>
<div class="sec">${weekRack()}</div>
<div class="sec">${trends(false)}</div>`;

/* S3 ranked: the three most tired as orbs filled to their recovery */
const ranked = () => `${head('most tired', 'fill = recovered')}<div style="display:flex;justify-content:space-between">${GROUPS.filter(g => SETS[g]).sort((a, b) => REC[a] - REC[b]).slice(0, 3).map(g => `<div style="width:96px;text-align:center">${L.orb(80, REC[g] / 100, 'rest')}<div class="n22" style="margin-top:12px">${REC[g]}<span class="t11">%</span></div><div class="t13 i2">${NAME[g]}</div></div>`).join('')}</div>`;
const S3 = `<div style="margin-top:40px">${stageChips()}</div><div style="margin-top:8px">${legend()}</div>
<div class="sec">${ranked()}</div>
<div class="sec">${trainHero()}</div>
<div class="sec">${weekTank()}</div>
<div class="sec">${trends()}</div>`;

const PAGES = { 1: page('S1', S1), 2: page('S2', S2), 3: page('S3', S3) };
for (const n in PAGES) { fs.mkdirSync(D + '/s' + n, { recursive: true }); fs.writeFileSync(D + '/s' + n + '/index.html', PAGES[n]) }
console.log('ok');
