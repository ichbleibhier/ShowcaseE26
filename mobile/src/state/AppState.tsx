/* The app's state: the training document, the workout in progress, the account and the
   sync queue. Every change is written to the phone first; syncing never blocks the UI. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { normaliseCredential, repairPointer, type AccountCredential, type State } from "@element26/core";
import * as api from "../lib/api";
import * as store from "../lib/storage";
import { clearCredential, loadCredential, saveCredential } from "../lib/secure";
import { SyncQueue, type SyncResult } from "../lib/sync";
import { finishWorkout, settle, startWorkout, unitsOf, type ActiveSet, type ActiveWorkout } from "../lib/workout";

export type Mode = "loading" | "welcome" | "ready";
interface Ctx {
  mode: Mode; state: State; active: ActiveWorkout | null; cred: AccountCredential | null; meta: store.SyncMeta; localOnly: boolean;
  signIn(id: string, key: string): Promise<void>;
  createAccount(name: string): Promise<{ id: string; key: string }>;
  useOnThisPhone(): Promise<void>;
  begin(workoutId: string): Promise<void>;
  setSet(ei: number, si: number, patch: Partial<ActiveSet>): Promise<void>;
  tickWarm(ei: number, wi: number): Promise<void>;
  /* the finished session's id (its grade is on it), or null if nothing was open */
  finish(): Promise<string | null>;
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
    })();
    return () => { live = false; queue.stop(); };
  }, [queue]);

  /* Every edit to the training document: stamp it, store it, queue it. */
  const commit = useCallback(async (s: State) => {
    await setState({ ...s, savedAt: now() });
    if (cRef.current) await queue.markDirty();
  }, [setState, queue, now]);

  const adoptCredential = useCallback(async (c: AccountCredential, name?: string) => {
    await saveCredential(c); cRef.current = c; setCred(c);
    await setMeta({ ...mRef.current, name: name || mRef.current.name, localOnly: false });
    queue.start();
    const r = await queue.flush();
    /* A new account starts empty; one being signed into brings its data down. Either way
       anything already on this phone is merged, never thrown away. */
    if (!r.ok && !("offline" in r && r.offline)) throw new Error(r.why);
    setMode("ready");
  }, [queue, setMeta]);

  const ctx: Ctx = {
    mode, state, active, cred, meta, localOnly: !cred,
    async signIn(id, key) {
      const c = normaliseCredential(id, key);
      if (!c) throw new Error("An ID looks like E26-XXXX-XXXX and a key is 32 or more letters and numbers.");
      const v = await api.verifyAccount(c);
      await adoptCredential(c, v.name);
    },
    async createAccount(name) {
      const j = await api.createAccount(name);
      const c = normaliseCredential(j.id, j.key)!;
      await adoptCredential(c, j.name);
      if (sRef.current.sessions || sRef.current.program) await commit(sRef.current);     // push what this phone already had
      return { id: c.id, key: c.key };
    },
    async useOnThisPhone() { await setMeta({ ...mRef.current, localOnly: true }); setMode("ready"); },
    async begin(workoutId) { await putActive(startWorkout(sRef.current, workoutId, now())); },
    async setSet(ei, si, patch) {
      const a = aRef.current;
      if (!a) return;
      await putActive({ ...a, entries: a.entries.map((e, i) => i !== ei ? e : {
        ...e, sets: e.sets.map((x, j) => j !== si ? x : { ...x, ...patch, ...(patch.done ? { at: now() } : {}) }) }) });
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
      return sess.id as string;
    },
    async discard() { await putActive(null); },
    async replaceState(fn) { await commit(fn(sRef.current)); },
    syncNow: () => queue.flush(),
    async signOut() {
      queue.stop(); await clearCredential(); await store.wipeLocal();
      cRef.current = null; setCred(null); sRef.current = {}; setStateRaw({}); aRef.current = null; setActive(null);
      mRef.current = store.EMPTY_META; setMetaRaw(store.EMPTY_META); setMode("welcome");
    },
    async deleteAccount() {
      if (cRef.current) await api.deleteAccount(cRef.current);
      await ctx.signOut();
    },
  };
  return <AppCtx.Provider value={ctx}>{children}</AppCtx.Provider>;
}
