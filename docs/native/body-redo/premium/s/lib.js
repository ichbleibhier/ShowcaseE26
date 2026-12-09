/* Round S material engine: a lit dark-glass body with glowing liquid inside each muscle, plus glass orbs, tubes,
   a chambered week tube and a liquid line. Pure SVG: per-muscle specular dome and ambient occlusion
   (feSpecularLighting on the blurred muscle alpha), a rim light on the silhouette, a soft inner glow on the liquid. */
const fs = require('fs'); const D = __dirname;
const F = JSON.parse(fs.readFileSync(D + '/../../variations/figure.json'));
const DATA = JSON.parse(fs.readFileSync(D + '/../../variations/r5/data.json'));
const A = JSON.parse(fs.readFileSync(D + '/anchors.json'));

const REC = DATA.rec, SETS = Object.fromEntries(Object.entries(DATA.sets).map(([k, v]) => [k, Math.round(v)]));
const NAME = { chest: 'chest', delts_front: 'front shoulders', delts_side: 'side shoulders', delts_rear: 'rear shoulders', biceps: 'biceps', triceps: 'triceps', forearms: 'forearms', traps: 'traps', upper_back: 'upper back', lats: 'lats', lower_back: 'lower back', abs: 'abs', obliques: 'obliques', glutes: 'glutes', quads: 'quads', hams: 'hamstrings', calves: 'calves', adductors: 'inner thighs', neck: 'neck' };
const state = g => REC[g] >= 85 ? 'ready' : REC[g] >= 50 ? 'mid' : 'rest';
const C = { bg: '#0A0A0A', ink: '#EBE6DC', ink2: '#BDB7AC', ink3: '#8C877E', hair: '#262421', green: '#9FD8B8' };
/* liquid colours: [surface, body, deep]. ready glows mint; recovering a muted sea-green; needs rest a warm smoke */
const LQ = { ready: ['#E4FFF0', '#9FE3BD', '#3E8C66'], mid: ['#C9DDD1', '#7FA08E', '#33493E'], rest: ['#E6DCCF', '#A3988C', '#4C4640'], ink: ['#FFFFFF', '#E6E0D5', '#7E786F'] };

const VB = { front: [0, 95, 727, 1280], back: [718, 95, 727, 1280] };
const P = l => l.map(d => `<path d="${d}"/>`).join('');
const H_OF = w => Math.round(w * 1280 / 727);

/* shared filters, in user units of the figure viewBox */
const figFilters = u => `
<filter id="shell${u}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
 <feMorphology in="SourceAlpha" operator="erode" radius="5" result="er"/>
 <feGaussianBlur in="er" stdDeviation="14" result="b"/>
 <feSpecularLighting in="b" surfaceScale="5" specularConstant=".85" specularExponent="30" lighting-color="#fffaf0" result="s"><feDistantLight azimuth="225" elevation="52"/></feSpecularLighting>
 <feComposite in="s" in2="er" operator="in" result="si0"/><feGaussianBlur in="si0" stdDeviation="2" result="si"/>
 <feComponentTransfer in="si" result="sk"><feFuncA type="linear" slope=".6"/></feComponentTransfer>
 <feGaussianBlur in="SourceAlpha" stdDeviation="7" result="b2"/>
 <feComposite in="SourceAlpha" in2="b2" operator="arithmetic" k2="1.6" k3="-1.6" result="edge"/>
 <feFlood flood-color="#000" flood-opacity=".7"/><feComposite in2="edge" operator="in" result="ao"/>
 <feMerge><feMergeNode in="ao"/><feMergeNode in="sk"/></feMerge></filter>
<filter id="rim${u}" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
 <feOffset in="SourceAlpha" dx="7" dy="9" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="e"/>
 <feGaussianBlur in="e" stdDeviation="2.2" result="eb"/><feFlood flood-color="#F4FFF8" flood-opacity=".75"/><feComposite in2="eb" operator="in"/></filter>
<filter id="rim2${u}" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
 <feOffset in="SourceAlpha" dx="-5" dy="-3" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="e"/>
 <feGaussianBlur in="e" stdDeviation="3" result="eb"/><feFlood flood-color="#9FD8B8" flood-opacity=".35"/><feComposite in2="eb" operator="in"/></filter>
<filter id="glow${u}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="18"/></filter>
<filter id="soft${u}"><feGaussianBlur stdDeviation="2.5"/></filter>
<linearGradient id="glass${u}" gradientUnits="userSpaceOnUse" x1="150" y1="200" x2="600" y2="1300"><stop offset="0" stop-color="#262421"/><stop offset=".5" stop-color="#171615"/><stop offset="1" stop-color="#0F0E0D"/></linearGradient>
${Object.entries(LQ).map(([k, c]) => `<linearGradient id="lq${k}${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[1]}"/><stop offset=".55" stop-color="${c[1]}" stop-opacity=".92"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>`).join('')}
<linearGradient id="men${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;

/* one view's layers. o.focus: only these groups hold liquid (others dry glass) */
function layers(view, u, o = {}) {
  const all = Object.values(F.MM_REGIONS).map(r => r[view] || []).flat().concat(F.MM_INERT[view]);
  let defs = '', base = '', liquid = '', men = '', shell = '';
  for (const [k, r] of Object.entries(F.MM_REGIONS)) {
    const p = r[view] || []; if (!p.length || k === 'tibialis') continue;
    const g = F.RG[k]; const cl = F.MM_CLIP[k] && F.MM_CLIP[k][view];
    let wo = '', wc = '';
    if (cl) { const id = 'c' + k + u; defs += `<clipPath id="${id}">${cl.map(q => `<rect x="${q[0]}" y="${q[1]}" width="${q[2]}" height="${q[3]}"/>`).join('')}</clipPath>`; wo = `<g clip-path="url(#${id})">`; wc = '</g>' }
    base += `${wo}<g fill="url(#glass${u})">${P(p)}</g>${wc}`;
    shell += `${wo}<g fill="#000" filter="url(#shell${u})">${P(p)}</g>${wc}`;
    if (!SETS[g] || (o.focus && !o.focus.includes(g))) continue;
    const b = A[view][g].parts[k] || [A[view][g].x0, A[view][g].y0, A[view][g].x1, A[view][g].y1];
    const lvl = b[3] - (b[3] - b[1]) * REC[g] / 100, mid = 'm' + k + u, st = state(g);
    defs += `<clipPath id="${mid}">${P(p)}</clipPath>`;
    if (st === 'rest') liquid += `${wo}<g fill="#B5A898" opacity=".24">${P(p)}</g>${wc}`;
    liquid += `${wo}<g clip-path="url(#${mid})"><rect x="${b[0] - 8}" y="${lvl}" width="${b[2] - b[0] + 16}" height="${b[3] - lvl + 8}" fill="url(#lq${st}${u})"/></g>${wc}`;
    if (REC[g] < 98) men += `${wo}<g clip-path="url(#${mid})"><rect x="${b[0] - 8}" y="${lvl - 5}" width="${b[2] - b[0] + 16}" height="12" fill="url(#men${u})" opacity="${st === 'rest' ? .45 : .7}"/></g>${wc}`;
  }
  const sil = `<g fill="#000" stroke="#000" stroke-width="12" stroke-linejoin="round">${P(all)}</g>`;
  return { defs, all, html: `<g fill="#0C0B0A" stroke="#0C0B0A" stroke-width="10" stroke-linejoin="round">${P(all)}</g><g fill="#141312">${P(F.MM_INERT[view])}</g>${base}
   <g opacity=".42" filter="url(#glow${u})">${liquid}</g>${liquid}${men}${shell}<g fill="#000" filter="url(#shell${u})">${P(F.MM_INERT[view])}</g>
   <g filter="url(#rim${u})">${sil}</g><g filter="url(#rim2${u})">${sil}</g>` };
}
/* whole figure (front or back), or the split (front half | back half) */
function figure(kind, w, u, o = {}) {
  const H = H_OF(w);
  if (kind !== 'split') { const L = layers(kind, u, o); return `<svg viewBox="${VB[kind].join(' ')}" width="${w}" height="${H}" style="display:block;overflow:visible"><defs>${figFilters(u)}${L.defs}</defs>${L.html}</svg>` }
  const half = 363.5, Lf = layers('front', u + 'f', o), Lb = layers('back', u + 'b', o);
  return `<svg viewBox="0 95 727 1280" width="${w}" height="${H}" style="display:block;overflow:visible"><defs>${figFilters(u + 'f')}${figFilters(u + 'b')}${Lf.defs}${Lb.defs}
  <clipPath id="hl${u}"><rect x="-40" y="0" width="${half + 40}" height="2000"/></clipPath><clipPath id="hr${u}"><rect x="${718 + half}" y="0" width="${half + 40}" height="2000"/></clipPath></defs>
  <g clip-path="url(#hl${u})">${Lf.html}</g><g transform="translate(-718 0)"><g clip-path="url(#hr${u})">${Lb.html}</g></g>
  <line x1="${half}" x2="${half}" y1="225" y2="1300" stroke="#050505" stroke-width="3"/></svg>`;
}
/* a point on a muscle in px of a figure w wide */
function anchor(view, g, w, side, f = .3, fy = .5) {
  const b = A[view][g], s = w / 727, wd = b.x1 - b.x0;
  const x = side === 'L' ? b.x0 + f * wd : b.x1 - f * wd;
  return [(x - VB[view][0]) * s, (b.y0 + fy * (b.y1 - b.y0) - 95) * s];
}
/* the stage: a dark studio behind the body (spot + floor) */
const studio = (w, h, cx, cy) => `<svg width="${w}" height="${h}" style="position:absolute;left:0;top:0;pointer-events:none"><defs><radialGradient id="spot" cx="${cx}" cy="${cy}" r="${Math.min(w, h) * .5}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1E2622" stop-opacity=".9"/><stop offset=".55" stop-color="#121514" stop-opacity=".5"/><stop offset="1" stop-color="#0A0A0A" stop-opacity="0"/></radialGradient><radialGradient id="floor" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".9"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
 <rect width="${w}" height="${h}" fill="url(#spot)"/><ellipse cx="${cx}" cy="${h - 18}" rx="${w * .26}" ry="14" fill="url(#floor)"/></svg>`;

/* ---------- glass objects for the bottom half ---------- */
let gid = 0;
/* a glass orb holding liquid to fraction f */
function orb(D, f, kind = 'ink') {
  const id = 'o' + (gid++), r = D / 2, lvl = D - f * D, c = LQ[kind];
  return `<svg width="${D}" height="${D}" viewBox="0 0 ${D} ${D}" style="display:block;overflow:visible"><defs>
  <clipPath id="c${id}"><circle cx="${r}" cy="${r}" r="${r - 1.5}"/></clipPath>
  <radialGradient id="b${id}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#2A2826"/><stop offset=".7" stop-color="#121110"/><stop offset="1" stop-color="#0B0A0A"/></radialGradient>
  <linearGradient id="l${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>
  <radialGradient id="h${id}" cx=".32" cy=".22" r=".35"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <filter id="g${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${D * .08}"/></filter></defs>
  <circle cx="${r}" cy="${r + D * .06}" r="${r}" fill="#000" opacity=".6" filter="url(#g${id})"/>
  <circle cx="${r}" cy="${r}" r="${r}" fill="url(#b${id})"/>
  <g clip-path="url(#c${id})"><rect x="0" y="${lvl}" width="${D}" height="${D}" fill="${c[1]}" opacity=".5" filter="url(#g${id})"/><rect x="0" y="${lvl}" width="${D}" height="${D}" fill="url(#l${id})"/>
  <ellipse cx="${r}" cy="${lvl}" rx="${r}" ry="${Math.max(2, D * .05)}" fill="${c[0]}" opacity=".85"/></g>
  <circle cx="${r}" cy="${r}" r="${r - .75}" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="1.5"/>
  <circle cx="${r}" cy="${r}" r="${r}" fill="url(#h${id})"/>
  </svg>`;
}
/* a vertical glass tube (test tube when round = true) holding liquid to fraction f */
function tube(W, H, f, kind = 'ink', hi = false) {
  const id = 't' + (gid++), r = W / 2, lvl = H - f * H, c = LQ[kind];
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block;overflow:visible"><defs>
  <clipPath id="c${id}"><rect x="1.5" y="1.5" width="${W - 3}" height="${H - 3}" rx="${r - 1.5}"/></clipPath>
  <linearGradient id="b${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1F1D1B"/><stop offset=".35" stop-color="#151413"/><stop offset="1" stop-color="#0C0B0B"/></linearGradient>
  <linearGradient id="l${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c[2]}"/><stop offset=".3" stop-color="${c[1]}"/><stop offset=".75" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>
  <linearGradient id="v${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
  <filter id="g${id}" x="-150%" y="-50%" width="400%" height="200%"><feGaussianBlur stdDeviation="${W * .3}"/></filter></defs>
  ${f > 0 && hi ? `<rect x="0" y="${lvl}" width="${W}" height="${H - lvl}" rx="${r}" fill="${c[1]}" opacity=".35" filter="url(#g${id})"/>` : ''}
  <rect x="0" y="0" width="${W}" height="${H}" rx="${r}" fill="url(#b${id})"/>
  <g clip-path="url(#c${id})">${f > 0 ? `<rect x="0" y="${lvl}" width="${W}" height="${H}" fill="url(#l${id})"/><rect x="0" y="${lvl}" width="${W}" height="${H}" fill="url(#v${id})"/><ellipse cx="${r}" cy="${lvl}" rx="${r}" ry="${Math.max(1.5, W * .1)}" fill="${c[0]}" opacity=".9"/>` : ''}</g>
  <rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="${r - .75}" fill="none" stroke="rgba(255,255,255,.13)" stroke-width="1.5"/>
  <rect x="${W * .2}" y="${W * .35}" width="${Math.max(2, W * .14)}" height="${H - W * .9}" rx="${W * .07}" fill="#fff" opacity=".22"/>
  <rect x="${W * .7}" y="${W * .6}" width="${Math.max(1, W * .05)}" height="${H * .35}" rx="1" fill="#fff" opacity=".08"/></svg>`;
}
/* a horizontal glass tube split into chambers; vals[i] in 0..1; one chamber highlighted */
function chamberTube(W, H, vals, hiIdx, kind = 'ink') {
  const id = 'ct' + (gid++), n = vals.length, r = H / 2, cw = W / n, c = LQ[kind];
  let liq = '';
  vals.forEach((v, i) => { const x = i * cw, lvl = H - v * H, k = i === hiIdx ? kind : 'rest', cc = LQ[k]; if (v > 0) liq += `<rect x="${x + 1}" y="${lvl}" width="${cw - 2}" height="${H - lvl}" fill="url(#l${k}${id})"/><ellipse cx="${x + cw / 2}" cy="${lvl}" rx="${cw / 2 - 1}" ry="2.5" fill="${cc[0]}" opacity=".85"/>` });
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block;overflow:visible"><defs>
  <clipPath id="c${id}"><rect x="1.5" y="1.5" width="${W - 3}" height="${H - 3}" rx="${r - 1.5}"/></clipPath>
  <linearGradient id="b${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22201E"/><stop offset=".5" stop-color="#141312"/><stop offset="1" stop-color="#0C0B0B"/></linearGradient>
  ${['ink', 'rest', 'ready'].map(k => `<linearGradient id="l${k}${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${LQ[k][1]}"/><stop offset="1" stop-color="${LQ[k][2]}"/></linearGradient>`).join('')}
  <linearGradient id="s${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".25" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
  <filter id="g${id}" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="10"/></filter></defs>
  <rect x="${hiIdx * cw}" y="${H - vals[hiIdx] * H}" width="${cw}" height="${vals[hiIdx] * H}" fill="${c[1]}" opacity=".4" filter="url(#g${id})"/>
  <rect width="${W}" height="${H}" rx="${r}" fill="url(#b${id})"/>
  <g clip-path="url(#c${id})">${liq}${vals.slice(1).map((_, i) => `<rect x="${(i + 1) * cw - 1}" y="0" width="2" height="${H}" fill="#0A0A0A"/>`).join('')}<rect width="${W}" height="${H}" fill="url(#s${id})"/></g>
  <rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="${r - .75}" fill="none" stroke="rgba(255,255,255,.13)" stroke-width="1.5"/>
  <rect x="${r}" y="${H * .14}" width="${W - 2 * r}" height="${Math.max(2, H * .06)}" rx="1.5" fill="#fff" opacity=".2"/></svg>`;
}
/* a line drawn as a glowing liquid tube */
function liquidLine(vals, { w = 393, h = 168, lo, hi, grid = [], xl = [], hiLab, kind = 'ink', area = false }) {
  const id = 'll' + (gid++), L = 28, R = w - 28, T = 28, B = h - 36, c = LQ[kind];
  const X = i => L + i * (R - L) / (vals.length - 1), Y = v => B - (v - lo) / (hi - lo) * (B - T);
  const pts = vals.map((v, i) => [X(i), Y(v)]);
  let d = `M${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], m = (a[0] + b[0]) / 2; d += ` C${m} ${a[1]} ${m} ${b[1]} ${b[0]} ${b[1]}` }
  const last = pts[pts.length - 1];
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;overflow:visible"><defs>
  <linearGradient id="a${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[1]}" stop-opacity=".28"/><stop offset="1" stop-color="${c[1]}" stop-opacity="0"/></linearGradient>
  <linearGradient id="t${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c[2]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient>
  <filter id="g${id}" x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="7"/></filter></defs>
  ${grid.map(gv => `<line x1="0" x2="${w}" y1="${Y(gv)}" y2="${Y(gv)}" stroke="${C.hair}"/><text x="28" y="${Y(gv) - 8}" fill="${C.ink3}" font-size="11" font-weight="500">${gv}</text>`).join('')}
  ${area ? `<path d="${d} L${R} ${B} L${L} ${B}Z" fill="url(#a${id})"/>` : ''}
  <path d="${d}" fill="none" stroke="#000" stroke-width="16" stroke-linecap="round" opacity=".6" transform="translate(0 6)" filter="url(#g${id})"/>
  <path d="${d}" fill="none" stroke="${c[1]}" stroke-width="12" stroke-linecap="round" opacity=".35" filter="url(#g${id})"/>
  <path d="${d}" fill="none" stroke="#1A1917" stroke-width="13" stroke-linecap="round"/>
  <path d="${d}" fill="none" stroke="url(#t${id})" stroke-width="8" stroke-linecap="round"/>
  <path d="${d}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".55" transform="translate(0 -2)"/>
  <circle cx="${last[0]}" cy="${last[1]}" r="11" fill="#1A1917"/><circle cx="${last[0]}" cy="${last[1]}" r="8" fill="${c[1]}"/><circle cx="${last[0] - 2.5}" cy="${last[1] - 2.5}" r="2.6" fill="#fff" opacity=".9"/>
  <text x="${last[0] - 18}" y="${last[1] - 16}" text-anchor="end" fill="${C.ink}" font-size="13" font-weight="600">${hiLab}</text>
  ${xl.map(([i, t]) => `<text x="${X(i)}" y="${h - 8}" text-anchor="${i === 0 ? 'start' : i === vals.length - 1 ? 'end' : 'middle'}" fill="${i === vals.length - 1 ? C.ink2 : C.ink3}" font-size="11" font-weight="500">${t}</text>`).join('')}</svg>`;
}
module.exports = { F, DATA, REC, SETS, NAME, state, C, LQ, figure, anchor, studio, orb, tube, chamberTube, liquidLine, H_OF };
