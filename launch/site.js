/* ELEMENT 26 launch site. Plain JS, no libraries, no network.
   Every section plays its point by itself when it scrolls into view. Touch is optional and labelled
   on the page; the first touch in a section stops that section's auto-play. With Reduce Motion or
   Save-Data nothing plays: each section shows its finished state. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => mq.matches;
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const fmt = n => (Math.round(n * 100) / 100).toString();
  const calmNow = reduced() || (navigator.connection && navigator.connection.saveData) || /[?&]static\b/.test(location.search);
  const later = (fn, ms) => setTimeout(fn, ms);
  document.documentElement.classList.add('baked');

  /* run fn once when el is at least partly on screen. Without IntersectionObserver, run now. */
  function whenSeen(el, fn, threshold = .5) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(); } }, { threshold });
    io.observe(el);
  }
  /* the first touch inside a section stops its auto-play */
  function onTouch(el, fn) { let done = false; const f = () => { if (!done) { done = true; fn(); } };
    ['pointerdown', 'keydown', 'focusin'].forEach(ev => el.addEventListener(ev, f, { passive: true })); }
  const ease = t => 1 - Math.pow(1 - t, 3);
  function countTo(el, from, to, ms, fmtFn) {
    if (calmNow || from === to) { el.textContent = fmtFn(to); return; }
    const t0 = performance.now(); (function step(now) { const p = clamp((now - t0) / ms, 0, 1); el.textContent = fmtFn(from + (to - from) * ease(p)); if (p < 1) requestAnimationFrame(step); })(t0);
  }

  /* ---------- one calm fade-up per section ---------- */
  if (!calmNow && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('section .wrap > header, .demo, .bar-grid, .why-grid, .feat, .cfg').forEach(el => { if (el.getBoundingClientRect().top < innerHeight) return; el.classList.add('pre'); io.observe(el); });
  }

  /* ---------- hero: the baked glass loop plays while it is on screen ---------- */
  const art = $('#heroArt'), vid = $('video', art);
  if (vid && !calmNow && 'IntersectionObserver' in window) {
    const vo = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting && !document.hidden) { if (!vid.src) vid.src = vid.dataset.src; vid.play().then(() => vid.classList.add('on')).catch(() => {}); } else vid.pause();
    }), { threshold: .25 });
    addEventListener('load', () => later(() => vo.observe(art), 1200)); /* the still paints first */
    document.addEventListener('visibilitychange', () => { if (document.hidden) vid.pause(); });
  }

  /* ---------- the baked plate (the app's own glass renderer) ---------- */
  const pv = $('#plateBake'), pw = $('#plateWrap'), pslot = $('#slotLog');
  let pAnim = 0;
  function dropPlate() {
    if (!pw || calmNow) return; cancelAnimationFrame(pAnim);
    const H0 = Math.max(120, pslot.clientHeight * .4); let y = -H0, vy = 0, last = performance.now(), rest = false;
    (function step(now) {
      const dt = Math.min(.04, (now - last) / 1000); last = now; vy += 3600 * dt; y += vy * dt;
      if (y >= 0) { y = 0; if (vy > 160) { vy = -vy * .36; buzz(10); } else { vy = 0; rest = true; } }
      pw.style.translate = '0 ' + y + 'px'; if (rest) { pw.style.translate = ''; return; } pAnim = requestAnimationFrame(step);
    })(last);
  }
  if (pv && calmNow) { pv.preload = 'metadata'; pv.src = pv.dataset.src; }
  else if (pv && 'IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !document.hidden) { if (!pv.src) pv.src = pv.dataset.src; pv.play().catch(() => {}); } else pv.pause(); }), { threshold: .2 }).observe(pslot);
  }

  /* ---------- log a set ---------- */
  const setsEl = $('#sets'), verdict = $('#verdict'), restT = $('#restT'), restL = $('#restL'), plus = $('#plus30'), ready = $('#ready');
  const LAST = [11, 12, 11, 10], KG = 2.20462;
  let unit = 'lb';
  const sets = [105, 105, 105, 105].map(w => ({ w, r: 12, done: false }));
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
        else if (b.dataset.k === 'w') { const d = stepU() * +b.dataset.d; s.w = unit === 'lb' ? Math.max(0, s.w + d) : Math.max(0, Math.round(s.w / KG * 2) / 2 * KG + d * KG); }
        else s.r = clamp(s.r + +b.dataset.d, 0, 40);
        const f = b.className.includes('tick') ? '.tick' : `[data-k="${b.dataset.k}"][data-d="${b.dataset.d}"]`;
        drawSets(); const nb = $$('.set', setsEl)[i].querySelector(f); nb && nb.focus({ preventScroll: true }); summary();
      });
      setsEl.appendChild(li);
    });
  }
  let restLeft = 0, tim = 0;
  const showRest = () => { restT.textContent = restLeft ? Math.floor(restLeft / 60) + ':' + String(restLeft % 60).padStart(2, '0') : '–:––'; };
  const idle = () => { clearInterval(tim); restLeft = 0; restL.textContent = 'Rest starts when you tick a set'; showRest(); plus.disabled = ready.disabled = true; restT.classList.add('mute'); };
  const tick = () => { if (document.hidden) return; restLeft = Math.max(0, restLeft - 1); showRest(); if (!restLeft) { clearInterval(tim); restL.textContent = 'Ready when you are'; buzz(20); } };
  function startRest() { clearInterval(tim); restLeft = 90; restL.textContent = 'Rest'; plus.disabled = ready.disabled = false; restT.classList.remove('mute'); showRest(); tim = setInterval(tick, 1000); }
  plus.addEventListener('click', () => { restLeft += 30; restL.textContent = 'Rest'; showRest(); clearInterval(tim); tim = setInterval(tick, 1000); });
  ready.addEventListener('click', () => { idle(); const n = sets.findIndex(x => !x.done); if (n >= 0) { const t = $$('.tick', setsEl)[n]; t && t.focus(); } });
  function onDone(i) { if (sets[i].done) startRest(); else if (!sets.some(x => x.done)) idle(); }
  let shownVol = 0;
  function summary() {
    const d = sets.filter(s => s.done);
    if (!d.length) { verdict.textContent = ''; shownVol = 0; return; }
    const vol = d.reduce((a, s) => a + s.w * s.r, 0), volU = unit === 'lb' ? vol : vol / KG;
    const beatIdx = sets.findIndex(s => s.done && s.r > LAST[sets.indexOf(s)] && s.w >= 105);
    verdict.innerHTML = `<strong>${d.length} of 4 sets done, <span id="vol">${Math.round(shownVol).toLocaleString('en-US')}</span> ${unit} lifted.</strong> ` +
      (beatIdx >= 0 ? `<span class="ok">New best</span> on set ${beatIdx + 1}: more reps than last time at the same weight or more.`
        : `Match or beat last time (${LAST.join(', ')}) at ${fmt(toU(105))} ${unit} and the app marks it.`);
    countTo($('#vol'), shownVol, volU, 700, v => Math.round(v).toLocaleString('en-US')); shownVol = volU;
  }
  $$('.unit [data-u]').forEach(b => b.addEventListener('click', () => {
    unit = b.dataset.u; $$('.unit [data-u]').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('#lastLine').textContent = `Last time ${fmt(toU(105))} × ${LAST.join(', ')}. Aim for 12.`; shownVol = 0; drawSets(); summary();
  }));
  drawSets(); idle();
  /* the rows tick themselves, one by one */
  if (calmNow) { sets.forEach(s => { s.done = true; }); drawSets(); summary(); restL.textContent = 'Rest'; }
  else whenSeen($('#logger'), () => {
    const ts = [0, 1, 2, 3].map(i => later(() => { sets[i].done = true; drawSets(); onDone(i); dropPlate(); summary(); }, 900 + i * 1500));
    onTouch($('#logger'), () => ts.forEach(clearTimeout));
  });

  /* ---------- the bar: plate maths, drawn from baked sprites ---------- */
  const SYS = { lb: { bar: 45, plates: [45, 35, 25, 10, 5, 2.5], min: 45, max: 405, step: 5, def: 225 }, kg: { bar: 20, plates: [25, 20, 15, 10, 5, 2.5, 1.25], min: 20, max: 200, step: 2.5, def: 100 } };
  let bsys = 'lb';
  const range = $('#target'), barCv = $('#barCanvas');
  const spr = {}, items = { '-1': [], '1': [] };
  let man = null, barWant = { list: [], u: 'lb' }, barRaf = 0, spritesState = 0, lastB = 0;
  function perSide(total) { const S = SYS[bsys]; let left = (total - S.bar) / 2; const out = []; S.plates.forEach(p => { while (left + 1e-9 >= p) { out.push(p); left -= p; } }); return { out, short: Math.round(left * 2 * 100) / 100 }; }
  function fit(cv) { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); const w = Math.round(r.width * d), h = Math.round(r.height * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } return { w: r.width, h: r.height, d }; }
  function loadSprites() {
    if (spritesState) return; spritesState = 1;
    fetch('img/bar/manifest.json').then(r => r.json()).then(m => Promise.all(Object.keys(m.sprites).map(k => new Promise(res => { const im = new Image(); im.onload = im.onerror = res; im.src = 'img/bar/' + k + '.webp'; spr[k] = im; }))).then(() => {
      man = m; spritesState = 2; document.documentElement.classList.add('baked-bar'); setBarLoad(barWant.list, barWant.u); })).catch(() => { spritesState = 0; });
  }
  function setBarLoad(list, u) {
    barWant = { list, u }; barCv.dataset.load = list.join('+'); if (spritesState < 2) { loadSprites(); return; }
    [-1, 1].forEach(side => { const arr = items[side]; arr.length = Math.min(arr.length, list.length);
      list.forEach((p, i) => { const key = u + '-' + p; if (!arr[i] || arr[i].key !== key) arr[i] = { key, e: calmNow ? 0 : 260, v: 0 }; }); });
    if (!barRaf) barRaf = requestAnimationFrame(drawBar2d);
  }
  function drawBar2d(now) {
    barRaf = 0; if (spritesState < 2) return; const dt = Math.min(.04, (now - lastB) / 1000 || .016); lastB = now;
    const { w, h, d } = fit(barCv), ctx = barCv.getContext('2d'); ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, w, h);
    const k = Math.min(h * .6 / 300, w / 1150), cx = w / 2, cy = h / 2, ax = man.axis[0], ay = man.axis[1], L = Math.hypot(ax, ay), ux = ax / L, uy = ay / L, vx = -uy, vy = ux;
    const half = w * .48, g = ctx.createLinearGradient(cx - vx * 8 * k, cy - vy * 8 * k, cx + vx * 8 * k, cy + vy * 8 * k);
    g.addColorStop(0, '#3a3733'); g.addColorStop(.45, '#ebe6dc'); g.addColorStop(1, '#4a463f');
    ctx.lineCap = 'round'; ctx.strokeStyle = g; ctx.lineWidth = 15 * k; ctx.beginPath(); ctx.moveTo(cx - ux * half, cy - uy * half); ctx.lineTo(cx + ux * half, cy + uy * half); ctx.stroke();
    ctx.lineWidth = 24 * k; ctx.beginPath(); ctx.moveTo(cx + ux * 170 * k, cy + uy * 170 * k); ctx.lineTo(cx + ux * half, cy + uy * half); ctx.moveTo(cx - ux * 170 * k, cy - uy * 170 * k); ctx.lineTo(cx - ux * half, cy - uy * half); ctx.stroke();
    ctx.globalCompositeOperation = 'lighten'; let moving = false;
    [-1, 1].forEach(side => { let dist = 190;
      items[side].forEach(it => { const m = man.sprites[it.key]; if (!m) return; it.v += (-it.e * 150 - it.v * 17) * dt; it.e += it.v * dt;
        if (Math.abs(it.e) < .3 && Math.abs(it.v) < .5) { it.e = 0; it.v = 0; } else moving = true;
        const c = dist + m.thick / 2 + it.e, px = cx + side * ax * c * k, py = cy + side * ay * c * k, s = 360 * k, im = spr[it.key];
        if (im && im.complete) ctx.drawImage(im, px - s / 2, py - s / 2, s, s); dist += m.thick + 2; }); });
    ctx.globalCompositeOperation = 'source-over';
    if (moving && !document.hidden) barRaf = requestAnimationFrame(drawBar2d);
  }
  function drawBar() {
    const S = SYS[bsys], total = +range.value, { out, short } = perSide(total);
    $('#bigN').textContent = fmt(total); $('#bigU').textContent = bsys;
    /* the svg beam: the picture when the sprites are not there (no script, slow network) */
    const hmax = S.plates[0], Hh = p => 60 + 150 * (p / hmax), Ww = p => 12 + 16 * (p / hmax); let svg = `<line x1="20" x2="620" y1="140" y2="140" stroke="#3a3733" stroke-width="10" stroke-linecap="round"/><rect x="296" y="124" width="48" height="32" rx="6" fill="#262421"/>`;
    const tone = p => { const t = .35 + .65 * (p / hmax); return `rgb(${Math.round(235 * t)},${Math.round(230 * t)},${Math.round(220 * t)})`; };
    [-1, 1].forEach(side => { let off = 0; out.forEach(p => { const w = Ww(p), h = Hh(p), cx = 320 + side * (46 + off + w / 2); off += w + 3; svg += `<rect x="${cx - w / 2}" y="${140 - h / 2}" width="${w}" height="${h}" rx="5" fill="${tone(p)}"/>`; }); });
    $('#beam').innerHTML = svg; $('#beam').setAttribute('aria-label', out.length ? `The bar loaded to ${fmt(total)} ${bsys}, each side ${out.join(', ')}` : `The empty bar, ${S.bar} ${bsys}`);
    setBarLoad(out, bsys);
    $('#per').innerHTML = `Each side: <b>${out.length ? out.join(' + ') : 'nothing, just the bar'}</b>` + (short > 0 ? `<br><span class="mute">With these plates the closest you can load below ${fmt(total)} is ${fmt(total - short)} ${bsys}.</span>` : '');
  }
  range.addEventListener('input', drawBar);
  $$('[data-bu]').forEach(b => b.addEventListener('click', () => {
    bsys = b.dataset.bu; $$('[data-bu]').forEach(x => x.setAttribute('aria-pressed', x === b));
    const S = SYS[bsys]; range.min = S.min; range.max = S.max; range.step = S.step; range.value = S.def; drawBar();
  }));
  addEventListener('resize', () => { if (spritesState === 2 && !barRaf) barRaf = requestAnimationFrame(drawBar2d); });
  if (!calmNow) range.value = 45;
  drawBar();
  if ('IntersectionObserver' in window) { const so = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { loadSprites(); so.disconnect(); } }, { rootMargin: '500px' }); so.observe($('#slotBar')); } else loadSprites();
  /* the plates load on by themselves: the bar, then 135, then 225 */
  if (!calmNow) whenSeen($('.bar-grid'), () => {
    let cancelled = false; onTouch($('.bar-grid'), () => { cancelled = true; });
    const go = (to, ms, then) => { if (cancelled) return; const from = +range.value, t0 = performance.now();
      (function step(now) { if (cancelled) return; const p = clamp((now - t0) / ms, 0, 1); range.value = Math.round((from + (to - from) * ease(p)) / 5) * 5; drawBar(); if (p < 1) requestAnimationFrame(step); else if (then) later(then, 900); })(t0); };
    later(() => go(135, 1100, () => go(225, 1100)), 700);
  }, .6);

  /* ---------- why +5: the three sessions fill in, then the answer ---------- */
  const SESS = [{ d: 'Mon 23 Nov', r: 12, e: 8 }, { d: 'Fri 27 Nov', r: 12, e: 8 }, { d: 'Tue 1 Dec', r: 12, e: 9 }];
  const TOP = 12, TGT = 8, LOAD = 105, box = $('#sessions');
  SESS.forEach((s, i) => {
    const row = document.createElement('div'); row.className = 'sess' + (calmNow ? '' : ' later');
    row.innerHTML = `<span class="d">${s.d}</span>
      <div class="val"><output aria-label="Session ${i + 1} last set reps">${s.r}</output><small>reps</small><div class="step"><button type="button" data-i="${i}" data-k="r" data-d="1" aria-label="Session ${i + 1} reps up">▴</button><button type="button" data-i="${i}" data-k="r" data-d="-1" aria-label="Session ${i + 1} reps down">▾</button></div></div>
      <div class="val"><output aria-label="Session ${i + 1} effort">${s.e}</output><small>effort</small><div class="step"><button type="button" data-i="${i}" data-k="e" data-d="1" aria-label="Session ${i + 1} effort up">▴</button><button type="button" data-i="${i}" data-k="e" data-d="-1" aria-label="Session ${i + 1} effort down">▾</button></div></div>
      <span class="mark" aria-hidden="true"></span>`;
    box.appendChild(row);
  });
  function why() {
    const rows = $$('.sess', box); let n = 0;
    SESS.forEach((s, i) => { const earns = s.r >= TOP && s.e <= TGT; if (earns) n++; const m = rows[i].querySelector('.mark'); m.textContent = earns ? '✓' : '·'; m.classList.toggle('y', earns);
      const o = rows[i].querySelectorAll('output'); o[0].textContent = s.r; o[1].textContent = s.e; });
    const ans = $('#answer'), rs = $('#reason');
    if (n >= 2) { ans.innerHTML = `<span class="ok">+5 lb.</span> ${LOAD + 5} next.`; rs.textContent = `${n} of your last 3 sessions finished the last set at ${TOP} reps or more, at effort ${TGT} or easier. That is the bar for a raise.`; }
    else { const bad = SESS.map((s, i) => ({ s, i })).filter(x => !(x.s.r >= TOP && x.s.e <= TGT))[0];
      ans.textContent = `Stay at ${LOAD}.`; const why1 = bad.s.r < TOP ? `the last set got ${bad.s.r} reps and the top of the range is ${TOP}` : `the last set was effort ${bad.s.e} and the plan asks for ${TGT} or easier`;
      rs.textContent = `Only ${n} of 3 sessions earned a raise. On ${bad.s.d}, ${why1}. Two of three have to.`; }
  }
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const s = SESS[+b.dataset.i], k = b.dataset.k;
    s[k] = clamp(s[k] + +b.dataset.d, k === 'r' ? 0 : 5, k === 'r' ? 30 : 10); why(); box.querySelector(`[data-i="${b.dataset.i}"][data-k="${k}"][data-d="${b.dataset.d}"]`).focus({ preventScroll: true }); });
  why();
  const reveal = () => { $$('.sess', box).forEach(r => r.classList.remove('later')); $('#answer').classList.remove('later'); $('#reason').classList.remove('later'); };
  if (calmNow) reveal();
  else whenSeen($('.why-grid'), () => {
    const ts = [], rws = $$('.sess', box);
    rws.forEach((r, i) => ts.push(later(() => r.classList.remove('later'), 500 + i * 900)));
    ts.push(later(() => { $('#answer').classList.remove('later'); $('#reason').classList.remove('later'); }, 500 + rws.length * 900 + 200));
    onTouch($('.why-grid'), () => { ts.forEach(clearTimeout); reveal(); });
  }, .6);

  /* ---------- features: an index that plays through by itself ---------- */
  const rows = $$('.row'), fi = $('#featImg'), imgs = new Map();
  rows.forEach(r => { const im = new Image(); im.alt = ''; im.decoding = 'async'; im.loading = 'lazy'; im.src = 'img/' + r.dataset.img; if (r.hasAttribute('data-shot')) im.className = 'shot'; fi.appendChild(im); imgs.set(r, im); });
  function open(r) { rows.forEach(x => x.setAttribute('aria-expanded', x === r)); imgs.forEach((im, x) => im.classList.toggle('on', x === r)); }
  rows.forEach(r => r.addEventListener('click', () => open(r)));
  open(rows[0]);
  if (!calmNow) whenSeen($('.feat'), () => {
    let i = 0, stopped = false; const iv = setInterval(() => { if (stopped || document.hidden) return; i = (i + 1) % rows.length; open(rows[i]); if (i === rows.length - 1) clearInterval(iv); }, 3000);
    onTouch($('.feat'), () => { stopped = true; clearInterval(iv); });
  }, .5);

  /* ---------- make it yours: baked loops per plate, cycling by itself ---------- */
  (function () {
    let cu = 'lb', cr = 'clear', cw = 45, seen = false, iv = 0;
    const W = { lb: [45, 35, 25, 10, 5, 2.5], kg: [25, 20, 15, 10, 5, 2.5] };
    const boxW = $('#cfgW'), out = $('#cfgOut'), cv = $('#cfgVideo');
    const full = (w, u) => (u === 'lb' ? w === 45 : w >= 20);
    const draw = () => {
      boxW.innerHTML = W[cu].map(w => `<button type="button" data-cw="${w}" aria-pressed="${w === cw}">${w} ${cu}</button>`).join('');
      const lb = cu === 'lb' ? cw : cw * KG, kg = cu === 'kg' ? cw : cw / KG;
      out.innerHTML = `<b>${cw} ${cu} plate.</b> ${cu === 'lb' ? fmt(Math.round(kg * 10) / 10) + ' kg' : fmt(Math.round(lb * 10) / 10) + ' lb'}. ` + (full(cw, cu) ? 'A full-size plate is 450 mm across.' : 'Smaller plates are smaller across; sizes vary by maker.');
      $$('[data-cu]').forEach(b => b.setAttribute('aria-pressed', b.dataset.cu === cu)); $$('[data-cr]').forEach(b => b.setAttribute('aria-pressed', b.dataset.cr === cr));
      const src = `video/cfg/${cu}-${cw}-${cr}.mp4`;
      if (cv.getAttribute('src') !== src) { cv.setAttribute('src', src); cv.load(); if (!calmNow && seen) cv.play().catch(() => {}); }
    };
    $('.cfg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.cu) { cu = b.dataset.cu; cw = W[cu][0]; } if (b.dataset.cr) cr = b.dataset.cr; if (b.dataset.cw) cw = +b.dataset.cw; draw(); if (b.dataset.cw) $(`[data-cw="${cw}"]`, boxW).focus(); });
    draw();
    if (!calmNow && 'IntersectionObserver' in window) {
      new IntersectionObserver(es => es.forEach(e => { seen = e.isIntersecting && !document.hidden; if (seen) cv.play().catch(() => {}); else cv.pause(); }), { threshold: .2 }).observe($('#slotClose'));
      whenSeen($('#slotClose'), () => {
        const tour = [['lb', 25, 'amber'], ['kg', 20, 'cool'], ['lb', 10, 'clear'], ['kg', 25, 'amber'], ['lb', 45, 'clear']]; let i = 0, stopped = false;
        iv = setInterval(() => { if (stopped || document.hidden) return; [cu, cw, cr] = tour[i % tour.length]; i++; draw(); if (i >= tour.length) clearInterval(iv); }, 2600);
        onTouch($('.close'), () => { stopped = true; clearInterval(iv); });
      }, .5);
    }
  })();

  /* ---------- the last thing: the real logo. The sphere sits where the icon has it (the app's own measure:
     centre 53.7% across and 54.1% down the numerals, 50.2% of their width), drops in once as you reach it, and stays. ---------- */
  const lm = $('#logoMark'), ls = $('#logoSvg'), lb = $('#logoBall');
  let ballGo = 0, ballD = 0;
  function placeBall() { const g = $('g', ls), bb = g.getBBox(), k = ls.getBoundingClientRect().width / 100;
    ballD = .502 * bb.width * k; lb.style.width = ballD + 'px'; lb.style.left = ((bb.x + .537 * bb.width) * k - ballD / 2) + 'px'; lb.style.top = ((bb.y + .541 * bb.height) * k - ballD / 2) + 'px'; }
  function dropBall() {
    if (calmNow) { lb.style.transform = 'none'; lb.style.opacity = 1; return; }
    cancelAnimationFrame(ballGo);
    const lift = lm.getBoundingClientRect().top + ballD + 120; let y = -Math.max(lift, innerHeight * .6), vy = 0, last = performance.now(), t0 = last, rest = false;
    const x0 = -Math.min(lm.clientWidth * .32, 180); lb.style.opacity = 1;
    (function step(now) {
      const dt = Math.min(.04, (now - last) / 1000); last = now; const t = (now - t0) / 1000; vy += 3400 * dt; y += vy * dt;
      if (y >= 0) { y = 0; if (vy > 170) vy = -vy * .4; else { vy = 0; rest = true; } }
      const ex = Math.exp(-t * 3.6), x = x0 * ex;
      lb.style.transform = `translate(${x}px,${y}px) rotate(${-240 * ex}deg)`;
      if (rest && Math.abs(x) < .5) { lb.style.transform = 'none'; buzz(18); return; } ballGo = requestAnimationFrame(step);
    })(t0);
  }
  if (lm && lb && ls) {
    (lb.complete ? Promise.resolve() : new Promise(r => lb.addEventListener('load', r, { once: true }))).then(placeBall);
    addEventListener('resize', placeBall);
    if (!calmNow) { lb.style.opacity = 0; whenSeen(lm, () => { placeBall(); dropBall(); }, .55); }
  }
})();
