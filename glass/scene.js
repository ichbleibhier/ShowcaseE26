/*
 * scene.js — builds a screen's glass art from layout.js, so nobody writes shape markup by hand.
 *
 *   GlassScene.mount(document.querySelector('#screen'), 'today', { base: '../', day: 'push-b' });
 *   GlassScene.unmount();
 *
 * The container must be position:relative. Heroes with a baked word are drawn as <video> (a still
 * under reduced motion or on high-density touch screens). Heroes with a live number are drawn as a glass overlay you place above the text.
 * Needs glass-config.js, layout.js, glass-motion.js loaded first.
 */
(function () {
  let root = null;
  /* THE LAST FEW SCREENS' GLASS, KEPT. Rebuilding a scene on every tab switch reloaded and
     re-decoded its hero video, and on History re-unpacked a 3.7 MB light map before the
     capsule could show, so a quick switch caught heroes half-arrived, some shapes and not
     others, or the number changing face. The Body tab, whose art is all stills, was the
     one screen that always opened clean. Now a screen's layer is detached and paused on the
     way out and re-attached on the way back. Three are kept, least recently used dropped,
     because each holds a decoded video. The intro's own scene is never kept. */
  const KEEP = 3;
  const kept = new Map();               // key -> { layer, saved }
  let current = null;                   // key of the mounted scene, if it can be kept

  function el(tag, cls, style) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (style) Object.assign(e.style, style);
    return e;
  }
  const px = (n) => n + 'px';

  function hero(container, h, o) {
    if (!h) return null;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fill = (s) => s.replace('{day}', o.day || 'push-b');
    if (h.video) {
      // WHAT THIS ACTUALLY BUYS, because the first comment here overstated it.
      // The poster and video share the same native resolution.
      const denseTouch = matchMedia('(pointer: coarse) and (min-resolution: 2.5dppx)').matches;
      const stillOnDenseTouch = (window.GLASS_CONFIG || {}).stillHeroOnDenseTouch !== false;
      if (reduce || (stillOnDenseTouch && denseTouch)) {
        const im = el('img', 'hero-media');
        im.alt = ''; im.src = o.base + fill(h.poster);
        container.append(im); return im;
      }
      const v = el('video', 'hero-media');
      v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.setAttribute('aria-hidden', 'true');
      v.poster = o.base + fill(h.poster);
      container.append(v);
      const play = () => {
        v.src = o.base + fill(h.video);
        v.play().catch(() => {});
      };
      if (o.instant) GlassMotion.afterPaint(() => { if (v.isConnected) play(); });
      else play();
      return v;
    }
    // live-number hero: a glass overlay, above the text
    const d = el('div', 'glass front', { left: '0', top: '0', width: px(h.w), height: px(h.h) });
    d.dataset.glassHero = '';
    if (h.turn) d.dataset.turn = o.base + h.turn;
    if (h.refraction) d.dataset.refraction = o.base + h.refraction;
    if (h.overlay && (!reduce || !h.still)) {
      if (h.fps) d.dataset.fps = h.fps;
      d.dataset.sheet = o.base + h.overlay; d.dataset.frames = h.frames; d.dataset.cols = h.cols;
    } else d.dataset.still = o.base + h.still;
    d.dataset.depth = '0.2'; d.dataset.bob = String(h.bob ?? 0);
    d.setAttribute('aria-hidden', 'true');
    container.append(d);
    return d;
  }

  function mount(container, screen, opts) {
    unmount();
    const o = Object.assign({ base: '', layout: window.GLASS_LAYOUT }, opts);
    /* The key holds everything that changes what gets built, including whether the
       hero is a still rather than a video, so a changed setting builds afresh. */
    const reduceNow = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stillHero = reduceNow || ((window.GLASS_CONFIG || {}).stillHeroOnDenseTouch !== false
      && matchMedia('(pointer: coarse) and (min-resolution: 2.5dppx)').matches);
    const key = screen === 'intro' ? null
      : [screen, o.day || '', o.hero === false ? 'nohero' : 'hero', o.base,
         stillHero ? 'still' : 'video'].join('|');
    const back = key && kept.get(key);
    if (back) {
      kept.delete(key);
      root = container;
      current = key;
      // arrives exactly as a fresh layer would: instantly only when asked to
      back.layer.toggleAttribute('data-glass-instant', !!o.instant);
      back.layer.dataset.glassKept = '1';
      container.append(back.layer);
      GlassMotion.restore(back.saved);
      return back.layer;
    }
    current = key;
    const L = o.layout, S = L.screens[screen];
    if (!S) throw new Error('GlassScene: no screen "' + screen + '" in layout');
    root = container;
    const stagger = ((window.GLASS_CONFIG || {}).entrance || {}).stagger || 60;
    const layer = el('div', 'glass-layer');
    layer.setAttribute('aria-hidden', 'true');
    if (o.instant) layer.setAttribute('data-glass-instant', '');
    layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:visible';
    if (o.hero !== false) hero(layer, S.hero, o);
    (S.shapes || []).forEach((it, i) => {
      const def = it.still ? { still: it.still } : L.shapes[it.shape];
      if (!def) { console.warn('GlassScene: unknown shape', it.shape); return; }
      const d = el('div', 'glass ' + (it.layer || 'front'),
        { left: px(it.x), top: px(it.y), width: px(it.w), height: px(it.h) });
      const spin = def.sheet && it.spin === true;
      d.dataset[spin ? 'sheet' : 'still'] = o.base + (spin ? def.sheet : def.still);
      if (spin) { d.dataset.frames = def.frames; d.dataset.cols = def.cols; }
      else if (screen !== 'intro' && def.turn) d.dataset.turn = o.base + def.turn;
      for (const k of ['depth', 'fps', 'bob', 'period']) if (it[k] != null) d.dataset[k] = it[k];
      d.style.setProperty('--glass-delay', (o.delay || 0) + i * stagger + 'ms');
      layer.append(d);
    });
    container.append(layer);
    GlassMotion.mount(layer);
    return layer;
  }

  function release(layer) {
    const video = layer.querySelector('video.hero-media');
    layer.remove();
    if (video) GlassMotion.releaseVideo(video);
  }
  function unmount() {
    if (!root) return;
    const layer = current && root.querySelector('.glass-layer');
    if (layer) {
      const saved = GlassMotion.suspend();
      const video = layer.querySelector('video.hero-media');
      if (video) video.pause();
      layer.remove();
      kept.set(current, { layer, saved });
      while (kept.size > KEEP) {
        const [oldest, entry] = kept.entries().next().value;
        kept.delete(oldest);
        GlassMotion.discard(entry.saved);
        release(entry.layer);
      }
      root.querySelectorAll('.glass-layer').forEach(release);
      root = null;
      current = null;
      return;
    }
    current = null;
    GlassMotion.unmount();
    root.querySelectorAll('.glass-layer').forEach(layer => {
      const video = layer.querySelector('video.hero-media');
      layer.remove();
      if (video) GlassMotion.releaseVideo(video);
    });
    root = null;
  }
  // The stills are shared across tabs. Load two at a time during startup so the
  // next screen has artwork before its independently loaded turn is ready.
  addEventListener('load', () => {
    const layout = window.GLASS_LAYOUT;
    if (!layout) return;
    /* Only the screens that still show glass (window.GLASS_LIVE_SCREENS, set by the app).
       Warming art for a screen that no longer draws any is bandwidth and decode time
       spent at startup, on the phone, for nothing. */
    const live = window.GLASS_LIVE_SCREENS;
    const screens = Object.entries(layout.screens).filter(([key]) => !live || live.includes(key)).map(([, sc]) => sc);
    const usedShapes = new Set(screens.flatMap(sc => (sc.shapes || []).map(it => it.shape)));
    const posters = new Set(Object.entries(layout.shapes)
      .filter(([key]) => !live || usedShapes.has(key)).map(([, shape]) => shape.still + '.webp'));
    for (const screen of screens) {
      if (screen.hero?.still) posters.add(screen.hero.still + '.webp');
      if (screen.hero?.poster && !screen.hero.poster.includes('{day}')) posters.add(screen.hero.poster);
    }
    /* TODAY'S POSTER WAS NEVER WARMED, because its path names the day and the day is not
       known here, so it was skipped. Today is the first screen and the one most often
       returned to, and on iOS its hero showed nothing for up to a second while the poster
       decoded. All six are small, so all six are warmed, first. */
    const today = screens.map(screen => screen.hero?.poster)
      .find(poster => poster && poster.includes('{day}'));
    if (today) {
      const days = ['push-a', 'push-b', 'pull-a', 'pull-b', 'legs-a', 'legs-b'];
      const first = new Set(days.map(day => today.replace('{day}', day)));
      for (const poster of posters) first.add(poster);
      posters.clear();
      for (const poster of first) posters.add(poster);
    }
    const queue = posters.values();
    async function warmNext() {
      for (const src of queue) {
        const image = new Image();
        image.fetchPriority = 'low';
        image.src = src;
        try { await image.decode(); } catch (err) { /* the visible scene can retry */ }
      }
    }
    warmNext();
    warmNext();
  }, { once: true });

  /* Drop every kept layer, so the next visit to any screen is a first visit. */
  function forget() {
    for (const entry of kept.values()) { GlassMotion.discard(entry.saved); release(entry.layer); }
    kept.clear();
  }
  window.GlassScene = { mount, unmount, forget };
})();
