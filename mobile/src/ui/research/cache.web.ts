/* BROWSER PREVIEW ONLY: the same cache in localStorage (see cache.ts). */
import type { Paper } from "./model";
export const CACHE_KEY = "e26.research.v1", TRY_KEY = "e26.research.try.v1";
export interface Cache { papers: Paper[]; at: number }
export interface Try { at: number; fails: number; status: number; until: number }

export async function readCache(): Promise<Cache | null> {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const o = JSON.parse(raw);
    return o && Array.isArray(o.papers) ? { papers: o.papers, at: Number(o.at) || 0 } : null;
  } catch { return null; }
}
export async function writeCache(papers: Paper[], at: number, touched: (p: Paper) => boolean = () => false): Promise<{ kept: number; of: number } | null> {
  const put = (list: Paper[]) => localStorage.setItem(CACHE_KEY, JSON.stringify({ papers: list, at }));
  try { put(papers); return { kept: papers.length, of: papers.length }; } catch { /* trim below */ }
  const mine = papers.filter((p) => p && touched(p)), others = papers.filter((p) => p && !touched(p));
  for (let n = Math.floor(others.length / 2); n >= 0; n = Math.floor(n / 2)) {
    const list = mine.concat(others.slice(0, n));
    try { put(list); return { kept: list.length, of: papers.length }; } catch { if (n === 0) break; }
  }
  return null;
}
export async function readTry(): Promise<Try> {
  try {
    const o = JSON.parse(localStorage.getItem(TRY_KEY) || "null");
    if (o && typeof o === "object") return { at: Number(o.at) || 0, fails: Number(o.fails) || 0, status: Number(o.status) || 0, until: Number(o.until) || 0 };
  } catch { /* fall through */ }
  return { at: 0, fails: 0, status: 0, until: 0 };
}
export async function writeTry(t: Try): Promise<void> { try { localStorage.setItem(TRY_KEY, JSON.stringify(t)); } catch { /* ignore */ } }
