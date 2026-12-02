/* The twelve screens, and the six-to-ten seconds that shows what each one is for.

   Every step drives the app through a control a user would actually press — a chip,
   a checkbox, an input — rather than setting state and re-rendering. That matters
   because the brief asks for the app's real transitions: pressing .nb-metric-b runs
   the same recolour the app runs, with the same duration and easing, and no amount of
   re-rendering by hand reproduces it.

   Each scenario is a plain object:
     tab / setPage  where the app starts
     scroll         a fixed scroll offset, so a frame is never mid-momentum
     setup()        fixture surgery before the first render (starting a session, etc.)
     steps[]        {at, label, run} — at is seconds of virtual time

   WHAT I COULD NOT DO AS ASKED, noted on the screen it affects. Three of the twelve
   are not where the brief expected them, and one does not exist at all.
*/

export const SCREENS = [

/* ---------------------------------------------------------------- 01 today */
{ id: '01-today', title: 'Today', tab: 'today', duration: 7, still: 3.0,
  alsoArt: ['workout'],
  plain: ['Today\u2019s workout, ready to start.', 'No deciding, no spreadsheet \u2014 just press start.'],
  shows: 'The cycle strip, the day\u2019s hero, the one-line brief and the start button, ending on the press that opens the session.',
  /* THE CYCLE STRIP IS A DISPLAY HERE, NOT A CONTROL. Its pills go through
     slotIsPast/slotIsLocked, and with free day choice off (daysFree() is false on this
     fixture) every pill but today's is inert by design — re-running a day you have done
     and jumping past one you have not are the two ways the far end stops getting
     trained. Pressing an inert pill was the first version of this script and it filmed
     seven seconds of nothing. The press that does something on this screen is Start
     workout, so that is what it shows; the still is pinned to 3.0s so the
     representative frame is Today rather than the session it opens. */
  scenario: `
  return Object.assign([
    {at: 0.0, label: 'the screen as it opens', run: function(){}},
    {at: 4.8, label: 'Start workout is pressed and the session opens', run: function(){
       var b = document.querySelector('.dg-start'); if(b) b.click();
     }}
  ], {tab: 'today', scroll: 0});` },

/* ------------------------------------------------------------- 02 workout */
{ id: '02-workout', title: 'Logging a set', tab: 'workout', duration: 10,
  plain: ['Type the weight, tick it off.', 'Your rest starts itself, timed for the lift.'],
  shows: 'A set being entered, ticked done, the rest timer starting, and the plate line.',
  setup: `
    migrate(); try{ applySplit(); }catch(e){}
    var wid = (typeof todaysWorkoutId === 'function' && todaysWorkoutId()) || 'pushA';
    startWorkout(wid);
    var pf = document.getElementById('preflight'); if(pf) pf.remove();
    try{ PF = null; }catch(e){}
    document.body.classList.remove('pfl-open','onboarding','ai-open');
    try{ hideModal(); }catch(e){}
    if(S.active){
      S.active.startedAt = Date.now() - (18*60 + 42) * 1000;
      var e0 = S.active.entries[0];
      if(e0 && e0.sets){
        e0.sets.slice(0,2).forEach(function(st, i){
          st.weight = '105'; st.reps = String(10 - i); st.rpe = '8'; st.done = true;
        });
        /* the third set is the one the film fills in */
        if(e0.sets[2]){ e0.sets[2].weight = ''; e0.sets[2].reps = ''; e0.sets[2].done = false; }
      }
    }`,
  scenario: `
  /* Each cell carries its own coordinates: data-e is the exercise, data-s the set,
     data-f the field. There is no row wrapper to search inside — the earlier guess at
     one matched nothing and every step quietly did nothing. */
  function cell(f){ return document.querySelector('[data-e="0"][data-s="2"][data-f="' + f + '"]'); }
  function set(el, v){ if(!el) return; el.value = v;
    el.dispatchEvent(new Event('input', {bubbles:true}));
    el.dispatchEvent(new Event('change', {bubbles:true})); }
  return Object.assign([
    {at: 0.0, label: 'mid-session, two sets already down', run: function(){}},
    {at: 1.4, label: 'the weight goes in',  run: function(){ set(cell('weight'), '105'); }},
    {at: 3.0, label: 'the reps go in',      run: function(){ set(cell('reps'), '9'); }},
    {at: 4.4, label: 'effort is chosen',    run: function(){ set(cell('rpe'), '8'); }},
    {at: 6.0, label: 'the set is ticked and the rest timer starts', run: function(){
       var chk = cell('done'); if(chk) chk.click();
     }}
  ], {tab: 'workout', scroll: 420});` },

/* ---------------------------------------------------------------- 03 body */
{ id: '03-body', title: 'Body', tab: 'body', duration: 9,
  plain: ['Shows which muscles need more work.', 'You stop guessing what to train next.'],
  shows: 'The anatomy map, the four gauges, and a weak-point flag. The map recolours as the measure changes.',
  scenario: `
  /* The chips are keyed by the measure, not by their label: data-metricpick is
     fatigue | volume | recovery | growth | injury, shown as Tired, Sets, Ready, Growth,
     Overdoing. Matching on the visible word broke on the ones whose label and key
     differ, which was most of them. */
  function chip(key){ return document.querySelector('[data-metricpick="' + key + '"]'); }
  return Object.assign([
    {at: 0.0, label: 'tiredness, as the screen opens', run: function(){}},
    {at: 2.4, label: 'the map recolours to sets done', run: function(){ var b = chip('volume'); if(b) b.click(); }},
    {at: 4.8, label: 'and again to readiness',          run: function(){ var b = chip('recovery'); if(b) b.click(); }},
    {at: 7.0, label: 'and to growth',                   run: function(){ var b = chip('growth'); if(b) b.click(); }}
  ], {tab: 'body', scroll: 300});` },

/* -------------------------------------------------------------- 04 volume */
/* NOT ON BODY. Weekly volume against MEV/MAV/MRV is the Plan tab's own list — .pv-r rows,
   each carrying the muscle, the week's sets and the floor it is measured against. */
{ id: '04-volume', title: 'Weekly volume', tab: 'program', duration: 8,
  plain: ['How much work each muscle got.', 'Too little does nothing; too much digs a hole.'],
  shows: 'A week of sets per muscle against its minimum, target and maximum, and one muscle opened onto its own landmark bar.',
  scenario: `
  return Object.assign([
    {at: 0.0, label: 'the week as it stands', run: function(){}},
    /* The 2026.12.02 revamp flattened this list: there is no longer an "other N
       muscles" fold to unfold, every muscle is on screen. And on this lifter nothing
       sits under its floor, so there is no .pv-r.is-under to open. The row worth
       opening is the one over its ceiling: chest, the priority muscle, at 17 sets
       against a target of 7, which is what the landmark bar is for. */
    {at: 2.6, label: 'a muscle is opened against its landmarks', run: function(){
       var r = document.querySelector('.pv-r[data-vol="chest"]'); if(r) r.click();
     }},
    {at: 5.4, label: 'and an answer is chosen', run: function(){
       var o = document.querySelector('[data-volpick="spread"]'); if(o) o.click();
     }}
  ], {tab: 'program', scroll: 620});` },

/* --------------------------------------------------------------- 05 grade */
{ id: '05-grade', title: 'Session grade', tab: 'history', duration: 10,
  plain: ['Scores the session out of a hundred.', 'You see which part let the session down.'],
  shows: 'The 100-point grade and its eight sections, one of them not applicable, one opened to show its reasoning.',
  scenario: `
  return Object.assign([
    {at: 0.0, label: 'the history list', run: function(){}},
    {at: 1.2, label: 'a session is opened', run: function(){
       var c = document.querySelector('.sess'); if(c) c.click();
     }},
    {at: 3.0, label: 'its grade is asked for', run: function(){
       var b = document.querySelector('[data-scoresess]'); if(b) b.click();
     }},
    {at: 6.4, label: 'the breakdown is opened to show why', run: function(){
       /* There is one fold in the grade card, "Where the points went", and it holds all
          eight sections. This reached for the SECOND details in the modal, which does
          not exist, so the step quietly did nothing. Opened through its own summary so
          the app's disclosure runs rather than being forced with .open. */
       var sum = document.querySelector('#modal details.sc-more > summary');
       if(sum) sum.click();
     }}
  ], {tab: 'history', scroll: 0});` },

/* -------------------------------------------------------------- 06 injury */
{ id: '06-injury', title: 'Injury load', tab: 'body', duration: 8,
  plain: ['Warns when you ramp up too fast.', 'Big jumps in workload are what hurt people.'],
  shows: 'Acute versus chronic workload — the safe band, and a week that spikes above it.',
  scenario: `
  return Object.assign([
    {at: 0.0, label: 'the body screen', run: function(){}},
    {at: 1.6, label: 'the load fact is opened', run: function(){
       var b = [].slice.call(document.querySelectorAll('.nb-fact'))
         .filter(function(x){ return /load/.test(x.textContent || ''); })[0];
       if(b) b.click();
     }},
    {at: 5.0, label: 'the trend beside it', run: function(){
       var b = [].slice.call(document.querySelectorAll('.nb-fact'))
         .filter(function(x){ return /trend/.test(x.textContent || ''); })[0];
       if(b) b.click();
     }}
  ], {tab: 'body', scroll: 1500});` },

/* ---------------------------------------------------------------- 07 e1RM */
{ id: '07-e1rm', title: 'Estimated max', tab: 'history', duration: 8,
  plain: ['Turns a normal set into a max.', 'You track strength without ever testing it.'],
  shows: 'A submaximal set and the one-rep max the app derives from it.',
  scenario: `
  return Object.assign([
    {at: 0.0, label: 'the record book teaser', run: function(){}},
    {at: 1.6, label: 'the record book opens', run: function(){
       /* It is reached from the teaser at the top of History and it replaces the page —
          it is not a modal, so there was never a #modal to look inside. */
       var b = document.querySelector('.rb-teaser'); if(b) b.click();
     }},
    {at: 5.0, label: 'a lift is opened', run: function(){
       var r = document.querySelector('.rb-row[data-rbex]'); if(r) r.click();
     }}
  ], {tab: 'history', scroll: 0});` },

/* ------------------------------------------------------------ 08 research */
{ id: '08-research', title: 'Research', tab: 'research', duration: 9,
  plain: ['Real studies, explained in plain words.', 'Advice you can check, not gym folklore.'],
  shows: 'A paper card with its plain-English summary, its limitations and a link to the source.',
  scenario: `
  return Object.assign([
    {at: 0.0, label: 'the feed', run: function(){}},
    {at: 2.2, label: 'a topic is chosen', run: function(){
       var c = document.querySelectorAll('.rs-chip'); if(c[1]) c[1].click();
     }},
    {at: 5.0, label: 'a paper is opened', run: function(){
       var card = document.querySelector('#app [data-rspaper], #app .rs-card, #app article');
       if(card) card.click();
     }}
  ], {tab: 'research', scroll: 0});` },

/* ------------------------------------------------------------ 09 glossary */
{ id: '09-glossary', title: 'Glossary', tab: 'body', duration: 8,
  plain: ['Tap any word you don’t know.', 'Nothing on screen stays unexplained.'],
  shows: 'A science term being tapped and its explainer opening.',
  scenario: `
  return Object.assign([
    {at: 0.0, label: 'a screen carrying science terms', run: function(){}},
    {at: 2.0, label: 'a term is tapped', run: function(){
       var t = document.querySelector('.term[data-term]'); if(t) t.click();
     }},
    {at: 5.4, label: 'and a second one', run: function(){
       var all = document.querySelectorAll('.term[data-term]');
       if(all[1]) all[1].click();
     }}
  ], {tab: 'body', scroll: 300});` },

/* ------------------------------------------------------------- 10 history */
{ id: '10-history', title: 'History', tab: 'history', duration: 9,
  plain: ['Every session you have ever done.', 'Proof the work is adding up.'],
  shows: 'The eighteen-week heatmap and the record book.',
  scenario: `
  return Object.assign([
    {at: 0.0, label: 'the count and the grid', run: function(){}},
    {at: 3.0, label: 'the record book opens', run: function(){
       var b = document.querySelector('.rb-teaser'); if(b) b.click();
     }},
    {at: 6.2, label: 'and closes again', run: function(){
       /* The 2026.12.02 revamp replaced the record book's back button with a
          Sessions / Records toggle, so it is left by switching back to Sessions
          rather than by a back button that no longer exists. */
       var back = [].slice.call(document.querySelectorAll('button'))
         .filter(function(b){ return (b.textContent||'').trim() === 'Sessions'; })[0];
       if(back) back.click();
     }}
  ], {tab: 'history', scroll: 0});` },

/* ------------------------------------------------------------- 11 plan */
/* The tab is called Plan since the 2026.12.02 redesign; its key is still 'program',
   which is why the folder and the tab value still say so. */
/* EIGHT ANSWERS, NOT SEVEN: BUILD_QUESTIONS is goal, eat, age, days, minutes, gear,
   focus, you. buildPlan() is pure, so the preview is the real generated plan. */
{ id: '11-program', title: 'Plan', tab: 'program', duration: 9,
  plain: ['A plan built around your answers.', 'It fits your days, kit and goal.'],
  shows: 'A plan generated from the eight answers the builder asks for.',
  scenario: `
  return Object.assign([
    {at: 0.0, label: 'the current plan', run: function(){}},
    {at: 2.0, label: 'the builder opens', run: function(){
       var b = document.getElementById('buildPlanBtn'); if(b) b.click();
     }},
    {at: 4.0, label: 'the goal is chosen', run: function(){
       /* The builder is #buildFull, not a modal, and its options are
          [data-buildset=<question>][data-buildval=<answer>]. The earlier guess at
          '#modal .bq-opt' matched nothing on either count. */
       var o = document.querySelector('[data-buildset="goal"][data-buildval="strength"]');
       if(o) o.click();
     }},
    {at: 6.2, label: 'and the next question opens', run: function(){
       var n = document.querySelector('[data-buildnext]'); if(n) n.click();
     }}
  ], {tab: 'program', scroll: 0});` },

/* --------------------------------------------------------------- 12 intro */
{ id: '12-intro', title: 'Opening', tab: 'today', duration: 9,
  plain: ['The app opening up.', 'Sets the tone before a single number.'],
  shows: 'The splash and the glass hero art, played from the first frame.',
  scenario: `
  return Object.assign([
    {at: 0.0, label: 'the mark draws itself and takes the sphere', run: function(){}},
    {at: 4.0, label: 'and the app is behind it', run: function(){
       var sp = document.getElementById('splash'); if(sp) sp.remove();
       TAB = 'today'; render();
     }}
  ], {tab: 'today', scroll: 0,
    /* THE LOADER IS REAL PROGRESS, SO IT HAS TO BE TOLD THE TIME. The hairline under
       the name fills to --p as glassWarm decodes the art. On a page whose art is
       already warm it is full at once, on a cold one it creeps, and the same t drew
       two different bars. Here it is a function of t alone: filled by 3s, which is the
       splash's own minimum. */
    tick: function(t){
      /* The width is set on the bar itself, not through --p. glassWarm owns --p and
         keeps writing it as the art decodes, asynchronously and after this runs, so on
         a cold page it overwrote the value and the bar differed by 360x3 pixels. An
         inline width beats the stylesheet's calc(var(--p) * 100%) whatever --p becomes. */
      var i = document.querySelector('#splash .splash-load > i');
      if(i) i.style.width = (Math.max(0, Math.min(1, t / 3)) * 100) + '%';
    }});` },
];

/* Where each screen departs from the brief, surfaced in notes.md and reported back. */
export const DEVIATIONS = {
  '04-volume': 'The brief put weekly volume on Body. In the app it is the Plan tab\u2019s own list, each muscle against its floor, target and ceiling. The brief also expected a muscle under its floor; on this lifter none is, so the row opened is the one over its ceiling instead.',
  '06-injury': 'There is no dedicated ACWR screen. Acute-versus-chronic load is a fact row on Body, opened from "load".',
  '07-e1rm':   'There is no standalone estimated-max screen. est1RM() feeds the record book, which is where it is shown.',
  '09-glossary': 'The glossary is not a screen. term() wraps a word anywhere in the app and opens its explainer in place, so it is filmed on Body, where three terms sit in the text.',
  '11-program': 'The builder asks EIGHT questions, not seven: goal, eat, age, days, minutes, gear, focus, you.',
  '01-today':  'The cycle strip is a display on this lifter, not a control: its pills are gated by slotIsPast/slotIsLocked and free day choice is off, so pressing one does nothing. The press that does something is Start workout, which is what the screen ends on.',
};