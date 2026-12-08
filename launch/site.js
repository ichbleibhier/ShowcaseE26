/* ELEMENT 26 launch site. Plain JS, no libraries, no network. Every interaction has a job:
   logger = the app's set row; bar = plate maths; why = the progression rule; index = features. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => mq.matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const fmt = n => (Math.round(n * 100) / 100).toString();
  /* shared state for the baked bar and belt (declared first: the demos below call into them while the page builds) */
  const barCv = $('#barCanvas'), beltCv = $('#beltCanvas'), spr = {}, items = { '-1': [], '1': [] };
  let man = null, barWant = { list: [], u: 'lb' }, beltWant = { list: [], u: 'lb' }, barRaf = 0, beltRaf = 0, beltKick = -9, spritesState = 0;
  const calmNow = reduced() || (navigator.connection && navigator.connection.saveData) || /[?&]static\b/.test(location.search);

  /* ---------- entrances: only what is below the fold starts hidden ---------- */
  if (!reduced() && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    $$('section header, .demo, .beam, .big, .belt, .answer, .deck, .index').forEach((el, i) => {
      if (el.getBoundingClientRect().top < innerHeight) return;
      el.style.setProperty('--d', (i % 3) * .06 + 's'); el.classList.add('pre'); io.observe(el);
    });
  }

  /* ---------- hero: loop plays only when seen, lens follows a fine pointer ---------- */
  const art = $('#heroArt'), vid = $('video', art), lens = $('#lens'), lensImg = $('img', lens);
  if (vid && !reduced() && !(navigator.connection && navigator.connection.saveData)) {
    const vo = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting && !document.hidden) {
        if (!vid.src) vid.src = vid.dataset.src;
        vid.play().then(() => vid.classList.add('on')).catch(() => {});
      } else vid.pause();
    }), { threshold: .25 });
    addEventListener('load', () => setTimeout(() => vo.observe(art), 1200)); /* the still paints first; the loop comes after */
    document.addEventListener('visibilitychange', () => { if (document.hidden) vid.pause(); });
  }
  const Z = 1.7;
  const moveLens = (x, y) => {
    const r = art.getBoundingClientRect();
    const px = clamp(x - r.left, 0, r.width), py = clamp(y - r.top, 0, r.height);
    lens.style.left = px + 'px'; lens.style.top = py + 'px';
    lens.style.setProperty('--z', Z);
    lensImg.style.left = (-(px * Z) + 85) + 'px'; lensImg.style.top = (-(py * Z) + 85) + 'px';
  };
  if (!reduced()) {
    let raf = 0, last = null;
    art.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      last = e; lens.classList.add('on');
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; moveLens(last.clientX, last.clientY); });
    });
    art.addEventListener('pointerleave', () => lens.classList.remove('on'));
    art.addEventListener('keydown', e => { /* keyboard: Enter toggles the lens at the middle */
      if (e.key === 'Enter') { const r = art.getBoundingClientRect(); moveLens(r.left + r.width / 2, r.top + r.height * .45); lens.classList.toggle('on'); }
      if (e.key === 'Escape') lens.classList.remove('on');
    });
  }

  /* ---------- log a set ---------- */
  const setsEl = $('#sets'), verdict = $('#verdict'), restT = $('#restT'), restL = $('#restL');
  const LAST = [11, 12, 11, 10];
  const KG = 2.20462;
  let unit = 'lb';
  const sets = [105, 105, 105, 105].map((w, i) => ({ w, r: [12, 12, 12, 12][i], done: false }));
  const toU = lb => unit === 'lb' ? lb : Math.round(lb / KG * 2) / 2;
  const stepU = () => unit === 'lb' ? 5 : 2.5;
  function drawSets() {
    setsEl.innerHTML = '';
    sets.forEach((s, i) => {
      const li = document.createElement('li'); li.className = 'set' + (s.done ? ' done' : '');
      const wv = unit === 'lb' ? s.w : Math.round(s.w / KG * 2) / 2;
      li.innerHTML = `<span class="i">${i + 1}</span>
        <div class="val"><output aria-label="Set ${i + 1} load">${fmt(wv)}</output><small>${unit}</small>
          <div class="step"><button type="button" data-k="w" data-d="1" aria-label="Set ${i + 1} load up">▴</button><button type="button" data-k="w" data-d="-1" aria-label="Set ${i + 1} load down">▾</button></div></div>
        <div class="val"><output aria-label="Set ${i + 1} reps">${s.r}</output><small>reps</small>
          <div class="step"><button type="button" data-k="r" data-d="1" aria-label="Set ${i + 1} reps up">▴</button><button type="button" data-k="r" data-d="-1" aria-label="Set ${i + 1} reps down">▾</button></div></div>
        <button type="button" class="tick" aria-pressed="${s.done}" aria-label="Set ${i + 1} done"></button>`;
      li.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.classList.contains('tick')) { s.done = !s.done; buzz(8); onDone(i); if (s.done) dropPlate(); }
        else if (b.dataset.k === 'w') { s.w = Math.max(0, s.w + (stepU() * +b.dataset.d) * (unit === 'lb' ? 1 : KG)); s.w = unit === 'lb' ? s.w : Math.round(s.w / KG * 2) / 2 * KG; }
        else s.r = clamp(s.r + +b.dataset.d, 0, 40);
        const f = b.className.includes('tick') ? '.tick' : `[data-k="${b.dataset.k}"][data-d="${b.dataset.d}"]`;
        drawSets(); const nb = $$('.set', setsEl)[i].querySelector(f); nb && nb.focus({ preventScroll: true });
        summary();
      });
      setsEl.appendChild(li);
    });
  }
  /* rest clock: idle until a set is ticked, then counts down for real */
  const plus = $('#plus30'), ready = $('#ready');
  let restLeft = 0, tim = 0;
  const showRest = () => { restT.textContent = restLeft ? Math.floor(restLeft / 60) + ':' + String(restLeft % 60).padStart(2, '0') : '–:––'; };
  const idle = () => { clearInterval(tim); restLeft = 0; restL.textContent = 'Rest starts when you tick a set'; showRest(); plus.disabled = ready.disabled = true; restT.classList.add('mute'); };
  const tick = () => {
    if (document.hidden) return;
    restLeft = Math.max(0, restLeft - 1); showRest();
    if (!restLeft) { clearInterval(tim); restL.textContent = 'Ready when you are'; buzz(20); }
  };
  function startRest() { clearInterval(tim); restLeft = 90; restL.textContent = 'Rest'; plus.disabled = ready.disabled = false; restT.classList.remove('mute'); showRest(); tim = setInterval(tick, 1000); }
  plus.addEventListener('click', () => { restLeft += 30; restL.textContent = 'Rest'; showRest(); clearInterval(tim); tim = setInterval(tick, 1000); });
  ready.addEventListener('click', () => { idle(); const n = sets.findIndex(x => !x.done); if (n >= 0) { const t = $$('.tick', setsEl)[n]; t && t.focus(); } });
  function onDone(i) { if (sets[i].done) startRest(); else if (!sets.some(x => x.done)) idle(); }
  function summary() {
    const d = sets.filter(s => s.done);
    if (!d.length) { verdict.textContent = ''; return; }
    const vol = d.reduce((a, s) => a + s.w * s.r, 0);
    const bestNow = Math.max(...d.map(s => s.r));
    const beat = d.some((s, k) => s.r > LAST[sets.indexOf(s)] && s.w >= 105);
    const volTxt = unit === 'lb' ? Math.round(vol).toLocaleString('en-US') + ' lb' : Math.round(vol / KG).toLocaleString('en-US') + ' kg';
    verdict.innerHTML = `<strong>${d.length} of 4 sets done, ${volTxt} lifted.</strong> ` +
      (beat ? `<span class="ok">New best</span> on set ${sets.findIndex(s => s.done && s.r > LAST[sets.indexOf(s)] && s.w >= 105) + 1}: more reps than last time at the same weight or more.`
            : `Match or beat last time (${LAST.join(', ')}) at ${fmt(toU(105))} ${unit} and the app marks it.`);
  }
  $$('.unit [data-u]').forEach(b => b.addEventListener('click', () => {
    unit = b.dataset.u; $$('.unit [data-u]').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('#lastLine').textContent = `Last time ${fmt(toU(105))} × ${LAST.join(', ')}. Aim for 12.`;
    drawSets(); summary();
  }));
  drawSets(); idle();

  /* ---------- the bar: plate maths ---------- */
  const SYS = {
    lb: { bar: 45, plates: [45, 35, 25, 10, 5, 2.5], min: 45, max: 405, step: 5, def: 225 },
    kg: { bar: 20, plates: [25, 20, 15, 10, 5, 2.5, 1.25], min: 20, max: 200, step: 2.5, def: 100 }
  };
  let bsys = 'lb';
  const range = $('#target'), beam = $('#beam');
  function perSide(total) {
    const S = SYS[bsys]; let left = (total - S.bar) / 2; const out = [];
    S.plates.forEach(p => { while (left + 1e-9 >= p) { out.push(p); left -= p; } });
    return { out, short: Math.round(left * 2 * 100) / 100 };
  }
  function drawBar() {
    const S = SYS[bsys], total = +range.value, { out, short } = perSide(total);
    $('#bigN').textContent = fmt(total); $('#bigU').textContent = bsys;
    const hmax = S.plates[0];
    const H = p => 60 + 150 * (p / hmax), W = p => 12 + 16 * (p / hmax);
    let x = 330, g = '';
    const rects = [];
    out.forEach((p, i) => { rects.push({ p, i, off: out.slice(0, i).reduce((a, q) => a + W(q) + 3, 0) }); });
    const tone = p => { const t = 0.35 + 0.65 * (p / hmax); return `rgb(${Math.round(235 * t)},${Math.round(230 * t)},${Math.round(220 * t)})`; };
    let svg = `<line x1="20" x2="620" y1="140" y2="140" stroke="#3a3733" stroke-width="10" stroke-linecap="round"/>
      <rect x="296" y="124" width="48" height="32" rx="6" fill="#262421"/>`;
    [-1, 1].forEach(side => rects.forEach(r => {
      const w = W(r.p), h = H(r.p), cx = 320 + side * (46 + r.off + w / 2);
      svg += `<rect class="plate" style="animation-delay:${r.i * 40}ms" x="${cx - w / 2}" y="${140 - h / 2}" width="${w}" height="${h}" rx="5" fill="${tone(r.p)}"/>`;
    }));
    beam.innerHTML = svg;
    beam.setAttribute('aria-label', out.length ? `The bar loaded to ${fmt(total)} ${bsys}, each side ${out.join(', ')}` : `The empty bar, ${S.bar} ${bsys}`);
    const txt = out.length ? out.join(' + ') : 'nothing, just the bar';
    setBarLoad(out, bsys);
    $('#per').innerHTML = `Each side: <b>${txt}</b>` + (short > 0 ? `<br><span class="mute">With these plates the closest you can load below ${fmt(total)} is ${fmt(total - short)} ${bsys}.</span>` : '');
  }
  range.addEventListener('input', drawBar);
  $$('[data-bu]').forEach(b => b.addEventListener('click', () => {
    bsys = b.dataset.bu; $$('[data-bu]').forEach(x => x.setAttribute('aria-pressed', x === b));
    const S = SYS[bsys]; range.min = S.min; range.max = S.max; range.step = S.step; range.value = S.def;
    $('#bw').previousElementSibling.textContent = `Bodyweight, ${bsys}`; $('#blt').previousElementSibling.textContent = `On the belt, ${bsys}`;
    $('#bw').value = bsys === 'lb' ? 180 : 80; $('#blt').value = bsys === 'lb' ? 25 : 10;
    drawBar(); belt();
  }));
  function belt() {
    const a = parseFloat($('#bw').value.replace(',', '.')), b = parseFloat($('#blt').value.replace(',', '.'));
    const ok = isFinite(a) && isFinite(b) && a >= 0 && b >= 0;
    $('#beltOut').textContent = ok ? fmt(a + b) + ' ' + bsys : 'Enter two numbers';
    /* a belt only takes whole plates: say what can actually hang from it */
    const list = []; let left = ok ? b : 0; SYS[bsys].plates.forEach(p => { while (left + 1e-9 >= p) { list.push(p); left -= p; } });
    left = Math.round(left * 100) / 100;
    $('#beltNote').textContent = !ok ? '' : b === 0 ? 'Nothing on the belt.' : left > 0
      ? `With these plates you can hang ${fmt(b - left)} ${bsys}, not ${fmt(b)}. The closest step below is ${fmt(b - left)}.`
      : `Hangs as ${list.join(' + ')}.`;
    setBelt(list, bsys);
  }
  $('#bw').addEventListener('input', belt); $('#blt').addEventListener('input', belt);
  drawBar(); belt();

  /* ---------- why +5: the rule, as the reader can change it ---------- */
  const SESS = [{ d: 'Mon 23 Nov', r: 12, e: 8 }, { d: 'Fri 27 Nov', r: 12, e: 8 }, { d: 'Tue 1 Dec', r: 12, e: 9 }];
  const TOP = 12, TGT = 8, LOAD = 105;
  const box = $('#sessions');
  SESS.forEach((s, i) => {
    const row = document.createElement('div'); row.className = 'sess';
    row.innerHTML = `<span class="d">${s.d}</span>
      <div class="val"><output aria-label="Session ${i + 1} last set reps">${s.r}</output><small>reps</small><div class="step"><button type="button" data-i="${i}" data-k="r" data-d="1" aria-label="Session ${i + 1} reps up">▴</button><button type="button" data-i="${i}" data-k="r" data-d="-1" aria-label="Session ${i + 1} reps down">▾</button></div></div>
      <div class="val"><output aria-label="Session ${i + 1} effort">${s.e}</output><small>effort</small><div class="step"><button type="button" data-i="${i}" data-k="e" data-d="1" aria-label="Session ${i + 1} effort up">▴</button><button type="button" data-i="${i}" data-k="e" data-d="-1" aria-label="Session ${i + 1} effort down">▾</button></div></div>
      <span class="mark" aria-hidden="true"></span>`;
    box.appendChild(row);
  });
  function why() {
    const rows = $$('.sess', box); let n = 0;
    SESS.forEach((s, i) => {
      const earns = s.r >= TOP && s.e <= TGT; if (earns) n++;
      const m = rows[i].querySelector('.mark'); m.textContent = earns ? '✓' : '·'; m.classList.toggle('y', earns);
      rows[i].querySelectorAll('output')[0].textContent = s.r; rows[i].querySelectorAll('output')[1].textContent = s.e;
    });
    const ans = $('#answer'), rs = $('#reason');
    if (n >= 2) {
      ans.innerHTML = `<span class="ok">+5 lb.</span> ${LOAD + 5} next.`;
      rs.textContent = `${n} of your last 3 sessions finished the last set at ${TOP} reps or more, at effort ${TGT} or easier. That is the bar for a raise.`;
    } else {
      const bad = SESS.map((s, i) => ({ s, i })).filter(x => !(x.s.r >= TOP && x.s.e <= TGT))[0];
      ans.textContent = `Stay at ${LOAD}.`;
      const why1 = bad.s.r < TOP ? `the last set got ${bad.s.r} reps and the top of the range is ${TOP}` : `the last set was effort ${bad.s.e} and the plan asks for ${TGT} or easier`;
      rs.textContent = `Only ${n} of 3 sessions earned a raise. On ${bad.s.d}, ${why1}. Two of three have to.`;
    }
  }
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const s = SESS[+b.dataset.i], k = b.dataset.k;
    s[k] = clamp(s[k] + +b.dataset.d, k === 'r' ? 0 : 5, k === 'r' ? 30 : 10);
    why(); const f = `[data-i="${b.dataset.i}"][data-k="${k}"][data-d="${b.dataset.d}"]`; box.querySelector(f).focus({ preventScroll: true });
  });
  why();

  /* ---------- features: one image follows the open row (focus or hover or tap) ---------- */
  const rows = $$('.row'), fi = $('#featImg');
  const imgs = new Map();
  rows.forEach(r => {
    const src = r.dataset.img, im = new Image(); im.alt = ''; im.decoding = 'async';
    im.loading = 'lazy'; im.src = 'img/' + src; if (r.hasAttribute('data-shot')) im.className = 'shot';
    fi.appendChild(im); imgs.set(r, im);
  });
  function open(r) {
    rows.forEach(x => x.setAttribute('aria-expanded', x === r));
    imgs.forEach((im, x) => im.classList.toggle('on', x === r));
  }
  rows.forEach(r => {
    r.addEventListener('click', () => open(r));
    r.addEventListener('focus', () => { if (fine.matches) open(r); });
    r.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') open(r); });
  });
  open(rows[0]);

  /* ---------- screens deck: buttons and counter, native scroll underneath ---------- */
  const deck = $('#deck'), figs = $$('figure', deck), dn = $('#deckN');
  const cur = () => { const c = deck.scrollLeft + deck.clientWidth / 2; let b = 0, bd = 1e9; figs.forEach((f, i) => { const d = Math.abs(f.offsetLeft + f.offsetWidth / 2 - c); if (d < bd) { bd = d; b = i; } }); return b; };
  const go = d => figs[clamp(cur() + d, 0, figs.length - 1)].scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
  $('#prev').addEventListener('click', () => go(-1)); $('#next').addEventListener('click', () => go(1));
  deck.addEventListener('scroll', () => { dn.textContent = (cur() + 1) + ' of ' + figs.length; }, { passive: true });
  deck.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { go(1); e.preventDefault(); } if (e.key === 'ArrowLeft') { go(-1); e.preventDefault(); } });

  /* ---------- type motion: display words settle into place once; ledes reveal line by line ---------- */
  const GLYPHS = 'abcdefghijklmnopqrstuvwxyz0123456789.';
  function scramble(el) {
    const final = el.textContent; if (!final.trim()) return;
    el.setAttribute('aria-label', final); el.removeAttribute('role');
    el.innerHTML = '<span class="sc" aria-hidden="true"></span>'; const sc = $('.sc', el);
    const n = final.length, t0 = performance.now(), dur = 520 + n * 38;
    (function step(now) {
      const p = clamp((now - t0) / dur, 0, 1), settled = Math.floor(p * n * 1.15);
      let o = ''; for (let i = 0; i < n; i++) { const c = final[i]; o += (i < settled || c === ' ' || c === '’' || c === '+' || c === '?') ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]; }
      sc.textContent = o; if (p < 1) requestAnimationFrame(step); else sc.textContent = final;
    })(t0);
  }
  function splitLines(el) {
    const words = el.textContent.trim().split(/\s+/); el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map(w => '<span class="w">' + w + '</span>').join(' ');
    const ws = $$('.w', el); let lines = [], cy = null;
    ws.forEach(w => { const y = w.offsetTop; if (cy === null || Math.abs(y - cy) > 4) { lines.push([]); cy = y; } lines[lines.length - 1].push(w.textContent); });
    el.innerHTML = '<span aria-hidden="true">' + lines.map((l, i) => '<span class="ln"><span style="--ld:' + (i * .09) + 's">' + l.join(' ') + '</span></span>').join('') + '</span>';
  }
  if (!reduced() && 'IntersectionObserver' in window) {
    const settle = () => {
      const targets = $$('section header h2.disp'), leds = $$('section header .lede');
      leds.forEach(splitLines);
      const io2 = new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting) return; io2.unobserve(e.target);
        if (e.target.matches('h2')) scramble(e.target); else e.target.classList.add('lines-in');
      }), { rootMargin: '0px 0px -10% 0px' });
      [...targets, ...leds].forEach(t => { if (t.getBoundingClientRect().top > innerHeight * .9) io2.observe(t); else if (t.matches('.lede')) t.classList.add('lines-in'); });
    };
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(settle);
  }

  /* ---------- the why section's measuring ring: true numbers, drawn as you scroll ---------- */
  const hud = $('#hud'), slotWhy = $('#slotWhy');
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); (p || hud).appendChild(e); return e; };
  let ringEl = null, hudParts = null;
  function buildHud() {
    const r = slotWhy.getBoundingClientRect(); const cx = r.width / 2, cy = r.height / 2, R = Math.min(r.height * .35, r.width * .3);
    hud.innerHTML = ''; hud.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
    mk('circle', { class: 'dash', cx, cy, r: R * 1.22 });
    ringEl = mk('circle', { class: 'ring', cx, cy, r: R * 1.1, pathLength: 1, 'stroke-dasharray': '0 1', transform: `rotate(-90 ${cx} ${cy})` });
    mk('line', { class: 'thin', x1: cx - R * 1.35, x2: cx + R * 1.35, y1: cy, y2: cy }); mk('line', { class: 'thin', x1: cx, x2: cx, y1: cy - R * 1.35, y2: cy + R * 1.35 });
    for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, l = i % 6 === 0 ? 10 : 5, r1 = R * 1.1 + 4; mk('line', { class: 'thin', x1: cx + Math.cos(a) * r1, y1: cy + Math.sin(a) * r1, x2: cx + Math.cos(a) * (r1 + l), y2: cy + Math.sin(a) * (r1 + l) }); }
    const lab = (x, y, t, anchor) => { const e = mk('text', { x, y, 'text-anchor': anchor || 'start' }); e.textContent = t; return e; };
    /* diameter: a dimension line across the plate; hole: the bar's 50 mm sleeve; the load of the demo plate */
    mk('line', { class: 'thin', x1: cx - R, x2: cx + R, y1: cy + R * 1.5, y2: cy + R * 1.5 });
    mk('line', { class: 'thin', x1: cx - R, x2: cx - R, y1: cy + R * 1.45, y2: cy + R * 1.55 }); mk('line', { class: 'thin', x1: cx + R, x2: cx + R, y1: cy + R * 1.45, y2: cy + R * 1.55 });
    lab(cx, cy + R * 1.5 + 18, 'Ø 450 mm, a full-size plate', 'middle');
    lab(cx + R * 1.42, cy - R * .2, 'hole Ø 50 mm'); lab(cx + R * 1.42, cy - R * .2 + 16, 'fits the 50 mm sleeve');
    lab(cx - R * 1.42, cy - R * .2, '45 lb = 20.4 kg', 'end');
    hudParts = { R };
  }
  function drawHud() {
    if (!ringEl) return; const r = slotWhy.getBoundingClientRect();
    const p = clamp((innerHeight * .85 - r.top) / (r.height + innerHeight * .35), 0, 1);
    ringEl.setAttribute('stroke-dasharray', p + ' 1');
  }

  function cfgUI() {
    let cu = 'lb', cr = 'clear', cw = 45;
    const W = { lb: [45, 35, 25, 10, 5, 2.5], kg: [25, 20, 15, 10, 5, 2.5] };
    const box = $('#cfgW'), out = $('#cfgOut'), cv = $('#cfgVideo');
    const full = (w, u) => (u === 'lb' ? w === 45 : w >= 20);
    const draw = () => {
      box.innerHTML = W[cu].map(w => `<button type="button" data-cw="${w}" aria-pressed="${w === cw}">${w} ${cu}</button>`).join('');
      const lb = cu === 'lb' ? cw : cw * 2.20462, kg = cu === 'kg' ? cw : cw / 2.20462;
      out.innerHTML = `<b>${cw} ${cu} plate.</b> ${cu === 'lb' ? fmt(Math.round(kg * 10) / 10) + ' kg' : fmt(Math.round(lb * 10) / 10) + ' lb'}. ` +
        (full(cw, cu) ? 'A full-size plate is 450 mm across.' : 'Smaller plates are smaller across; sizes vary by maker.');
      $$('[data-cu]').forEach(b => b.setAttribute('aria-pressed', b.dataset.cu === cu)); $$('[data-cr]').forEach(b => b.setAttribute('aria-pressed', b.dataset.cr === cr));
      const src = `video/cfg/${cu}-${cw}-${cr}.mp4`;
      if (cv && cv.getAttribute('src') !== src) { cv.setAttribute('src', src); cv.load(); if (!reduced()) cv.play().catch(() => {}); }
    };
    $('.cfg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.cu) { cu = b.dataset.cu; cw = W[cu][0]; } if (b.dataset.cr) cr = b.dataset.cr; if (b.dataset.cw) cw = +b.dataset.cw; draw(); const f = b.dataset.cw ? `[data-cw="${cw}"]` : null; if (f) $(f, box).focus(); });
    /* drag sideways (or arrow keys) turns the loop; it plays again on release */
    const sl = $('#slotClose'); let sx = 0, dragging = false;
    const step = f => { if (!cv.duration) return; cv.currentTime = ((cv.currentTime + f * cv.duration) % cv.duration + cv.duration) % cv.duration; };
    sl.addEventListener('pointerdown', e => { dragging = true; sx = e.clientX; cv.pause(); try { sl.setPointerCapture(e.pointerId); } catch (x) {} });
    sl.addEventListener('pointermove', e => { if (!dragging) return; step(-(e.clientX - sx) / sl.clientWidth); sx = e.clientX; });
    const end = () => { if (dragging) { dragging = false; if (!reduced()) cv.play().catch(() => {}); } };
    sl.addEventListener('pointerup', end); sl.addEventListener('pointercancel', end);
    sl.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { step(.06); e.preventDefault(); } if (e.key === 'ArrowLeft') { step(-.06); e.preventDefault(); } });
    draw(); return draw;
  }
  const cfgDraw = cfgUI();
  $('#flipBtn2').addEventListener('click', () => $('#cfgWrap').classList.toggle('flipped'));
  document.documentElement.classList.add('baked');

  /* ---------- the bar and the belt: baked plate sprites (the app's glass renderer), stacked in 2D ---------- */
  function fit(cv) { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); const w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } return { w: r.width, h: r.height, d }; }
  function loadSprites() {
    if (spritesState) return; spritesState = 1;
    fetch('img/bar/manifest.json').then(r => r.json()).then(m => Promise.all(Object.keys(m.sprites).map(k => new Promise(res => { const im = new Image(); im.onload = im.onerror = res; im.src = 'img/bar/' + k + '.webp'; spr[k] = im; }))).then(() => {
      man = m; spritesState = 2; document.documentElement.classList.add('baked-bar'); setBarLoad(barWant.list, barWant.u); setBelt(beltWant.list, beltWant.u); })).catch(() => { spritesState = 0; });
  }
  function setBarLoad(list, u) {
    barWant = { list, u }; barCv.dataset.load = list.join('+'); if (spritesState < 2) { loadSprites(); return; }
    [-1, 1].forEach(side => {
      const arr = items[side]; arr.length = Math.min(arr.length, list.length);
      list.forEach((p, i) => { const key = u + '-' + p; if (!arr[i] || arr[i].key !== key) arr[i] = { key, e: calm() ? 0 : 260, v: 0 }; });
    });
    if (!barRaf) barRaf = requestAnimationFrame(drawBar2d);
  }
  const calm = () => calmNow;
  let lastB = 0;
  function drawBar2d(now) {
    barRaf = 0; if (spritesState < 2) return; const dt = Math.min(.04, (now - lastB) / 1000 || .016); lastB = now;
    const { w, h, d } = fit(barCv), ctx = barCv.getContext('2d'); ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, w, h);
    const k = Math.min(h * .6 / 300, w / 1150), cx = w / 2, cy = h / 2, ax = man.axis[0], ay = man.axis[1], L = Math.hypot(ax, ay), ux = ax / L, uy = ay / L, vx = -uy, vy = ux;
    /* the bar: a steel shaft along the plates' axis */
    const half = w * .48, g = ctx.createLinearGradient(cx - vx * 8 * k, cy - vy * 8 * k, cx + vx * 8 * k, cy + vy * 8 * k);
    g.addColorStop(0, '#3a3733'); g.addColorStop(.45, '#ebe6dc'); g.addColorStop(1, '#4a463f');
    ctx.lineCap = 'round'; ctx.strokeStyle = g; ctx.lineWidth = 15 * k; ctx.beginPath(); ctx.moveTo(cx - ux * half, cy - uy * half); ctx.lineTo(cx + ux * half, cy + uy * half); ctx.stroke();
    ctx.lineWidth = 24 * k; ctx.strokeStyle = g; ctx.beginPath(); ctx.moveTo(cx + ux * 170 * k, cy + uy * 170 * k); ctx.lineTo(cx + ux * half, cy + uy * half); ctx.moveTo(cx - ux * 170 * k, cy - uy * 170 * k); ctx.lineTo(cx - ux * half, cy - uy * half); ctx.stroke();
    ctx.globalCompositeOperation = 'lighten'; let moving = false;
    [-1, 1].forEach(side => { let dist = 190;
      items[side].forEach(it => { const m = man.sprites[it.key]; if (!m) return; const spring = -it.e * 150 - it.v * 17; it.v += spring * dt; it.e += it.v * dt;
        if (Math.abs(it.e) < .3 && Math.abs(it.v) < .5) { it.e = 0; it.v = 0; } else moving = true;
        const c = dist + m.thick / 2 + it.e; const px = cx + side * ax * c * k, py = cy + side * ay * c * k, s = 360 * k;
        const im = spr[it.key]; if (im && im.complete) ctx.drawImage(im, px - s / 2, py - s / 2, s, s); dist += m.thick + 2; }); });
    ctx.globalCompositeOperation = 'source-over';
    if (moving && !document.hidden) barRaf = requestAnimationFrame(drawBar2d);
  }
  function setBelt(list, u) {
    beltWant = { list, u }; if (spritesState < 2) { loadSprites(); return; } beltKick = performance.now() / 1000; if (!beltRaf) beltRaf = requestAnimationFrame(drawBelt2d);
  }
  function drawBelt2d(now) {
    beltRaf = 0; if (spritesState < 2) return; const t = now / 1000, since = t - beltKick;
    const { w, h, d } = fit(beltCv), ctx = beltCv.getContext('2d'); ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, w, h);
    const cx = w / 2, loopY = h * .2, rx = Math.min(h * .2, w * .16), ry = rx * .65, ang = calm() ? 0 : Math.sin(since * 5) * .14 * Math.exp(-since * 1.6);
    ctx.strokeStyle = '#3a3733'; ctx.lineWidth = Math.max(6, rx * .18); ctx.beginPath(); ctx.ellipse(cx, loopY, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.save(); ctx.translate(cx, loopY + ry); ctx.rotate(ang);
    ctx.strokeStyle = '#8c877e'; ctx.lineWidth = 3; ctx.setLineDash([9, 5]); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, h * .18); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalCompositeOperation = 'lighten'; let y = h * .16;
    beltWant.list.slice(0, 3).forEach(p => { const m = man.sprites[beltWant.u + '-' + p], im = spr[beltWant.u + '-' + p]; if (!m || !im) return; const s = h * .7 * (m.size / 300); ctx.drawImage(im, -s / 2, y - s * .1, s, s); y += s * .4; });
    ctx.restore();
    if (since < 3.2 && !calm() && !document.hidden) beltRaf = requestAnimationFrame(drawBelt2d);
  }
  addEventListener('resize', () => { if (spritesState === 2) { barRaf = barRaf || requestAnimationFrame(drawBar2d); beltRaf = beltRaf || requestAnimationFrame(drawBelt2d); } });
  if ('IntersectionObserver' in window) { const so = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { loadSprites(); so.disconnect(); } }, { rootMargin: '400px' }); so.observe($('#slotBar')); } else loadSprites();

  /* ---------- the why section's plate: the same baked loop as log a set, with the measuring ring ---------- */
  const wv = $('#whyBake');
  if (wv) { if (!calmNow && 'IntersectionObserver' in window) { const wo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !document.hidden) { if (!wv.src) { wv.src = wv.dataset.src; wv.addEventListener('loadedmetadata', () => { wv.currentTime = wv.duration / 2; }, { once: true }); } wv.play().catch(() => {}); } else wv.pause(); }), { threshold: .2 }); wo.observe($('#slotWhy')); } else { wv.src = wv.dataset.src; } }
  drawBar(); belt(); buildHud(); drawHud(); open(rows[rows.findIndex(r => r.getAttribute('aria-expanded') === 'true')] || rows[0]);
  addEventListener('resize', () => { buildHud(); drawHud(); }); addEventListener('scroll', drawHud, { passive: true });
  if (!calmNow) { const cvv = $('#cfgVideo'); const co = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !document.hidden) cvv.play().catch(() => {}); else cvv.pause(); }), { threshold: .2 }); co.observe($('#slotClose')); }

  /* ---------- the last thing: the real logo. The sphere sits where the icon has it, measured from the
     numerals' own bounding box (centre 53.7% across and 54.1% down, 50.2% of their width, as the app's
     opening does). It drops in once as you reach it, bounces, and stays: the finished picture is the logo. ---------- */
  const lm = $('#logoMark'), ls = $('#logoSvg'), lb = $('#logoBall');
  let ballGo = null, ballD = 0, ballX = 0, ballY = 0;
  function placeBall() {
    const g = $('g', ls), bb = g.getBBox(), k = ls.getBoundingClientRect().width / 100;
    ballD = .502 * bb.width * k; ballX = (bb.x + .537 * bb.width) * k - ballD / 2; ballY = (bb.y + .541 * bb.height) * k - ballD / 2;
    lb.style.width = ballD + 'px'; lb.style.left = ballX + 'px'; lb.style.top = ballY + 'px';
  }
  function dropBall() {
    if (reduced()) { lb.style.transform = 'none'; lb.style.opacity = 1; return; }
    cancelAnimationFrame(ballGo);
    const lift = lm.getBoundingClientRect().top + ballD + 120; /* start above the top of the screen */
    let y = -Math.max(lift, innerHeight * .6), vy = 0, x = -Math.min(lm.clientWidth * .32, 180), t0 = performance.now(), last = t0, rest = false, rot = -240;
    lb.style.opacity = 1;
    (function step(now) {
      const dt = Math.min(.04, (now - last) / 1000); last = now; const t = (now - t0) / 1000;
      vy += 3400 * dt; y += vy * dt;
      if (y >= 0) { y = 0; if (vy > 170) vy = -vy * .4; else { vy = 0; rest = true; } }
      const ex = Math.exp(-t * 3.6); x = -Math.min(lm.clientWidth * .32, 180) * ex; rot = -240 * ex;
      lb.style.transform = `translate(${x}px,${y}px) rotate(${rot}deg)`;
      if (rest && Math.abs(x) < .5) { lb.style.transform = 'none'; buzz(18); return; }
      ballGo = requestAnimationFrame(step);
    })(t0);
  }
  if (lm && lb && ls) {
    const ready = () => { placeBall(); };
    (lb.complete ? Promise.resolve() : new Promise(r => lb.addEventListener('load', r, { once: true }))).then(ready);
    addEventListener('resize', () => placeBall());
    if (!reduced() && 'IntersectionObserver' in window) {
      lb.style.opacity = 0;
      const lo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { lo.disconnect(); placeBall(); dropBall(); } }), { threshold: .55 });
      lo.observe(lm);
    }
    $('#dropAgain').addEventListener('click', () => { placeBall(); lb.style.opacity = 0; dropBall(); });
  }

  /* ---------- log section: the baked glass plate (the app's own render) loops while seen; a tick drops it ---------- */
  const pv = $('#plateBake'), pw = $('#plateWrap'), pslot = $('#slotLog');
  let pAnim = 0;
  function dropPlate() {
    if (!pw || reduced()) return; cancelAnimationFrame(pAnim);
    const H0 = Math.max(120, pslot.clientHeight * .42); let y = -H0, vy = 0, last = performance.now(), rest = false;
    pslot.classList.remove('shake'); void pslot.offsetWidth;
    (function step(now) {
      const dt = Math.min(.04, (now - last) / 1000); last = now; vy += 3600 * dt; y += vy * dt;
      if (y >= 0) { y = 0; if (vy > 160) { vy = -vy * .36; pslot.classList.add('shake'); buzz(10); } else { vy = 0; rest = true; } }
      pw.style.translate = '0 ' + y + 'px'; if (rest) { pw.style.translate = ''; return; } pAnim = requestAnimationFrame(step);
    })(last);
  }
  const dropBtn = $('#dropBtn'), flipBtn = $('#flipBtn');
  if (dropBtn) dropBtn.addEventListener('click', dropPlate);
  if (flipBtn) flipBtn.addEventListener('click', () => pw.classList.toggle('flipped'));
  if (pv && calmNow) { pv.preload = 'metadata'; pv.src = pv.dataset.src; }
  else if (pv && 'IntersectionObserver' in window) {
    const po = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting && !document.hidden) { if (!pv.src) pv.src = pv.dataset.src; pv.play().catch(() => {}); } else pv.pause();
    }), { threshold: .2 });
    po.observe(pslot);
  }

  /* ---------- hero: drag (or arrow keys) scrubs the baked glass loop; on a phone, tilt moves the picture ---------- */
  if (art && vid && !reduced()) {
    let sx = 0, scrubbing = false;
    const step = f => { if (!vid.duration) return; vid.currentTime = ((vid.currentTime + f * vid.duration) % vid.duration + vid.duration) % vid.duration; };
    art.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; scrubbing = true; sx = e.clientX; vid.pause(); try { art.setPointerCapture(e.pointerId); } catch (x) {} });
    art.addEventListener('pointermove', e => { if (!scrubbing) return; step(-(e.clientX - sx) / art.clientWidth); sx = e.clientX; });
    const end = () => { if (scrubbing) { scrubbing = false; vid.play().catch(() => {}); } };
    art.addEventListener('pointerup', end); art.addEventListener('pointercancel', end);
    art.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { step(.04); e.preventDefault(); } if (e.key === 'ArrowLeft') { step(-.04); e.preventDefault(); } });
    if ('ondeviceorientation' in window && matchMedia('(pointer:coarse)').matches) {
      const row = $('#tiltRow'); row.hidden = false; row.style.display = 'block';
      $('#tiltBtn').addEventListener('click', async () => {
        try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) { if ((await DeviceOrientationEvent.requestPermission()) !== 'granted') throw 0; }
          addEventListener('deviceorientation', e => { art.style.transform = `perspective(900px) rotateY(${clamp((e.gamma || 0) * .25, -12, 12)}deg) rotateX(${clamp(-((e.beta || 45) - 45) * .2, -12, 12)}deg)`; });
          $('#tiltBtn').textContent = 'Tilt is on'; } catch (x) { $('#tiltBtn').textContent = 'Tilt was not allowed'; }
      });
    }
  }
})();
