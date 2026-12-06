/* THE QUESTIONS THE NATIVE APP ASKS THE ENGINE, asked of every session, exercise and set
   in a state. Shared by tests/specs/engineparity.mjs (the real web app in Chromium against
   the engine in Node) and mobile/__tests__/engine.test.ts (the engine as the app's own
   toolchain builds it). Plain text, so the same words run in a page and in a module:
   new Function("E", PROBE)(engineOrWindow) returns a JSON string.

   MOMENTS are UTC and both sides run in UTC, so the answers do not depend on the machine. */
export const PROBE = `
  const out = {};
  const S0 = E.getState ? E.getState() : S;
  out.today = E.todaysWorkoutId();
  /* The stored state may carry no rotation pointer (the fixture does not), so also ask
     with the pointer on each slot, then put it back as it was. */
  const p0 = S0.pointer;
  out.todayByPointer = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((p)=> { S0.pointer = p; return E.todaysWorkoutId() ?? null; });
  if(p0 === undefined) delete S0.pointer; else S0.pointer = p0;
  out.cycleSlots = E.cycleSlots();
  out.cycleProgress = E.cycleProgress();
  const book = E.buildRecordBook();
  out.book = book;
  out.inReach = E.recordsInReach(book);
  out.gradeBand = E.gradeBand();
  out.grades = Array.from({length: 101}, (_, i)=> E.gradeFor(i / 100));
  out.deload = [E.deloadActive(), E.deloadDue()];
  const wids = [...new Set(S0.sessions.map(s=> s.workoutId))];
  out.lastGraded = wids.map(w=> { const g = E.lastGradedFor(w); return g ? g.id : null; });
  out.sessions = S0.sessions.map(s=> ({
    id: s.id,
    prs: E.sessionPRs(s),
    entries: (s.entries || []).map((e, ei)=> ({
      overload: E.overloadTarget(s.workoutId, e),
      overloadAny: E.overloadTarget(s.workoutId, e, true),
      tip: E.overloadTipHTML(s.workoutId, e),
      warm: E.entryWarmups(e),
      warmKind: E.warmupKindFor(s.entries, ei),
      warmPlan: E.warmupPlan(e, E.warmupKindFor(s.entries, ei), {list: s.entries, index: ei}),
      best: E.bestEverFor(e.name),
      stall: E.stallVerdict(e.name, s.workoutId),
      sets: (e.sets || []).map((st, si)=> st ? {
        rpe: E.rpeTargetFor(e, si), warmup: E.setIsWarmup(e, si), rest: E.restTargetFor(e, st),
        pr: E.detectPR(e.name, st, ei, si)} : null),
    })),
  }));
  return JSON.stringify(out);
`;

/* The morning after the fixture's last session, and four days later. */
export const MOMENTS = ["2026-11-17T09:30:00Z", "2026-11-21T18:45:00Z"].map((t)=> Date.parse(t));
