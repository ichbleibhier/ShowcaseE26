/* Shared helpers for the direction prototypes: data access, formatting, screen routing. */
(function(){
  const D = window.E26_PROTO;
  const q = new URLSearchParams(location.search);
  if(q.get('embed')) document.documentElement.classList.add('embed');
  const U = D.units;
  const fmt = n=> Math.round(n).toLocaleString('en-US');
  const kfmt = n=> n >= 1e6 ? (n/1e6).toFixed(2).replace(/0$/,'') + 'M' : n >= 1e4 ? Math.round(n/1000) + 'k' : fmt(n);
  const w = n=> (n == null ? '—' : (Math.round(n * 10) / 10).toString());
  const esc = s=> String(s == null ? '' : s).replace(/[&<>"]/g, c=> ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const lower = s=> String(s).toLowerCase();
  /* Plain words for each lift's job, so a beginner knows what a name is for. Prototype copy. */
  const MUSCLE = {
    'Smith Flat Bench Press':'chest', 'Incline Dumbbell Bench Press':'upper chest',
    'Weighted Chest Dips':'chest and triceps', 'Mid Cable Fly (on bench)':'chest',
    'Dumbbell Lateral Raise':'side of the shoulders', 'Overhead Cable Triceps Extension':'back of the arms'
  };
  const DAYWORDS = {push:'chest, shoulders and triceps', pull:'back and biceps', legs:'legs and core'};
  const dayWords = id=> DAYWORDS[(String(id).match(/^(push|pull|legs)/) || [])[1]] || '';
  const screen = q.get('s') || 'today';
  function route(map){
    const el = document.getElementById('app');
    const draw = map[screen] || map.today;
    el.innerHTML = draw();
    document.querySelectorAll('.proto-nav a').forEach(a=> a.classList.toggle('on', a.dataset.s === screen));
    if(map.after) map.after(screen);
  }
  function navHTML(list){
    return '<nav class="proto-nav" aria-label="Prototype screens">' + (list || ['today','workout','records','settings'])
      .map(s=> `<a data-s="${s}" href="?s=${s}">${s}</a>`).join('') + '</nav>';
  }
  window.P = {D, U, fmt, kfmt, w, esc, lower, MUSCLE, dayWords, screen, route, navHTML};
})();
