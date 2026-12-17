/* The app's state: the training document, the workout in progress, the account and the
   sync queue. Every change is written to the phone first; syncing never blocks the UI. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { normaliseCredential, repairPointer, todayStr, type AccountCredential, type State } from "@element26/core";
import * as api from "../lib/api";
import { rampFirstSession } from "../ui/rampback/model";
import * as store from "../lib/storage";
import { clearCredential, loadCredential, saveCredential } from "../lib/secure";
import { SyncQueue, type SyncResult } from "../lib/sync";
import { adjustRest as adjustRestOf, finishWorkout, logSet, logSide as logSideOf, markRestAlerted, releaseHeldReview, rpeTracked, setNote, settle,
  startWorkout, stopRest as stopRestOf, swapMovement, swapPairSides, tickPair as tickPairOf, unitsOf,
  type ActiveSet, type ActiveWorkout, type Ask, type Side, type SideSet } from "../lib/workout";

export type Mode = "loading" | "welcome" | "ready";
/* What the last Finish left to show: the yes/no questions the web's code asked while it
   settled the session (a load that looks wrong), whether it finished the cycle. */
export interface FinishNews { id: string; cycleFinished: boolean; asks: Ask[] }
/* An end-of-cycle review waiting to be shown: "cycle" right after the workout that closed
   it, "held" when it waited for the cycle's last rest day (the web's flushHeldCycleReview). */
export type ReviewDue = "cycle" | "held" | null;
/* LANE G. index.html needsOnboarding(): no profile and nothing logged. A plan built or
   adopted writes the profile (S.setup), so this turns itself off. */
export const needsOnboarding = (s: State | null | undefined): boolean => {
  const st: any = s || {};
  return !st.setup && !(Array.isArray(st.sessions) && st.sessions.length);
};
interface Ctx {
  mode: Mode; state: State; active: ActiveWorkout | null; cred: AccountCredential | null; meta: store.SyncMeta; localOnly: boolean;
  /* LANE G. The app is open and the first run is due (needsOnboarding): the guided first run
     owns the screen until a plan is in (the route is app/onboarding.tsx). */
  onboarding: boolean;
  /* How the first run opens: "units" after creating an account or choosing this phone only
     (the web asks pounds or kilos there, viewAccount "units"), "plan" after signing in or
     when the app reopens part way through. */
  firstRun: "units" | "plan";
  signIn(id: string, key: string): Promise<void>;
  /* Creates the account and signs this phone in, but leaves the welcome screen up so the
     new ID and key can be shown; enter() then opens the app. */
  createAccount(name: string): Promise<{ id: string; key: string }>;
  enter(): void;
  useOnThisPhone(): Promise<void>;
  begin(workoutId: string): Promise<void>;
  setSet(ei: number, si: number, patch: Partial<ActiveSet>): Promise<void>;
  tickWarm(ei: number, wi: number): Promise<void>;
  /* LANE A. One side of a left/right pair: its load, reps or effort. */
  logSide(ei: number, si: number, sd: Side, patch: Partial<SideSet>): Promise<void>;
  /* The pair's one tick (both sides), or taking it back; the web's words when it refuses. */
  tickPair(ei: number, si: number): Promise<string | null>;
  swapSides(ei: number, si: number): Promise<void>;
  /* The rest clock: stop it (the rest is written on the set), +/- 30 s, the alarm went off. */
  stopRest(): Promise<void>;
  adjustRest(delta: number, targetNow: number): Promise<void>;
  restAlerted(): Promise<void>;
  /* Switch row ei for another movement (the web's applySwap). */
  swapExercise(ei: number, name: string, cue: string | null, why: { code: string | null; text: string | null } | null): Promise<{ ok: boolean; said: string | null }>;
  /* A note in your own words on the exercise (si null) or a set; empty removes it. */
  noteOn(ei: number, si: number | null, text: string): Promise<void>;
  /* Lane FW: replace the open workout with fn(workout, state) (add a movement, move one, the
     room, where you train); fn returns a new workout or null for no change. */
  changeActive(fn: (a: ActiveWorkout, s: State) => ActiveWorkout | null): Promise<void>;
  /* the finished session's id (its grade is on it), or null if nothing was open */
  finish(): Promise<string | null>;
  news: FinishNews | null;
  /* Answer one of news.asks. Yes writes the load the web's code asked about into the plan
     as it is now; returns what the web would have said about it (or null). */
  answerAsk(i: number, ok: boolean): Promise<string | null>;
  reviewDue: ReviewDue;
  clearReviewDue(): void;
  /* The two questions at the end of the review, kept with the cycle (index.html reviewNote). */
  noteReview(patch: { plan?: string; note?: string }): Promise<void>;
  discard(): Promise<void>;
  /* Replace the whole training state with fn(current) and save it (synced like any change).
     For whole-state operations that live outside this file, e.g. switching units with its
     backup and undo. fn gets the live state: it must return a new object, not mutate it. */
  replaceState(fn: (s: State) => State): Promise<void>;
  syncNow(): Promise<SyncResult>;
  signOut(): Promise<void>;
  deleteAccount(): Promise<void>;
}
const AppCtx = createContext<Ctx | null>(null);
export const useApp = () => { const c = useContext(AppCtx); if (!c) throw new Error("useApp outside AppProvider"); return c; };

/* Stable on purpose: an inline default would be a new function every render, which rebuilt
   the sync queue, re-ran the load effect and re-rendered, for ever. */
const systemNow = () => Date.now();
export function AppProvider({ children, now = systemNow }: { children: ReactNode; now?: () => number }) {
  const [mode, setMode] = useState<Mode>("loading");
  const [state, setStateRaw] = useState<State>({});
  const [active, setActive] = useState<ActiveWorkout | null>(null);
  const [cred, setCred] = useState<AccountCredential | null>(null);
  const [meta, setMetaRaw] = useState<store.SyncMeta>(store.EMPTY_META);
  const sRef = useRef<State>({}), mRef = useRef<store.SyncMeta>(store.EMPTY_META), cRef = useRef<AccountCredential | null>(null);
  const aRef = useRef<ActiveWorkout | null>(null);
  const [news, setNews] = useState<FinishNews | null>(null);
  const newsRef = useRef<FinishNews | null>(null);
  const [reviewDue, setReviewDue] = useState<ReviewDue>(null);
  const [firstRun, setFirstRun] = useState<"units" | "plan">("plan");
  /* Writes of the workout in progress happen one after another, in the order they were
     made: a late write of an older copy must never land after Finish has cleared it. */
  const aChain = useRef<Promise<unknown>>(Promise.resolve());
  const putActive = useCallback((a: ActiveWorkout | null) => {
    aRef.current = a; setActive(a);
    aChain.current = aChain.current.then(() => store.saveActive(a)).catch(() => {});
    return aChain.current as Promise<void>;
  }, []);

  const setState = useCallback(async (s: State) => {
    /* the repair the web's migrate() makes on every state it adopts, including one pulled
       from the account: a missing or out-of-range rotation pointer goes back to 0 */
    if (s.sessions || s.program) repairPointer(s as any);
    sRef.current = s; setStateRaw(s); await store.saveState(s);
  }, []);
  const setMeta = useCallback(async (m: store.SyncMeta) => { mRef.current = m; setMetaRaw(m); await store.saveMeta(m); }, []);
  const queue = useMemo(() => new SyncQueue({
    getCredential: async () => cRef.current, getState: () => sRef.current, setState, getMeta: () => mRef.current, setMeta,
    now, pull: api.pullData, push: api.pushData,
  }), [setState, setMeta, now]);

  useEffect(() => {
    let live = true;
    (async () => {
      const [s, m, a, c] = await Promise.all([store.loadState(), store.loadMeta(), store.loadActive<ActiveWorkout>(), loadCredential()]);
      if (!live) return;
      const st = s || {};
      if (st.sessions || st.program) repairPointer(st as any);
      sRef.current = st; setStateRaw(st); mRef.current = m; setMetaRaw(m); aRef.current = a; setActive(a); cRef.current = c; setCred(c);
      setMode(c || m.localOnly ? "ready" : "welcome");
      if (c) { queue.start(); queue.flush(); }
      /* as the web does on every open: a review held for the cycle's last rest day is
         shown once that day has come */
      const released = releaseHeldReview(st);
      if (released && live) {
        await setState({ ...released, savedAt: now() });
        if (c) await queue.markDirty();
        setReviewDue("held");
      }
    })();
    return () => { live = false; queue.stop(); };
  }, [queue, setState, now]);

  /* Every edit to the training document: stamp it, store it, queue it. */
  const commit = useCallback(async (s: State) => {
    await setState({ ...s, savedAt: now() });
    if (cRef.current) await queue.markDirty();
  }, [setState, queue, now]);

  /* stay: keep the welcome screen up (a new account's ID and key are shown there first;
     enter() opens the app once they are written down). Signing in goes straight in. */
  const adoptCredential = useCallback(async (c: AccountCredential, name?: string, stay?: boolean) => {
    await saveCredential(c); cRef.current = c; setCred(c);
    await setMeta({ ...mRef.current, name: name || mRef.current.name, localOnly: false });
    queue.start();
    const r = await queue.flush();
    /* A new account starts empty; one being signed into brings its data down. Either way
       anything already on this phone is merged, never thrown away. */
    if (!r.ok && !("offline" in r && r.offline)) throw new Error(r.why);
    if (!stay) setMode("ready");
  }, [queue, setMeta]);

  const ctx: Ctx = {
    mode, state, active, cred, meta, localOnly: !cred,
    onboarding: mode === "ready" && needsOnboarding(state),
    firstRun,
    async signIn(id, key) {
      const c = normaliseCredential(id, key);
      if (!c) throw new Error("An ID looks like E26-XXXX-XXXX and a key is 32 or more letters and numbers.");
      const v = await api.verifyAccount(c);
      await adoptCredential(c, v.name);
    },
    async createAccount(name) {
      const j = await api.createAccount(name);
      const c = normaliseCredential(j.id, j.key)!;
      /* The welcome screen stays up to show the new ID and key: the "ready" switch would
         take its route away before it could (Stack.Protected in app/_layout.tsx). */
      await adoptCredential(c, j.name, true);
      if (sRef.current.sessions || sRef.current.program) await commit(sRef.current);     // push what this phone already had
      return { id: c.id, key: c.key };
    },
    enter() { if (cRef.current || mRef.current.localOnly) { setFirstRun("units"); setMode("ready"); } },
    async useOnThisPhone() { await setMeta({ ...mRef.current, localOnly: true }); setFirstRun("units"); setMode("ready"); },
    async begin(workoutId) {
      /* A RAMP-BACK'S WEEKS ARE COUNTED FROM THE FIRST SESSION RUN UNDER IT, not from the
         day it was accepted (engine rmpWeek). This is where the phone's sessions begin,
         so this is where that stamp goes; without it a plan would sit on week one for
         ever here. It writes only the first time. */
      const stamped = rampFirstSession(sRef.current, new Date());
      if (stamped) await commit(stamped);
      await putActive(startWorkout(sRef.current, workoutId, now(), { sides: true }));
    },
    /* the tick stamps `at` and, when it ends a round, starts the rest (lib/workout.ts logSet) */
    async setSet(ei, si, patch) {
      const a = aRef.current;
      if (!a) return;
      await putActive(logSet(a, ei, si, patch, now()));
    },
    async logSide(ei, si, sd, patch) {
      const a = aRef.current;
      if (a) await putActive(logSideOf(a, ei, si, sd, patch));
    },
    async tickPair(ei, si) {
      const a = aRef.current;
      if (!a) return null;
      const r = tickPairOf(a, ei, si, now(), rpeTracked(sRef.current));
      if (r.active !== a) await putActive(r.active);
      return r.said;
    },
    async swapSides(ei, si) {
      const a = aRef.current;
      if (a) await putActive(swapPairSides(a, ei, si));
    },
    async stopRest() {
      const a = aRef.current;
      if (a && a.restTimer) await putActive(stopRestOf(a, now()));
    },
    async adjustRest(delta, targetNow) {
      const a = aRef.current;
      if (a && a.restTimer) await putActive(adjustRestOf(a, delta, targetNow));
    },
    async restAlerted() {
      const a = aRef.current;
      if (a && a.restTimer && !a.restTimer.alerted) await putActive(markRestAlerted(a));
    },
    async swapExercise(ei, name, cue, why) {
      const a = aRef.current;
      if (!a) return { ok: false, said: null };
      const r = swapMovement(sRef.current, a, ei, name, cue, why, unitsOf(sRef.current));
      if (r.ok) await putActive(r.active);
      return { ok: r.ok, said: r.said };
    },
    async noteOn(ei, si, text) {
      const a = aRef.current;
      if (a) await putActive(setNote(a, ei, si, text));
    },
    async changeActive(fn) {
      const a = aRef.current;
      if (!a) return;
      const next = fn(a, sRef.current);
      if (next && next !== a) await putActive(next);
    },
    /* A rung once ticked stays ticked, as on the web: it carries no numbers to correct. */
    async tickWarm(ei, wi) {
      const a = aRef.current;
      if (!a) return;
      await putActive({ ...a, entries: a.entries.map((e, i) => {
        if (i !== ei) return e;
        const w = (e.warmDone || []).slice(); w[wi] = true;
        return { ...e, warmDone: w };
      }) });
    },
    async finish() {
      const a = aRef.current;
      if (!a) return null;
      aRef.current = null;                        // a second tap on Finish finds nothing to finish
      const sess = finishWorkout(a, now(), unitsOf(sRef.current));
      /* the web's own settling: records, stalls, next loads, grade, cycle */
      const done = settle(sRef.current, sess);
      await commit(done.state);
      await putActive(null);
      const n: FinishNews = { id: sess.id as string, cycleFinished: done.cycleFinished, asks: done.asks };
      newsRef.current = n; setNews(n);
      const st: any = done.state;
      if (done.cycleFinished && st.lastReview) setReviewDue("cycle");
      else if (done.reviewReleased && st.lastReview) setReviewDue("held");
      return sess.id as string;
    },
    news,
    async answerAsk(i, ok) {
      const n = newsRef.current;
      const q = n && n.asks[i];
      if (!n || !q) return null;
      const asks = n.asks.slice(); asks.splice(i, 1);
      const left = { ...n, asks };
      newsRef.current = left; setNews(left);
      const r = await q.answer(ok, sRef.current);
      if (!r) return null;
      await commit(r.state);
      return r.said;
    },
    reviewDue,
    clearReviewDue() { setReviewDue(null); },
    async noteReview(patch) {
      const s: any = JSON.parse(JSON.stringify(sRef.current));
      if (!Array.isArray(s.reviews)) s.reviews = [];
      const key = todayStr(new Date(s.cycleStart || now()));
      let rec = s.reviews.filter((x: any) => x && x.cycle === key)[0];
      if (!rec) { rec = { cycle: key, at: now() }; s.reviews.push(rec); }
      if (patch.plan !== undefined) rec.plan = patch.plan;
      if (patch.note !== undefined) rec.note = patch.note.trim();
      await commit(s);
    },
    async discard() { await putActive(null); },
    async replaceState(fn) { await commit(fn(sRef.current)); },
    syncNow: () => queue.flush(),
    async signOut() {
      queue.stop(); await clearCredential(); await store.wipeLocal();
      cRef.current = null; setCred(null); sRef.current = {}; setStateRaw({}); aRef.current = null; setActive(null);
      mRef.current = store.EMPTY_META; setMetaRaw(store.EMPTY_META); setMode("welcome");
      newsRef.current = null; setNews(null); setReviewDue(null); setFirstRun("plan");
    },
    async deleteAccount() {
      if (cRef.current) await api.deleteAccount(cRef.current);
      await ctx.signOut();
    },
  };
  return <AppCtx.Provider value={ctx}>{children}</AppCtx.Provider>;
}
