/* THE SYNC QUEUE. Offline first: every change is saved on the phone at once and marked
   dirty; the queue pushes it to the account when there is a network, retries with
   backoff when there is not, and starts again the moment the phone comes back online.

   One blob per account, as on the web (accountPull/accountPush). The one deliberate
   difference is the pull: the web adopts a newer account copy wholesale. Here a newer
   copy is adopted too, but sessions logged on this phone that the account does not have
   yet are merged in with the web's own mergeSessions() (the rule the GitHub sync already
   uses), so a workout logged offline is never dropped by a pull. Deletions still win. */
import NetInfo from "@react-native-community/netinfo";
import { mergeSchedLog, mergeSessions, shouldAdoptRemote, type AccountCredential, type State } from "@element26/core";
import * as api from "./api";
import type { SyncMeta } from "./storage";

export const BACKOFF_MS = [5_000, 30_000, 120_000, 600_000];
export const DEBOUNCE_MS = 2_500;

export interface Reconciled { state: State; changed: boolean; push: boolean }
/* Pure: what the phone should hold after reading the account's copy. */
export function reconcile(local: State | null, remote: { savedAt: number; data: State | null }, localDirty: boolean): Reconciled {
  if (!remote.data) return { state: local || {}, changed: false, push: !!local };
  if (!shouldAdoptRemote(local as any, remote.savedAt)) return { state: local as State, changed: false, push: localDirty };
  const r = remote.data;
  const tomb = new Set<string>([...((local && (local.deleted as string[])) || []), ...((r.deleted as string[]) || [])]);
  const sessions = mergeSessions((local && local.sessions) || [], r.sessions || [], tomb);
  const extra = sessions.length !== (r.sessions || []).filter((s) => !tomb.has(s.id)).length;
  const state: State = { ...r, sessions, deleted: [...tomb] };
  /* lane AS: the schedule log is append-only rows; this phone's rows are kept (union by id) */
  const sched = mergeSchedLog((local as any)?.schedLog, (r as any).schedLog);
  const schedExtra = sched.length !== (((r as any).schedLog as unknown[]) || []).length;
  if (sched.length) (state as any).schedLog = sched;
  /* the GitHub token was stripped on the way up; keep this phone's (port of accountPull) */
  const tok = local && local.sync && (local.sync as any).token;
  if (tok) state.sync = { ...(state.sync as object || {}), token: tok };
  return { state, changed: true, push: extra || schedExtra };
}

export interface SyncDeps {
  getCredential(): Promise<AccountCredential | null>;
  getState(): State | null;
  setState(s: State): Promise<void>;
  getMeta(): SyncMeta;
  setMeta(m: SyncMeta): Promise<void>;
  now(): number;
  pull: typeof api.pullData;
  push: typeof api.pushData;
}
export type SyncResult = { ok: true; pulled: boolean; pushed: boolean } | { ok: false; why: string; offline?: boolean };

export class SyncQueue {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private running: Promise<SyncResult> | null = null;
  private unsub: (() => void) | null = null;
  constructor(private d: SyncDeps) {}

  start() {
    this.unsub = NetInfo.addEventListener((s) => {
      if (s.isConnected && this.d.getMeta().dirtyAt > this.d.getMeta().lastOkAt) this.schedule(0);
    });
  }
  stop() { this.unsub && this.unsub(); this.unsub = null; if (this.timer) clearTimeout(this.timer); this.timer = null; }

  /* Called after every local save. */
  async markDirty() {
    const m = this.d.getMeta();
    await this.d.setMeta({ ...m, dirtyAt: this.d.now() });
    this.schedule(DEBOUNCE_MS);
  }
  schedule(ms: number) {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => { this.timer = null; this.flush(); }, ms);
  }
  /* One full sync; concurrent callers share the same run. */
  flush(): Promise<SyncResult> {
    if (!this.running) this.running = this.run().finally(() => { this.running = null; });
    return this.running;
  }
  private async run(): Promise<SyncResult> {
    const cred = await this.d.getCredential();
    if (!cred) return { ok: false, why: "No account on this phone." };
    const net = await NetInfo.fetch();
    if (net.isConnected === false) return this.fail("You are offline. Changes are saved on this phone and will sync when you are back online.", true);
    const meta = this.d.getMeta();
    const startedDirty = meta.dirtyAt;
    try {
      const remote = await this.d.pull(cred);
      const r = reconcile(this.d.getState(), remote, meta.dirtyAt > meta.lastOkAt);
      if (r.changed) await this.d.setState(r.state);
      let pushed = false;
      if (r.push) { await this.d.push(cred, this.d.now(), r.state); pushed = true; }
      const m = this.d.getMeta();
      /* A change made while this run was in flight stays dirty, and gets its own run. */
      await this.d.setMeta({ ...m, lastOkAt: m.dirtyAt === startedDirty ? Math.max(this.d.now(), m.dirtyAt) : m.lastOkAt,
        lastError: "", attempts: 0 });
      if (m.dirtyAt !== startedDirty) this.schedule(DEBOUNCE_MS);
      return { ok: true, pulled: r.changed, pushed };
    } catch (e: any) {
      if (e && e.status === 401) {
        const m = this.d.getMeta();
        await this.d.setMeta({ ...m, lastError: e.message, attempts: m.attempts + 1 });
        return { ok: false, why: e.message };            // a bad credential does not get better by retrying
      }
      return this.fail(e && e.name === "AbortError" ? "The account service did not answer in time." :
        (e && e.message) || "Could not reach the account service.", false);
    }
  }
  private async fail(why: string, offline: boolean): Promise<SyncResult> {
    const m = this.d.getMeta();
    const attempts = m.attempts + 1;
    await this.d.setMeta({ ...m, lastError: why, attempts });
    if (!offline) this.schedule(BACKOFF_MS[Math.min(attempts - 1, BACKOFF_MS.length - 1)]);
    return { ok: false, why, offline };
  }
}
