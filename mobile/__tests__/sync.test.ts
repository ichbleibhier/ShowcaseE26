/* THE SYNC QUEUE: merge rules, the offline path, retries, the in-flight edit, and what
   goes over the wire (the Worker's header format, the web's Origin, no GitHub token). */
import { reconcile, SyncQueue, BACKOFF_MS, DEBOUNCE_MS } from "../src/lib/sync";
import * as api from "../src/lib/api";
import type { SyncMeta } from "../src/lib/storage";
const NetInfo = require("@react-native-community/netinfo");

const S = (id: string, t: number, extra: object = {}) => ({ id, startedAt: t, finishedAt: t + 1, entries: [], ...extra });
const cred = { id: "E26-AB2C-XY9Z", key: "a".repeat(32) };

describe("reconcile", () => {
  test("an empty phone takes the account's copy", () => {
    const r = reconcile(null, { savedAt: 5, data: { sessions: [S("a", 1)], program: { x: [] } } }, false);
    expect(r.changed).toBe(true); expect(r.state.sessions!.map((s) => s.id)).toEqual(["a"]); expect(r.push).toBe(false);
  });
  test("a newer account copy is adopted, but a workout logged offline on the phone is kept and pushed", () => {
    const local = { savedAt: 10, sessions: [S("a", 1), S("offline", 3)] };
    const r = reconcile(local, { savedAt: 20, data: { savedAt: 20, sessions: [S("a", 1), S("web", 2)], prefs: { units: "kg" } } }, true);
    expect(r.state.sessions!.map((s) => s.id)).toEqual(["a", "web", "offline"]);
    expect((r.state.prefs as any).units).toBe("kg");
    expect(r.push).toBe(true);
  });
  test("a deletion on either side wins", () => {
    const local = { savedAt: 10, sessions: [S("a", 1), S("b", 2)], deleted: ["b"] };
    const r = reconcile(local, { savedAt: 20, data: { sessions: [S("a", 1), S("b", 2), S("c", 3)], deleted: ["c"] } }, false);
    expect(r.state.sessions!.map((s) => s.id)).toEqual(["a"]);
    expect(new Set(r.state.deleted as string[])).toEqual(new Set(["b", "c"]));
  });
  test("an older account copy leaves the phone alone and pushes only when there is something to push", () => {
    const local = { savedAt: 30, sessions: [S("a", 1)] };
    expect(reconcile(local, { savedAt: 20, data: { sessions: [] } }, true)).toEqual({ state: local, changed: false, push: true });
    expect(reconcile(local, { savedAt: 20, data: { sessions: [] } }, false).push).toBe(false);
  });
  test("this phone's GitHub token survives a pull (it is stripped on the way up)", () => {
    const local = { savedAt: 1, sessions: [S("a", 1)], sync: { token: "ghp_local", gistId: "g" } };
    const r = reconcile(local, { savedAt: 2, data: { sessions: [S("a", 1)], sync: { token: "", gistId: "g" } } }, false);
    expect((r.state.sync as any).token).toBe("ghp_local");
  });
});

describe("the wire format", () => {
  const realFetch = global.fetch;
  afterEach(() => { global.fetch = realFetch; });
  test("pushData sends the Worker's auth header and the web Origin, and never the GitHub token", async () => {
    const calls: any[] = [];
    global.fetch = jest.fn(async (url: any, init: any) => { calls.push({ url, init }); return { ok: true, status: 200, json: async () => ({ ok: true }) } as any; }) as any;
    await api.pushData(cred, 123, { sessions: [], sync: { token: "ghp_secret", gistId: "g" } });
    const { url, init } = calls[0];
    expect(url).toBe("https://element26-accounts.ferbyablon.workers.dev/data");
    expect(init.method).toBe("PUT");
    expect(init.headers.Authorization).toBe("Bearer E26-AB2C-XY9Z." + "a".repeat(32));
    expect(init.headers.Origin).toBe("https://ichbleibhier.github.io");
    expect(init.body).not.toContain("ghp_secret");
    expect(JSON.parse(init.body)).toEqual({ savedAt: 123, data: { sessions: [], sync: { token: "", gistId: "g" } } });
  });
  test("deleteAccount calls DELETE /account with the credential", async () => {
    global.fetch = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({ ok: true, shares: 2 }) })) as any;
    expect(await api.deleteAccount(cred)).toEqual({ shares: 2 });
    const [url, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toMatch(/\/account$/); expect(init.method).toBe("DELETE"); expect(init.headers.Authorization).toMatch(/^Bearer E26-/);
  });
});

describe("SyncQueue", () => {
  beforeEach(() => { jest.useFakeTimers(); NetInfo.__set({ isConnected: true }); });
  afterEach(() => jest.useRealTimers());
  function rig(over: Partial<ConstructorParameters<typeof SyncQueue>[0]> = {}) {
    let state: any = { savedAt: 1, sessions: [S("a", 1)] };
    let meta: SyncMeta = { dirtyAt: 0, lastOkAt: 0, lastError: "", attempts: 0 };
    let t = 1000;
    const pull = jest.fn(async () => ({ savedAt: 0, data: null as any }));
    const push = jest.fn(async () => {});
    const q = new SyncQueue({ getCredential: async () => cred, getState: () => state, setState: async (s) => { state = s; },
      getMeta: () => meta, setMeta: async (m) => { meta = m; }, now: () => (t += 10), pull, push, ...over });
    return { q, pull, push, get meta() { return meta; }, get state() { return state; } };
  }
  test("a change is debounced, then pulled and pushed once; the queue is clean afterwards", async () => {
    const r = rig();
    await r.q.markDirty(); await r.q.markDirty();
    expect(r.push).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(r.pull).toHaveBeenCalledTimes(1); expect(r.push).toHaveBeenCalledTimes(1);
    expect(r.meta.lastOkAt).toBeGreaterThanOrEqual(r.meta.dirtyAt); expect(r.meta.attempts).toBe(0);
  });
  test("offline: nothing is sent, the change stays queued, and coming back online sends it", async () => {
    const r = rig();
    NetInfo.__set({ isConnected: false });
    r.q.start();
    await r.q.markDirty();
    await jest.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(r.pull).not.toHaveBeenCalled();
    expect(r.meta.dirtyAt).toBeGreaterThan(r.meta.lastOkAt);
    expect(r.meta.lastError).toMatch(/offline/);
    NetInfo.__set({ isConnected: true });
    await jest.advanceTimersByTimeAsync(0);
    expect(r.push).toHaveBeenCalledTimes(1);
    expect(r.meta.lastOkAt).toBeGreaterThanOrEqual(r.meta.dirtyAt);
    r.q.stop();
  });
  test("a server error retries with backoff, then succeeds", async () => {
    let n = 0;
    const r = rig({ pull: jest.fn(async () => { if (n++ < 2) throw new api.ApiError(503, "busy"); return { savedAt: 0, data: null }; }) as any });
    await r.q.markDirty();
    await jest.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(r.meta.attempts).toBe(1);
    await jest.advanceTimersByTimeAsync(BACKOFF_MS[0]);
    expect(r.meta.attempts).toBe(2);
    await jest.advanceTimersByTimeAsync(BACKOFF_MS[1]);
    expect(r.push).toHaveBeenCalledTimes(1); expect(r.meta.attempts).toBe(0); expect(r.meta.lastError).toBe("");
  });
  test("a rejected credential is reported and not retried", async () => {
    const pull = jest.fn(async () => { throw new api.ApiError(401, "rejected"); });
    const r = rig({ pull: pull as any });
    const res = await r.q.flush();
    expect(res).toEqual({ ok: false, why: "rejected" });
    await jest.advanceTimersByTimeAsync(BACKOFF_MS[3] * 2);
    expect(pull).toHaveBeenCalledTimes(1);
    expect(r.meta.lastError).toBe("rejected");
  });
  test("an edit made while a sync is in flight stays dirty and gets its own sync", async () => {
    let release!: () => void;
    const r = rig();
    r.push.mockImplementationOnce(() => new Promise<void>((res) => { release = res; }));
    await r.q.markDirty();
    await jest.advanceTimersByTimeAsync(DEBOUNCE_MS);
    await r.q.markDirty();                      // the user logs another set mid-sync
    release();
    await jest.advanceTimersByTimeAsync(0);
    expect(r.meta.dirtyAt).toBeGreaterThan(r.meta.lastOkAt);
    await jest.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(r.push).toHaveBeenCalledTimes(2);
    expect(r.meta.lastOkAt).toBeGreaterThanOrEqual(r.meta.dirtyAt);
  });
});
