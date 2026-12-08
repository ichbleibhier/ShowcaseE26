/* ELEMENT 26 launch site: the live 3D stage. One WebGL canvas, one renderer, one scene. Loaded
   after first paint, only with WebGL, no Reduce Motion and no Save-Data. Everything it shows is
   also in the page as text, so it is an enhancement: without it the static renders stay.

   What is on it: the atom (hero), a travelling glass plate that lands in each section, the bar
   with plates that slide on, a belt with plates hung from it, and the configurator's plate.
   The camera is orthographic in CSS pixels, so a section only has to say where its box is. */
import * as T from './vendor/three.module.min.js';

const $ = (s, r = document) => r.querySelector(s);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export function startStage(api) {
  const finDot = $('#finDot'), finale = $('#finale');
  const slots = { hero: $('#heroArt'), log: $('#slotLog'), bar: $('#slotBar'), belt: $('#slotBelt'), why: $('#slotWhy'), feat: $('#featImg'), close: $('#slotClose'), fin: finale };
  if (!slots.hero || !slots.log) return null;

  /* ---------- renderer, camera, light ---------- */
  const canvas = document.createElement('canvas');
  canvas.className = 'stage3d'; canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = T.NoToneMapping;
  if ('transmissionResolutionScale' in renderer) renderer.transmissionResolutionScale = 0.6;
  let W = innerWidth, H = innerHeight;
  const DIST = 1300; /* a gentle perspective, so a flat face reflects different light across it; z = 0 still maps 1:1 to CSS pixels */
  const cam = new T.PerspectiveCamera(30, W / H, 100, 9000);
  const scene = new T.Scene();
  const pm = new T.PMREMGenerator(renderer);
  { const e = new T.Scene(); e.background = new T.Color(0x040404);
    const pan = (w, h, x, y, z, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i * .96), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
    pan(10, 3, 0, 9, 3, 9); pan(2, 12, -9, 2, 1, 7); pan(2, 12, 9, 0, 3, 4.5); pan(10, 2, 0, -8, 1, 2); pan(4, 4, 0, 3, -9, 3); pan(3, 3, 6, 6, 7, 9); pan(1.2, 12, -4, 0, 9, 8); pan(1.2, 12, 4, 0, -9, 4);
    scene.environment = pm.fromScene(e, 0.03).texture; pm.dispose(); }
  const key = new T.DirectionalLight(0xffffff, 1.2); key.position.set(-400, 700, 900); scene.add(key);

  const glass = (tint) => new T.MeshPhysicalMaterial({
    color: tint || 0xffffff, metalness: 0, roughness: 0.02, transmission: 1, thickness: 0.28, ior: 1.5,
    iridescence: 0.35, iridescenceIOR: 1.3, iridescenceThicknessRange: [200, 520], clearcoat: 1, clearcoatRoughness: 0.02,
    envMapIntensity: 1.0, attenuationColor: new T.Color(0xf2f2f0), attenuationDistance: 12
  });
  const steel = new T.MeshStandardMaterial({ color: 0xc9c4ba, metalness: 1, roughness: 0.32, envMapIntensity: 1.2 });
  const dark = new T.MeshPhysicalMaterial({ color: 0x0c0c0c, metalness: 0, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6 });
  const matte = new T.MeshStandardMaterial({ color: 0x1b1a18, roughness: 0.85, metalness: 0 });

  /* ---------- the plate: a real bumper-plate profile, axis along +z so its face looks at the camera ---------- */
  const PROFILE = [[0.11, -0.13], [0.2, -0.13], [0.22, -0.09], [0.266, -0.117], [0.311, -0.142], [0.357, -0.165], [0.403, -0.184], [0.449, -0.198], [0.494, -0.207], [0.54, -0.21], [0.586, -0.207], [0.631, -0.198], [0.677, -0.184], [0.723, -0.165], [0.769, -0.142], [0.814, -0.117], [0.86, -0.09], [0.88, -0.11], [0.97, -0.11], [1, -0.08], [1, 0.08], [0.97, 0.11], [0.88, 0.11], [0.86, 0.09], [0.814, 0.117], [0.769, 0.142], [0.723, 0.165], [0.677, 0.184], [0.631, 0.198], [0.586, 0.207], [0.54, 0.21], [0.494, 0.207], [0.449, 0.198], [0.403, 0.184], [0.357, 0.165], [0.311, 0.142], [0.266, 0.117], [0.22, 0.09], [0.2, 0.13], [0.11, 0.13], [0.11, -0.13]].map(p => new T.Vector2(p[0], p[1]));
  const plateGeo = new T.LatheGeometry(PROFILE, 112); plateGeo.rotateX(Math.PI / 2);
  const ringGeo = new T.RingGeometry(.885, .965, 96);
  const RING_COL = { cream: 0xebe6dc, graphite: 0x2a2825, amber: 0xd9a24a };
  const labelTex = (txt, sub) => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    g.fillStyle = '#ebe6dc'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.font = '800 200px "Inter Display", Inter, sans-serif'; g.fillText(txt, 256, 290);
    g.font = '700 64px "Inter Display", Inter, sans-serif'; g.fillStyle = '#bdb7ac'; g.fillText(sub, 256, 370);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  };
  function makePlate(label, sub, ring) {
    const g = new T.Group();
    const body = new T.Mesh(plateGeo, glass()); g.add(body);
    const rm = new T.MeshStandardMaterial({ color: RING_COL[ring || 'cream'], roughness: .5, metalness: 0, side: T.DoubleSide });
    const r1 = new T.Mesh(ringGeo, rm), r2 = new T.Mesh(ringGeo, rm); r1.position.z = .12; r2.position.z = -.12; r2.rotation.y = Math.PI; g.add(r1, r2);
    const dm = new T.MeshBasicMaterial({ map: labelTex(label, sub), transparent: true, depthWrite: false, toneMapped: false });
    const d1 = new T.Mesh(new T.PlaneGeometry(1.2, 1.2), dm), d2 = new T.Mesh(new T.PlaneGeometry(1.2, 1.2), dm);
    d1.position.z = .215; d2.position.z = -.215; d2.rotation.y = Math.PI; g.add(d1, d2);
    g.userData = { body, ringMat: rm, decal: dm, d1, d2 };
    return g;
  }
  const setLabel = (g, txt, sub) => { g.userData.decal.map.dispose(); g.userData.decal.map = labelTex(txt, sub); g.userData.decal.needsUpdate = true; };
  const setRing = (g, name) => g.userData.ringMat.color.setHex(RING_COL[name] || RING_COL.cream);

  /* ---------- the atom (hero) with "26." behind it so the glass has something to bend ---------- */
  const atom = new T.Group();
  { const ob = new T.TorusGeometry(1, .05, 28, 180);
    [0, 60, 120].forEach(a => { const o = new T.Mesh(ob, glass()); const h = new T.Group(); h.rotation.z = T.MathUtils.degToRad(a); o.rotation.x = T.MathUtils.degToRad(68); h.add(o); atom.add(h); });
    atom.add(new T.Mesh(new T.SphereGeometry(.24, 48, 32), dark)); }
  const electrons = [0, 1, 2].map(i => { const m = new T.Mesh(new T.SphereGeometry(.1, 32, 24), glass()); atom.add(m); return m; });
  const hero = new T.Group(); hero.add(atom); scene.add(hero);
  let heroPlane = null;
  const drawWord = async () => {
    try { await document.fonts.load('800 200px "Inter Display"'); } catch (e) {}
    const c = document.createElement('canvas'); c.width = 1170; c.height = 1260; const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = '#ebe6dc'; g.font = '800 900px "Inter Display", Inter, sans-serif'; g.textBaseline = 'alphabetic';
    if ('letterSpacing' in g) g.letterSpacing = '-58px';
    g.fillText('26.', -36, 960);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    heroPlane = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: t, toneMapped: false, alphaTest: 0.4 }));
    heroPlane.position.z = -300; hero.add(heroPlane);
  };

  /* ---------- the travelling plate ---------- */
  let unit = 'lb', ringName = 'cream', cfgWeight = 45, pScale = { rr: 1, th: .26 };
  const plate = makePlate('45', 'LB', 'cream'); const trav = new T.Group(); trav.add(plate); scene.add(trav);

  /* ---------- the last thing: a glass ball drops into the logo and becomes its full stop ---------- */
  const ballMat = glass(0xf3eee4); ballMat.iridescence = .25; ballMat.thickness = 1.1; ballMat.envMapIntensity = 1.3; ballMat.attenuationColor = new T.Color(0xebe6dc); ballMat.attenuationDistance = 1.4; ballMat.emissive = new T.Color(0x6a655a);
  const ball = new T.Mesh(new T.SphereGeometry(1, 64, 48), ballMat); ball.visible = false; scene.add(ball);
  const B = { phase: 'idle', t: 0, y: 0, vy: 0, x0: 0, rest: false, rot: 0, played: false, lastX: 0 };
  function startBall() { B.phase = 'drop'; B.t = 0; B.vy = 0; B.rest = false; B.played = true; B.y = H * .95; request(); }

  /* ---------- the bar: sleeves with plates that slide on ---------- */
  const barG = new T.Group(); scene.add(barG);
  const barLen = 14;
  { const shaft = new T.Mesh(new T.CylinderGeometry(.0622, .0622, 6.6, 32), steel); shaft.rotation.z = Math.PI / 2; barG.add(shaft);
    [-1, 1].forEach(s => { const sl = new T.Mesh(new T.CylinderGeometry(.111, .111, 2.3, 40), steel); sl.rotation.z = Math.PI / 2; sl.position.x = s * 2.2; barG.add(sl);
      const cap = new T.Mesh(new T.SphereGeometry(.111, 24, 16), steel); cap.position.x = s * 3.35; barG.add(cap);
      const col = new T.Mesh(new T.CylinderGeometry(.17, .17, .16, 40), steel); col.rotation.z = Math.PI / 2; col.position.x = s * 1.18; barG.add(col); }); }
  const loaded = { '-1': [], '1': [] };
  const hmaxOf = u => (u === 'lb' ? 45 : 25);
  const PLATES = { lb: [45, 35, 25, 10, 5, 2.5], kg: [25, 20, 15, 10, 5, 2.5, 1.25] };
  const sizeOf = (p, u) => ({ rr: .52 + .48 * (p / hmaxOf(u)), th: (.09 + .17 * (p / hmaxOf(u))) });
  function setBarLoad(list, u) { /* list: plates per side, heaviest first */
    [-1, 1].forEach(side => {
      const arr = loaded[side];
      while (arr.length > list.length) { const o = arr.pop(); o.userData.leaving = true; leaving.push(o); }
      let x = 1.28;
      list.forEach((p, i) => {
        const { rr, th } = sizeOf(p, u);
        let o = arr[i];
        if (!o || o.userData.w !== p || o.userData.u !== u) {
          if (o) { o.userData.leaving = true; leaving.push(o); }
          o = makePlate(fmtW(p), u.toUpperCase(), 'cream'); o.userData.w = p; o.userData.u = u;
          o.scale.set(rr, rr, th / .26 * 1); o.userData.rr = rr; o.userData.th = th;
          o.userData.dx = 3.2; o.userData.vx = 0; barG.add(o); arr[i] = o;
        }
        const half = o.userData.th / 2 + .01;
        o.userData.tx = side * (x + half); x += half * 2;
      });
    });
    barDirty = true;
  }
  const leaving = []; let barDirty = false;
  const fmtW = p => (p % 1 ? String(p) : String(p));

  /* ---------- the belt: a loop, a chain, and plates hung from it ---------- */
  const beltG = new T.Group(); scene.add(beltG);
  const beltRing = new T.Mesh(new T.TorusGeometry(.5, .07, 20, 64), matte); beltRing.scale.set(1.3, 1, 1); beltG.add(beltRing);
  const swing = new T.Group(); beltG.add(swing); swing.position.y = -.45;
  const chain = new T.Mesh(new T.CylinderGeometry(.025, .025, 1, 12), steel); swing.add(chain);
  const hung = []; /* plate meshes hanging */
  function setBelt(list, u) {
    hung.forEach(h => swing.remove(h)); hung.length = 0;
    let y = -.0;
    chain.scale.y = .9; chain.position.y = -.45;
    list.slice(0, 3).forEach((p, i) => {
      const { rr, th } = sizeOf(p, u); const m = makePlate(fmtW(p), u.toUpperCase(), 'cream');
      m.scale.set(rr * .8, rr * .8, th / .26 * .8); m.position.y = -.9 - rr * .8 - i * .02; m.position.z = -i * .3; m.position.x = (i - .5) * .0;
      m.rotation.y = .5; swing.add(m); hung.push(m); m.position.z = i * .001;
      m.position.y -= i * (.34);
    });
  }

  /* ---------- state per frame ---------- */
  const st = { hero: { x: 0, y: 0, s: 0 }, trav: { x: 0, y: 0, s: 0, yaw: -.4, pitch: .1, a: 0 }, barS: 0 };
  const user = { yaw: 0, pitch: 0, vyaw: 0, vpitch: 0, drag: false, flip: 0, flipT: 0 };
  let active = 'hero', featRow = 0, dropY = 0, dropV = 0, dropping = false, wob = 0, wobV = 0, tilt = { x: 0, y: 0 }, tiltOn = false;
  const rects = {};
  const readRects = () => { for (const k in slots) { const e = slots[k]; if (e) rects[k] = e.getBoundingClientRect(); } };
  const vis = r => r && r.bottom > -80 && r.top < H + 80 && r.width > 0;
  const mid = r => (r.top + r.bottom) / 2;
  const FEAT = [
    { shape: 'plate', yaw: -.5, pitch: .15, ring: 'cream' }, { shape: 'atom', yaw: .4, pitch: .1 }, { shape: 'plate', yaw: .7, pitch: -.1, ring: 'amber' },
    { shape: 'plate', yaw: -.2, pitch: .3, ring: 'graphite' }, { shape: 'atom', yaw: -.5, pitch: .2 }, { shape: 'plate', yaw: 0, pitch: 0, ring: 'cream' },
    { shape: 'plate', yaw: .5, pitch: .1, ring: 'amber' }, { shape: 'plate', yaw: -.6, pitch: 0, ring: 'cream' }, { shape: 'atom', yaw: .2, pitch: .3 },
    { shape: 'plate', yaw: .9, pitch: .1, ring: 'graphite' }, { shape: 'plate', yaw: 0, pitch: .4, ring: 'cream' }
  ];
  const shotRows = new Set(); document.querySelectorAll('.row').forEach((r, i) => { if (r.hasAttribute('data-shot')) shotRows.add(i); });

  function pickActive() {
    const order = ['hero', 'log', 'bar', 'belt', 'why', 'feat', 'close', 'fin'];
    let best = null, bd = 1e9;
    order.forEach(k => { const r = rects[k]; if (!vis(r)) return; const d = Math.abs(mid(r) - H * .5) / (k === 'hero' ? 1.4 : 1); if (d < bd) { bd = d; best = k; } });
    return best;
  }

  let t0 = performance.now(), running = false, lastT = 0, spinIdle = 0;
  function frame(now) {
    running = false;
    const dt = clamp((now - lastT) / 1000 || .016, .001, .05); lastT = now; spinIdle += dt;
    readRects();
    active = pickActive() || active;
    let moving = false;
    /* hero (atom + word) */
    const hr = rects.hero, hv = vis(hr) && active === 'hero';
    const hs = hv ? 1 : 0; st.hero.s = damp(st.hero.s, hs, 9, dt);
    if (Math.abs(st.hero.s - hs) > .002) moving = true;
    hero.visible = st.hero.s > .01;
    if (hr && hero.visible) {
      const R = Math.min(hr.width, hr.height) * .34;
      hero.position.set(hr.left + hr.width * .5, H - (hr.top + hr.height * .5), 0);
      atom.scale.setScalar(R * st.hero.s); atom.position.set(hr.width * .08, -hr.height * .02, 0);
      user.yaw += user.vyaw * dt; user.pitch = clamp(user.pitch + user.vpitch * dt, -1.1, 1.1);
      if (!user.drag) { user.vyaw = damp(user.vyaw, 0, 2.2, dt); user.vpitch = damp(user.vpitch, 0, 2.2, dt); }
      atom.rotation.y = user.yaw + spinIdle * .35 + tilt.x * .6; atom.rotation.x = .3 + user.pitch + tilt.y * .5;
      electrons.forEach((m, i) => { const a = spinIdle * (1.1 + i * .23) + i * 2.1, hz = T.MathUtils.degToRad(i * 60);
        const x = Math.cos(a), y = Math.sin(a) * Math.cos(T.MathUtils.degToRad(68));
        m.position.set(x * Math.cos(hz) - y * Math.sin(hz), x * Math.sin(hz) + y * Math.cos(hz), Math.sin(a) * Math.sin(T.MathUtils.degToRad(68))); });
      if (heroPlane) { heroPlane.scale.set(hr.width * (DIST + 300) / DIST, hr.height * (DIST + 300) / DIST, 1); heroPlane.position.set((hero.position.x - W / 2) * 300 / DIST, (hero.position.y - H / 2) * 300 / DIST, -300); heroPlane.visible = true; }
      moving = true;
    }
    /* the travelling plate: lands in whichever slot is active */
    const tk = (active === 'log' || active === 'why' || active === 'close' || (active === 'feat' && !shotRows.has(featRow) && FEAT[featRow].shape === 'plate')) ? active : null;
    const ar = tk ? rects[tk] : null;
    const ts = st.trav;
    if (ar) {
      const R = tk === 'why' ? Math.min(ar.height * .3, ar.width * .25) : Math.min(ar.height * (tk === 'feat' ? .36 : tk === 'log' ? .36 : .4), ar.width * .36);
      const gx = ar.left + ar.width * (tk === 'log' ? .5 : .5), gy = H - (ar.top + ar.height * (tk === 'log' ? .5 : .5));
      if (ts.s < .01) { ts.x = gx; ts.y = gy + 80; }
      ts.x = damp(ts.x, gx, 7, dt); ts.y = damp(ts.y, gy, 7, dt); ts.s = damp(ts.s, R, 8, dt);
      let ty = tk === 'log' ? -.45 : tk === 'feat' ? FEAT[featRow].yaw : tk === 'why' ? 0 : .35, tp = tk === 'log' ? .12 : tk === 'feat' ? FEAT[featRow].pitch : tk === 'why' ? 0 : .1;
      if (tk === 'close') ty += spinIdle * .3;
      ts.yaw = damp(ts.yaw, ty, 6, dt); ts.pitch = damp(ts.pitch, tp, 6, dt);
      if (Math.abs(ts.x - gx) + Math.abs(ts.y - gy) > .4) moving = true;
    } else { ts.s = damp(ts.s, 0, 10, dt); }
    trav.visible = ts.s > 1;
    if (trav.visible) {
      user.yaw += (active === 'hero' ? 0 : user.vyaw * dt); if (active !== 'hero') user.pitch = clamp(user.pitch + user.vpitch * dt, -1.1, 1.1);
      if (!user.drag && active !== 'hero') { user.vyaw = damp(user.vyaw, 0, 2.2, dt); user.vpitch = damp(user.vpitch, 0, 2.2, dt); user.yaw = damp(user.yaw, 0, .6, dt); user.pitch = damp(user.pitch, 0, 1.2, dt); }
      user.flip = damp(user.flip, user.flipT, 7, dt);
      /* the drop: gravity, a bounce that loses energy, and a wobble when it lands */
      let lift = 0;
      if (dropping) { dropV -= 3600 * dt; dropY += dropV * dt;
        if (dropY <= 0) { dropY = 0; if (Math.abs(dropV) > 160) { dropV = -dropV * .36; wobV += 2.2 * (Math.random() < .5 ? -1 : 1) * Math.min(1, Math.abs(dropV) / 900); } else { dropV = 0; dropping = false; } }
        lift = dropY; moving = true; }
      wobV += (-wob * 90 - wobV * 6) * dt; wob += wobV * dt; if (Math.abs(wob) > .001 || Math.abs(wobV) > .01) moving = true;
      trav.position.set(ts.x, ts.y + lift + (tk === 'log' ? 0 : 0), 0);
      plate.rotation.set(ts.pitch + user.pitch, ts.yaw + user.yaw + user.flip + wob * .5, wob * .25);
      const want = tk === 'close' ? sizeOf(cfgWeight, unit) : { rr: 1, th: .26 };
      pScale.rr = damp(pScale.rr, want.rr, 9, dt); pScale.th = damp(pScale.th, want.th, 9, dt); if (Math.abs(pScale.rr - want.rr) > .002) moving = true;
      plate.scale.set(pScale.rr, pScale.rr, pScale.th / .26);
      trav.scale.setScalar(ts.s);
      if (tk === 'feat') setRing(plate, FEAT[featRow].ring || 'cream'); else if (tk === 'close') setRing(plate, ringName);
      if (user.drag || Math.abs(user.vyaw) > .01) moving = true;
      if (tk === 'close') moving = true;
    }
    /* the bar */
    const br = rects.bar, bv = vis(br);
    st.barS = damp(st.barS, bv ? 1 : 0, 9, dt);
    barG.visible = st.barS > .01;
    if (barG.visible && br) {
      const R = Math.min(br.height * .4, br.width / 8);
      barG.position.set(br.left + br.width * .5, H - (br.top + br.height * .5), 0);
      barG.scale.setScalar(R * st.barS);
      barG.rotation.set(.14 + user.pitch * 0, -.62 + (barSpin.yaw), 0);
      barG.children.forEach(c => { if (c.userData && c.userData.tx != null) { /* plates */ } });
      [-1, 1].forEach(side => loaded[side].forEach(o => {
        const u = o.userData; const sp = 140, ds = 18; const a = (u.tx - o.position.x) * sp - u.vx * ds; u.vx += a * dt; o.position.x += u.vx * dt;
        if (u.dx) { o.position.x = u.tx + side * u.dx; u.dx = 0; }
        o.rotation.y = Math.PI / 2; if (Math.abs(u.tx - o.position.x) > .002 || Math.abs(u.vx) > .01) moving = true;
      }));
      for (let i = leaving.length - 1; i >= 0; i--) { const o = leaving[i]; o.scale.multiplyScalar(1 - 6 * dt); o.position.x += Math.sign(o.position.x) * 8 * dt; if (o.scale.x < .02) { barG.remove(o); leaving.splice(i, 1); } moving = true; }
      if (Math.abs(barSpin.v) > .001 || barSpin.drag) moving = true;
      if (!barSpin.drag) { barSpin.yaw = damp(barSpin.yaw + barSpin.v * dt, 0, .5, dt); barSpin.v = damp(barSpin.v, 0, 3, dt); }
      if (barDirty) { moving = true; barDirty = false; }
      /* new plates start outside and are placed on first sight of the group */
      [-1, 1].forEach(side => loaded[side].forEach(o => { o.scale.z = o.userData.th / .26; o.scale.x = o.scale.y = o.userData.rr; }));
    }
    /* the belt */
    const bl = rects.belt, blv = vis(bl);
    beltG.visible = blv;
    if (blv) {
      const R = Math.min(bl.height * .34, bl.width * .2);
      beltG.position.set(bl.left + bl.width * .5, H - (bl.top + bl.height * .12), 0); beltG.scale.setScalar(R);
      swing.rotation.z = Math.sin(spinIdle * 1.6) * .08 * Math.exp(-((spinIdle - beltKick) % 40) * .0) ;
      beltG.rotation.y = .5; moving = true;
    }
    /* the ball: falls, bounces twice, rolls onto the full stop of the logo and stays there */
    if (finDot) {
      const d = finDot.getBoundingClientRect(), fr = rects.fin;
      if (!B.played && fr && fr.top < H * .62 && fr.bottom > H * .38) startBall();
      const R = d.width / 2, tx = d.left + R, ty = H - (d.top + d.height / 2);
      if (B.phase === 'drop') {
        B.t += dt; B.vy -= 3000 * dt; B.y += B.vy * dt;
        const floor = ty;
        if (B.y <= floor) { B.y = floor; if (Math.abs(B.vy) > 140) B.vy = -B.vy * .42; else { B.vy = 0; B.rest = true; } }
        if (!B.x0) B.x0 = tx - Math.min(W * .22, 220);
        const x = tx + (B.x0 - tx) * Math.exp(-B.t * 3.4);
        B.rot += (x - B.lastX) / Math.max(R, 1); B.lastX = x;
        ball.position.set(x, B.y, 0);
        if (B.rest && Math.abs(x - tx) < .5) { B.phase = 'done'; api.buzz && api.buzz(18); finDot.classList.add('landed'); }
        moving = true;
      } else if (B.phase === 'done') { ball.position.set(tx, ty, 0); }
      ball.visible = B.phase !== 'idle' && d.width > 0 && vis(rects.fin);
      ball.scale.setScalar(R); ball.rotation.z = B.rot;
      if (ball.visible && B.phase === 'done' && scrollMoving) moving = false;
    }
    if (hero.visible || trav.visible || barG.visible || beltG.visible || ball.visible) renderer.render(scene, cam);
    else renderer.clear();
    if (moving && !document.hidden) request();
  }
  const barSpin = { yaw: 0, v: 0, drag: false }; let beltKick = 0; const scrollMoving = false;
  const request = () => { if (!running) { running = true; requestAnimationFrame(frame); } };

  /* ---------- sizes ---------- */
  function resize() {
    W = innerWidth; H = innerHeight; const dpr = Math.min(devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    cam.aspect = W / H; cam.fov = 2 * Math.atan(H / (2 * DIST)) * 180 / Math.PI; cam.position.set(W / 2, H / 2, DIST); cam.updateProjectionMatrix(); request();
  }
  addEventListener('resize', resize); addEventListener('scroll', request, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) request(); });
  resize();

  /* ---------- touch: drag to spin (hero, plate slots, bar), keys, flip ---------- */
  function wireSpin(el, target) {
    if (!el) return;
    let px = 0, py = 0;
    el.addEventListener('pointerdown', e => { if (e.button) return; user.drag = true; barSpin.drag = target === 'bar'; px = e.clientX; py = e.clientY; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (!user.drag && !barSpin.drag) return; const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY;
      if (target === 'bar') { barSpin.yaw = clamp(barSpin.yaw + dx * .008, -1.2, 1.2); barSpin.v = dx * .3; }
      else { user.yaw += dx * .01; user.pitch = clamp(user.pitch + dy * .008, -1.1, 1.1); user.vyaw = dx * .5; user.vpitch = 0; }
      request(); });
    const up = () => { user.drag = false; barSpin.drag = false; request(); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('keydown', e => { const k = e.key; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (!d) return;
      e.preventDefault(); if (target === 'bar') barSpin.yaw = clamp(barSpin.yaw + d[0] * .2, -1.2, 1.2); else { user.yaw += d[0] * .3; user.pitch = clamp(user.pitch + d[1] * .2, -1.1, 1.1); } request(); });
  }
  [['hero', slots.hero], ['p', slots.log], ['p', slots.why], ['p', slots.close], ['bar', slots.bar]].forEach(([t, e]) => wireSpin(e, t));
  const flip = () => { user.flipT += Math.PI; request(); };

  /* ---------- the API the page uses ---------- */
  const out = {
    drop() { dropping = true; dropY = (rects.log ? rects.log.height : 300) * .4; dropV = 0; wobV += 1.4; request(); api.buzz && api.buzz(10); },
    flip,
    ball() { B.phase = 'idle'; B.x0 = 0; B.played = false; startBall(); },
    setBar(list, u) { setBarLoad(list, u); request(); },
    setBelt(list, u) { setBelt(list, u); beltKick = spinIdle; request(); },
    feat(i) { featRow = i; request(); },
    config(c) { if (c.unit) unit = c.unit; if (c.ring) { ringName = c.ring; setRing(plate, ringName); } if (c.w != null) cfgWeight = c.w;
      setLabel(plate, String(cfgWeight), unit.toUpperCase()); request(); },
    async tilt() { try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') return false; }
        if (tiltOn) return true; tiltOn = true;
        addEventListener('deviceorientation', e => { tilt.x = clamp((e.gamma || 0) / 45, -1, 1); tilt.y = clamp(((e.beta || 45) - 45) / 45, -1, 1); request(); }); return true; } catch (e) { return false; } },
    ready: drawWord().then(() => { request(); })
  };
  request();
  return out;
}
