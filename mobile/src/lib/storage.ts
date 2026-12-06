/* LOCAL STORAGE. The whole training state is one JSON document, as on the web (where it
   is localStorage "e26.state"), kept in an on-device SQLite key-value store. The workout
   in progress is kept under its own key, so a half-finished native workout is never
   written into the shared state the web app reads. */
import { SQLiteStorage } from "expo-sqlite/kv-store";
import type { State } from "@element26/core";

const db = new SQLiteStorage("element26");
const STATE = "e26.state", ACTIVE = "e26.native.active", META = "e26.native.meta";

export interface SyncMeta { dirtyAt: number; lastOkAt: number; lastError: string; attempts: number; name?: string; localOnly?: boolean }
export const EMPTY_META: SyncMeta = { dirtyAt: 0, lastOkAt: 0, lastError: "", attempts: 0 };

async function getJSON<T>(k: string): Promise<T | null> {
  const raw = await db.getItemAsync(k);
  if (!raw) return null;
  try { return JSON.parse(raw) as T; } catch { return null; }
}
export const loadState = () => getJSON<State>(STATE);
export const saveState = (s: State) => db.setItemAsync(STATE, JSON.stringify(s));
export const loadActive = <T>() => getJSON<T>(ACTIVE);
export const saveActive = (a: unknown) => a == null ? db.removeItemAsync(ACTIVE).then(() => undefined) : db.setItemAsync(ACTIVE, JSON.stringify(a));
export const loadMeta = async (): Promise<SyncMeta> => ({ ...EMPTY_META, ...(await getJSON<SyncMeta>(META)) });
export const saveMeta = (m: SyncMeta) => db.setItemAsync(META, JSON.stringify(m));
/* Sign-out and account deletion: everything this app stored, gone. */
export async function wipeLocal(): Promise<void> { await db.clearAsync(); }
