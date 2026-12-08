/* ELEMENT 26 launch site: the live 3D stage, for the parts you touch: the plate (why, features, the
   configurator), the bar and the belt. The hero and the log section use the app's own baked glass
   renders; this layer matches their look: dark studio, thin soft-box strips, a cream number behind
   the plate for the glass to refract, iridescent rim.
   One renderer, one canvas. The canvas is sized to the visible slot only (so the transmission pass is
   small), draws only while something moves, and is never made without WebGL or with Reduce Motion. */
import * as T from 'three';

const $ = (s, r = document) => r.querySelector(s);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export function startStage(api) {
  const slots = { bar: $('#slotBar'), belt: $('#slotBelt'), why: $('#slotWhy'), feat: $('#featImg'), close: $('#slotClose') };
  if (!slots.why || !slots.bar) return null;

  /* ---------- renderer, camera, light ---------- */
  const canvas = document.createElement('canvas');
  canvas.className = 'stage3d'; canvas.setAttribute('aria-hidden', 'true'); canvas.style.display = 'none';
  document.body.appendChild(canvas);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
    let W = innerWidth, H = innerHeight;
  const DIST = 1300; /* gentle perspective: a flat face reflects different light across it; z = 0 maps 1:1 to CSS px */
  const cam = new T.PerspectiveCamera(30, W / H, 100, 9000);
  const scene = new T.Scene();
  { const pm = new T.PMREMGenerator(renderer), e = new T.Scene(); e.background = new T.Color(0x020202);
    const pan = (w, h, x, y, z, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i * .97), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
    pan(9, 1.6, 0, 9, 3, 26); pan(1.4, 12, -9, 1, 2, 18); pan(1.1, 10, 9, 0, 3, 12); pan(6, 1, 0, -8, 1, 5); pan(2.5, 2.5, 0, 3, -9, 8); pan(1, 8, -3, 0, 9, 10); pan(.8, 8, 4, 1, -8, 6);
    scene.environment = pm.fromScene(e, 0.02).texture; pm.dispose(); }
  const key = new T.DirectionalLight(0xffffff, .8); key.position.set(-400, 700, 900); scene.add(key);

  /* dark glass like the app's dark glass core: glossy black body, a clear coat, thin-film colour at the
     rim, bright soft-box strips in it. No transmission pass, so it is cheap to draw. */
  const glass = () => new T.MeshPhysicalMaterial({
    color: 0x0b0b0c, metalness: 0, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.025, ior: 1.5,
    iridescence: 0.5, iridescenceIOR: 1.35, iridescenceThicknessRange: [220, 560], envMapIntensity: 1.7, specularIntensity: 1
  });
  const steel = new T.MeshStandardMaterial({ color: 0xc9c4ba, metalness: 1, roughness: 0.3, envMapIntensity: 1.3 });
  const matte = new T.MeshStandardMaterial({ color: 0x1b1a18, roughness: 0.85, metalness: 0 });

  /* ---------- the plate: a bumper-plate profile with a domed face; axis along +z ---------- */
  const face = []; for (let i = 0; i <= 14; i++) { const r = .22 + .64 * i / 14; face.push([r, .09 + .12 * Math.sin(Math.PI * (r - .22) / .64)]); }
  const PROFILE = [[.11, -.13], [.2, -.13], ...face.map(p => [p[0], -p[1]]), [.88, -.11], [.97, -.11], [1, -.08], [1, .08], [.97, .11], [.88, .11], ...face.slice().reverse(), [.2, .13], [.11, .13], [.11, -.13]].map(p => new T.Vector2(p[0], p[1]));
  const plateGeo = new T.LatheGeometry(PROFILE, 112); plateGeo.rotateX(Math.PI / 2);
  const ringGeo = new T.RingGeometry(.885, .965, 96);
  const RING_COL = { cream: 0xebe6dc, graphite: 0x2a2825, amber: 0xd9a24a };
  function makePlate(ring) {
    const g = new T.Group(); g.add(new T.Mesh(plateGeo, glass()));
    const rm = new T.MeshStandardMaterial({ color: RING_COL[ring || 'cream'], roughness: .5, metalness: 0, side: T.DoubleSide });
    const r1 = new T.Mesh(ringGeo, rm), r2 = new T.Mesh(ringGeo, rm); r1.position.z = .12; r2.position.z = -.12; r2.rotation.y = Math.PI; g.add(r1, r2);
    g.userData.ringMat = rm; return g;
  }
  const setRing = (g, n) => g.userData.ringMat.color.setHex(RING_COL[n] || RING_COL.cream);

  /* the cream number behind the plate: what the glass bends (opaque pass, so it shows in the refraction) */
  function numberTex(txt) {
    const c = document.createElement('canvas'); c.width = 768; c.height = 768; const g = c.getContext('2d');
    g.fillStyle = '#ebe6dc'; g.font = '800 420px "Inter Display", Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    if ('letterSpacing' in g) g.letterSpacing = '-12px';
    g.fillText(txt, 384, 520); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const decalMat = new T.MeshBasicMaterial({ map: numberTex('45'), transparent: true, depthWrite: false, toneMapped: false });
  const plate = makePlate('cream');
  { const d1 = new T.Mesh(new T.PlaneGeometry(1.15, 1.15), decalMat), d2 = new T.Mesh(new T.PlaneGeometry(1.15, 1.15), decalMat);
    d1.position.z = .215; d2.position.z = -.215; d2.rotation.y = Math.PI; plate.add(d1, d2); } const trav = new T.Group(); trav.add(plate); scene.add(trav);

  /* ---------- the bar ---------- */
  const barG = new T.Group(); scene.add(barG);
  { const shaft = new T.Mesh(new T.CylinderGeometry(.0622, .0622, 6.6, 32), steel); shaft.rotation.z = Math.PI / 2; barG.add(shaft);
    [-1, 1].forEach(s => { const sl = new T.Mesh(new T.CylinderGeometry(.111, .111, 2.3, 40), steel); sl.rotation.z = Math.PI / 2; sl.position.x = s * 2.2; barG.add(sl);
      const cap = new T.Mesh(new T.SphereGeometry(.111, 24, 16), steel); cap.position.x = s * 3.35; barG.add(cap);
      const col = new T.Mesh(new T.CylinderGeometry(.17, .17, .16, 40), steel); col.rotation.z = Math.PI / 2; col.position.x = s * 1.18; barG.add(col); }); }
  const loaded = { '-1': [], '1': [] }, leaving = []; let barDirty = false;
  const hmaxOf = u => (u === 'lb' ? 45 : 25);
  const sizeOf = (p, u) => ({ rr: .52 + .48 * (p / hmaxOf(u)), th: .09 + .17 * (p / hmaxOf(u)) });
  function setBarLoad(list, u) {
    [-1, 1].forEach(side => {
      const arr = loaded[side];
      while (arr.length > list.length) { const o = arr.pop(); leaving.push(o); }
      let x = 1.28;
      list.forEach((p, i) => {
        const { rr, th } = sizeOf(p, u); let o = arr[i];
        if (!o || o.userData.w !== p || o.userData.u !== u) {
          if (o) leaving.push(o);
          o = makePlate('cream'); o.userData = Object.assign(o.userData, { w: p, u, rr, th, dx: 3.2, vx: 0 });
          o.scale.set(rr, rr, th / .26); barG.add(o); arr[i] = o;
        }
        const half = o.userData.th / 2 + .01; o.userData.tx = side * (x + half); x += half * 2;
      });
    });
    barDirty = true;
  }

  /* ---------- the belt ---------- */
  const beltG = new T.Group(); scene.add(beltG);
  const beltRing = new T.Mesh(new T.TorusGeometry(.5, .07, 20, 64), matte); beltRing.scale.set(1.3, 1, 1); beltG.add(beltRing);
  const swing = new T.Group(); beltG.add(swing); swing.position.y = -.45;
  const chain = new T.Mesh(new T.CylinderGeometry(.025, .025, 1, 12), steel); chain.scale.y = .9; chain.position.y = -.45; swing.add(chain);
  const hung = [];
  function setBelt(list, u) {
    hung.forEach(h => swing.remove(h)); hung.length = 0;
    list.slice(0, 3).forEach((p, i) => { const { rr, th } = sizeOf(p, u); const m = makePlate('cream');
      m.scale.set(rr * .8, rr * .8, th / .26 * .8); m.position.y = -.9 - rr * .8 - i * .52; m.rotation.y = .5; swing.add(m); hung.push(m); });
  }

  /* ---------- per-frame ---------- */
  let unit = 'lb', ringName = 'cream', cfgWeight = 45, featRow = 0, running = false, lastT = 0, spin = 0, beltKick = 0;
  const pScale = { rr: 1, th: .26 }, ts = { x: 0, y: 0, s: 0, yaw: -.45, pitch: .12 };
  const user = { yaw: 0, pitch: 0, vyaw: 0, vpitch: 0, drag: false, flip: 0, flipT: 0 }, barSpin = { yaw: 0, v: 0, drag: false };
  const rects = {};
  const vis = r => r && r.bottom > -60 && r.top < H + 60 && r.width > 0 && getComputedStyle(slotEl(r)).display !== 'none';
  const slotEl = r => r.__el;
  const readRects = () => { for (const k in slots) { const e = slots[k]; if (e) { const r = e.getBoundingClientRect(); r.__el = e; rects[k] = r; } } };
  const FEAT = [{ yaw: -.5, pitch: .15, ring: 'cream' }, { yaw: .4, pitch: .1, ring: 'graphite' }, { yaw: .7, pitch: -.1, ring: 'amber' }, { yaw: -.2, pitch: .3, ring: 'graphite' },
    { yaw: -.5, pitch: .2, ring: 'cream' }, { yaw: 0, pitch: 0, ring: 'cream' }, { yaw: .5, pitch: .1, ring: 'amber' }, { yaw: -.6, pitch: 0, ring: 'cream' },
    { yaw: .2, pitch: .3, ring: 'graphite' }, { yaw: .9, pitch: .1, ring: 'graphite' }, { yaw: 0, pitch: .4, ring: 'cream' }];
  const shotRows = new Set(); document.querySelectorAll('.row').forEach((r, i) => { if (r.hasAttribute('data-shot')) shotRows.add(i); });
  let sub = { x: -1, y: -1, w: 0, h: 0 };

  function frame(now) {
    running = false;
    const dt = clamp((now - lastT) / 1000 || .016, .001, .05); lastT = now; spin += dt;
    readRects(); let moving = false;
    /* which slot holds the plate: the one nearest the middle of the screen among why, features, close */
    let tk = null, bd = 1e9;
    ['why', 'feat', 'close'].forEach(k => { const r = rects[k]; if (!vis(r)) return; if (k === 'feat' && shotRows.has(featRow)) return; const d = Math.abs((r.top + r.bottom) / 2 - H / 2); if (d < bd) { bd = d; tk = k; } });
    const ar = tk ? rects[tk] : null;
    if (ar) {
      const R = tk === 'why' ? Math.min(ar.height * .3, ar.width * .25) : Math.min(ar.height * (tk === 'feat' ? .34 : .4), ar.width * .34);
      const gx = ar.left + ar.width / 2, gy = H - (ar.top + ar.height / 2);
      if (ts.s < .01) { ts.x = gx; ts.y = gy + 60; }
      ts.x = damp(ts.x, gx, 8, dt); ts.y = damp(ts.y, gy, 8, dt); ts.s = damp(ts.s, R, 9, dt);
      const ty = tk === 'feat' ? FEAT[featRow].yaw : tk === 'why' ? -.3 : .35, tp = tk === 'feat' ? FEAT[featRow].pitch : tk === 'why' ? .1 : .12;
      ts.yaw = damp(ts.yaw, ty, 6, dt); ts.pitch = damp(ts.pitch, tp, 6, dt);
      if (Math.abs(ts.x - gx) + Math.abs(ts.y - gy) + Math.abs(ts.s - R) > .6) moving = true;
    } else ts.s = damp(ts.s, 0, 10, dt);
    trav.visible = ts.s > 1;
    if (trav.visible) {
      user.yaw += user.vyaw * dt; user.pitch = clamp(user.pitch + user.vpitch * dt, -1.1, 1.1);
      if (!user.drag) { user.vyaw = damp(user.vyaw, 0, 2.4, dt); user.vpitch = damp(user.vpitch, 0, 2.4, dt); user.yaw = damp(user.yaw, 0, .5, dt); user.pitch = damp(user.pitch, 0, 1, dt); }
      user.flip = damp(user.flip, user.flipT, 7, dt);
      const want = tk === 'close' ? sizeOf(cfgWeight, unit) : { rr: 1, th: .26 };
      pScale.rr = damp(pScale.rr, want.rr, 9, dt); pScale.th = damp(pScale.th, want.th, 9, dt);
      plate.scale.set(pScale.rr, pScale.rr, pScale.th / .26);
      plate.rotation.set(ts.pitch + user.pitch, ts.yaw + user.yaw + user.flip, 0);
      trav.position.set(ts.x, ts.y, 0); trav.scale.setScalar(ts.s);
      if (tk === 'feat') setRing(plate, FEAT[featRow].ring); else if (tk === 'close') setRing(plate, ringName); else setRing(plate, 'cream');
      if (user.drag || Math.abs(user.vyaw) > .01 || Math.abs(user.yaw) > .004 || Math.abs(user.pitch) > .004 || Math.abs(user.flip - user.flipT) > .01 || Math.abs(pScale.rr - want.rr) > .002) moving = true;
    }
    /* the bar */
    const br = rects.bar, bv = vis(br);
    barG.visible = bv;
    if (bv) {
      const R = Math.min(br.height * .4, br.width / 8);
      barG.position.set(br.left + br.width / 2, H - (br.top + br.height / 2), 0); barG.scale.setScalar(R);
      barG.rotation.set(.14, -.62 + barSpin.yaw, 0);
      [-1, 1].forEach(side => loaded[side].forEach(o => { const u = o.userData; const a = (u.tx - o.position.x) * 140 - u.vx * 18; u.vx += a * dt; o.position.x += u.vx * dt;
        if (u.dx) { o.position.x = u.tx + side * u.dx; u.dx = 0; } o.rotation.y = Math.PI / 2; if (Math.abs(u.tx - o.position.x) > .002 || Math.abs(u.vx) > .01) moving = true; }));
      for (let i = leaving.length - 1; i >= 0; i--) { const o = leaving[i]; o.scale.multiplyScalar(1 - 6 * dt); o.position.x += Math.sign(o.position.x) * 8 * dt; if (o.scale.x < .02) { barG.remove(o); leaving.splice(i, 1); } moving = true; }
      if (!barSpin.drag) { barSpin.yaw = damp(barSpin.yaw + barSpin.v * dt, 0, .5, dt); barSpin.v = damp(barSpin.v, 0, 3, dt); }
      if (Math.abs(barSpin.v) > .001 || barSpin.drag || Math.abs(barSpin.yaw) > .003 || barDirty) moving = true; barDirty = false;
    }
    /* the belt: swings for about two seconds after a change, then rests */
    const bl = rects.belt, blv = vis(bl); beltG.visible = blv;
    if (blv) {
      const R = Math.min(bl.height * .34, bl.width * .2);
      beltG.position.set(bl.left + bl.width / 2, H - (bl.top + bl.height * .12), 0); beltG.scale.setScalar(R); beltG.rotation.y = .5;
      const since = spin - beltKick; swing.rotation.z = Math.sin(spin * 5) * .14 * Math.exp(-since * 1.6); if (since < 3.2) moving = true;
    }
    /* draw only inside a canvas the size of what is visible */
    const boxes = [];
    if (trav.visible && ar) boxes.push(ar); if (bv) boxes.push(br); if (blv) boxes.push(bl);
    if (!boxes.length) { canvas.style.display = 'none'; sub.w = 0; return; }
    const m = 24, x0 = Math.max(0, Math.floor(Math.min(...boxes.map(b => b.left)) - m)), y0 = Math.max(0, Math.floor(Math.min(...boxes.map(b => b.top)) - m));
    const x1 = Math.min(W, Math.ceil(Math.max(...boxes.map(b => b.right)) + m)), y1 = Math.min(H, Math.ceil(Math.max(...boxes.map(b => b.bottom)) + m));
    if (x0 !== sub.x || y0 !== sub.y || x1 - x0 !== sub.w || y1 - y0 !== sub.h) {
      sub = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
      canvas.style.cssText = `display:block;left:${sub.x}px;top:${sub.y}px;width:${sub.w}px;height:${sub.h}px`;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(sub.w, sub.h, false);
      cam.aspect = W / H; cam.fov = 2 * Math.atan(H / (2 * DIST)) * 180 / Math.PI; cam.position.set(W / 2, H / 2, DIST); cam.setViewOffset(W, H, sub.x, sub.y, sub.w, sub.h); cam.updateProjectionMatrix();
    }
    renderer.render(scene, cam);
    if (moving && !document.hidden) request();
  }
  const request = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
  addEventListener('resize', () => { W = innerWidth; H = innerHeight; sub.w = 0; request(); });
  addEventListener('scroll', request, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) request(); });

  /* ---------- touch: drag to spin, keys ---------- */
  function wireSpin(el, bar) {
    if (!el) return; let px = 0, py = 0;
    el.addEventListener('pointerdown', e => { if (e.button) return; if (bar) barSpin.drag = true; else user.drag = true; px = e.clientX; py = e.clientY; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (!user.drag && !barSpin.drag) return; const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY;
      if (bar) { barSpin.yaw = clamp(barSpin.yaw + dx * .008, -1.2, 1.2); barSpin.v = dx * .3; } else { user.yaw += dx * .01; user.pitch = clamp(user.pitch + dy * .008, -1.1, 1.1); user.vyaw = dx * .5; user.vpitch = 0; } request(); });
    const up = () => { user.drag = false; barSpin.drag = false; request(); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault();
      if (bar) barSpin.yaw = clamp(barSpin.yaw + d[0] * .2, -1.2, 1.2); else { user.yaw += d[0] * .3; user.pitch = clamp(user.pitch + d[1] * .2, -1.1, 1.1); } request(); });
  }
  wireSpin(slots.why); wireSpin(slots.close); wireSpin(slots.bar, true);

  /* ---------- what the page calls ---------- */
  const redrawNumber = () => { decalMat.map.dispose(); decalMat.map = numberTex(String(cfgWeight)); decalMat.needsUpdate = true; };
  return {
    flip() { user.flipT += Math.PI; request(); },
    setBar(list, u) { setBarLoad(list, u); request(); },
    setBelt(list, u) { setBelt(list, u); beltKick = spin; request(); },
    feat(i) { featRow = i; request(); },
    config(c) { if (c.unit) unit = c.unit; if (c.ring) { ringName = c.ring; setRing(plate, ringName); } if (c.w != null && c.w !== cfgWeight) { cfgWeight = c.w; redrawNumber(); } request(); },
    ready: (document.fonts && document.fonts.load ? document.fonts.load('800 100px "Inter Display"').catch(() => {}) : Promise.resolve()).then(() => { redrawNumber(); request(); })
  };
}
