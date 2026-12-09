/* THE RESEARCH SERVICE CLIENT (web: researchFetchFeed). Asks for what changed since the
   last answer, merges and never replaces, and writes its backoff down so a restart does not
   start a flood. Failures are states with their own wording, never a bare error. */
import NetInfo from "@react-native-community/netinfo";
import { readCache, readTry, writeCache, writeTry, type Cache } from "./cache";
import { RESEARCH_FRESH_MS, RESEARCH_RETRY_MS, RESEARCH_STALE_MS, type Paper } from "./model";

export const RESEARCH_API = "https://element26-research.ferbyablon.workers.dev";
export type ErrorKind = "offline" | "busy" | "server" | "refused" | "net";
export interface FetchResult { status: "ok" | "held" | "unconfigured" | "error"; kind?: ErrorKind; message?: string; kept?: { kept: number; of: number } | null }
export interface FetchOpts { force?: boolean; full?: boolean; since?: string; base?: string; now?: number; touched?: (p: Paper) => boolean }

export const configured = (base: string = RESEARCH_API) => !!base;
export async function heldUntil(now = Date.now()): Promise<number> { const t = await readTry(); return t.until > now ? t.until : 0; }
/* The cache is stale (or empty) when the tab should ask again by itself. */
export const isStale = (c: Cache | null, now = Date.now()) => !c || !c.papers.length || now - (c.at || 0) > RESEARCH_FRESH_MS;

async function online(): Promise<boolean> {
  try { const s = await NetInfo.fetch(); return s.isConnected !== false; } catch { return true; }
}

export async function fetchFeed(opts: FetchOpts = {}): Promise<FetchResult> {
  const base = opts.base ?? RESEARCH_API;
  if (!configured(base)) return { status: "unconfigured" };
  const now = opts.now ?? Date.now();
  /* A tap on Try again is a person deciding, so it goes through; an automatic fetch inside the window does not. */
  if (!opts.force && (await heldUntil(now))) return { status: "held" };
  const was = await readTry();
  try {
    const qs = new URLSearchParams();
    const held = await readCache();
    const fresh = !!held && held.papers.length > 0 && now - (held.at || 0) < RESEARCH_STALE_MS;
    if (opts.since) qs.set("since", opts.since);
    else if (fresh && !opts.full) qs.set("since", String(Math.max(0, (held!.at || 0) - RESEARCH_FRESH_MS)));
    const res = await fetch(base + "/research/feed?" + qs.toString(), { headers: { accept: "application/json" } });
    if (!res.ok) {
      const err: any = new Error("the research service answered " + res.status);
      err.status = res.status;
      const ra = Number(res.headers.get("retry-after") || 0);
      if (ra > 0) err.retryAfterMs = Math.min(ra, 24 * 60 * 60) * 1000;
      throw err;
    }
    const data = await res.json();
    if (!data || !Array.isArray(data.papers)) throw new Error("the research service sent something unreadable");
    /* Merge, never replace: a saved paper must not vanish because it fell off this week's feed. */
    const by: Record<string, Paper> = {};
    ((await readCache())?.papers || []).forEach((x) => { if (x && x.id) by[x.id] = x; });
    data.papers.forEach((x: Paper) => { if (x && x.id) by[x.id] = x; });
    const kept = await writeCache(Object.keys(by).map((k) => by[k]), Date.now(), opts.touched);
    await writeTry({ at: Date.now(), fails: 0, status: 200, until: 0 });
    return { status: "ok", kept };
  } catch (e: any) {
    const st = Number(e?.status) || 0;
    const kind: ErrorKind = !(await online()) ? "offline" : st === 429 ? "busy" : st >= 500 ? "server" : st ? "refused" : "net";
    /* Offline is the exception to the brake: a person who has just walked back into signal should not be told to wait. */
    if (kind !== "offline") {
      const fails = Math.max(1, (was.fails || 0) + 1);
      const step = RESEARCH_RETRY_MS[Math.min(fails - 1, RESEARCH_RETRY_MS.length - 1)];
      const wait = Math.max(step, Number(e?.retryAfterMs) || 0);
      await writeTry({ at: now, fails, status: st, until: Date.now() + wait });
    }
    return { status: "error", kind, message: kind === "offline" ? "offline" : kind === "net" && /network request failed|failed to fetch|load failed|network error/i.test(String(e?.message || "")) ? "the research service could not be reached" : String(e?.message || "the research service could not be reached") };
  }
}
