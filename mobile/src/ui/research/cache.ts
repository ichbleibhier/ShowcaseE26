/* THE OFFLINE COPY OF THE FEED, and the brake that outlives it. Its own keys in the phone's
   key-value store (the web uses "e26.research.v1" and "e26.research.try.v1" in localStorage).
   The feed is public and reproducible, so it is not in the synced state. */
import { SQLiteStorage } from "expo-sqlite/kv-store";
import type { Paper } from "./model";

const db = new SQLiteStorage("element26");
export const CACHE_KEY = "e26.research.v1", TRY_KEY = "e26.research.try.v1";
export interface Cache { papers: Paper[]; at: number }
export interface Try { at: number; fails: number; status: number; until: number }
const EMPTY_TRY: Try = { at: 0, fails: 0, status: 0, until: 0 };

export async function readCache(): Promise<Cache | null> {
  try {
    const raw = await db.getItemAsync(CACHE_KEY);
    if (!raw) return null;
    const o = JSON.parse(raw);
    return o && Array.isArray(o.papers) ? { papers: o.papers, at: Number(o.at) || 0 } : null;
  } catch { return null; }
}
/* A failed write is retried with fewer papers, never abandoned: saved and read ones are kept
   first. Returns what was kept, or null if nothing could be written. */
export async function writeCache(papers: Paper[], at: number, touched: (p: Paper) => boolean = () => false): Promise<{ kept: number; of: number } | null> {
  const put = (list: Paper[]) => db.setItemAsync(CACHE_KEY, JSON.stringify({ papers: list, at }));
  try { await put(papers); return { kept: papers.length, of: papers.length }; } catch { /* trim below */ }
  const mine = papers.filter((p) => p && touched(p)), others = papers.filter((p) => p && !touched(p));
  for (let n = Math.floor(others.length / 2); n >= 0; n = Math.floor(n / 2)) {
    const list = mine.concat(others.slice(0, n));
    try { await put(list); return { kept: list.length, of: papers.length }; } catch { if (n === 0) break; }
  }
  return null;
}
export async function readTry(): Promise<Try> {
  try {
    const o = JSON.parse((await db.getItemAsync(TRY_KEY)) || "null");
    if (o && typeof o === "object") return { at: Number(o.at) || 0, fails: Number(o.fails) || 0, status: Number(o.status) || 0, until: Number(o.until) || 0 };
  } catch { /* fall through */ }
  return { ...EMPTY_TRY };
}
export async function writeTry(t: Try): Promise<void> { try { await db.setItemAsync(TRY_KEY, JSON.stringify(t)); } catch { /* losing the brake once is not worth a crash */ } }
