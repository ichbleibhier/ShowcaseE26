/* BROWSER PREVIEW ONLY. Metro picks this file instead of storage.ts when the native code is
   rendered in a browser (react-native-web) for design previews. The phone app never loads
   it: on iOS and Android the training data is in SQLite (storage.ts). */
import type { State } from "@element26/core";
import type { SyncMeta } from "./storage";
export type { SyncMeta } from "./storage";

const P = "e26.preview.";
const get = <T,>(k: string): T | null => { try { const r = localStorage.getItem(P + k); return r ? JSON.parse(r) as T : null; } catch { return null; } };
const set = (k: string, v: unknown) => { localStorage.setItem(P + k, JSON.stringify(v)); };
export const EMPTY_META: SyncMeta = { dirtyAt: 0, lastOkAt: 0, lastError: "", attempts: 0 };
export const loadState = async () => get<State>("state");
export const saveState = async (s: State) => set("state", s);
export const loadActive = async <T,>() => get<T>("active");
export const saveActive = async (a: unknown) => { a == null ? localStorage.removeItem(P + "active") : set("active", a); };
export const loadMeta = async (): Promise<SyncMeta> => ({ ...EMPTY_META, ...(get<SyncMeta>("meta") || {}) });
export const saveMeta = async (m: SyncMeta) => set("meta", m);
export async function wipeLocal() { Object.keys(localStorage).filter((k) => k.startsWith(P)).forEach((k) => localStorage.removeItem(k)); }
