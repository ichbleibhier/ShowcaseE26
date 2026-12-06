/* The Research screens' data: the offline copy, the fetch, and the reader's own saved / read /
   seen / filters (the synced state's `research`, written with replaceState). */
import { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "../../state/AppState";
import { readCache, readTry, type Cache } from "./cache";
import { configured, fetchFeed, isStale, type ErrorKind } from "./client";
import { readResearchState, withResearch, type Filters, type Paper } from "./model";

export interface Failure { kind: ErrorKind; message: string }
export function useResearch(auto = true) {
  const { state, replaceState } = useApp();
  const rs = readResearchState(state);
  const [cache, setCache] = useState<Cache | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Failure | null>(null);
  const [held, setHeld] = useState(0);
  const [kept, setKept] = useState<{ kept: number; of: number } | null>(null);
  const rsRef = useRef(rs); rsRef.current = rs;
  const busy = useRef(false);

  const check = useCallback(async (force = false) => {
    if (busy.current) return;
    busy.current = true; setLoading(true); setError(null);
    try {
      const r = await fetchFeed({ force, touched: (p) => !!(rsRef.current.saved[p.id] || rsRef.current.read[p.id]) });
      if (r.status === "error") setError({ kind: r.kind!, message: r.message! });
      if (r.status === "ok") setKept(r.kept && r.kept.kept < r.kept.of ? r.kept : null);
      setCache(await readCache());
      setHeld((await readTry()).until);
    } finally { busy.current = false; setLoading(false); }
  }, []);

  /* Open: show the offline copy at once, then ask once per freshness window (an empty copy always asks). */
  useEffect(() => {
    let live = true;
    (async () => {
      const c = await readCache();
      if (!live) return;
      setCache(c); setHeld((await readTry()).until); setLoaded(true);
      if (auto && configured() && isStale(c)) check(false);
    })();
    return () => { live = false; };
  }, [auto, check]);

  const toggleSave = (id: string) => replaceState(s => withResearch(s, (r) => { if (r.saved[id]) delete r.saved[id]; else r.saved[id] = Date.now(); }));
  const markRead = (id: string) => replaceState((s) => withResearch(s, (r) => { if (!r.read[id]) r.read[id] = Date.now(); }));
  const markSeen = (id: string) => { if (!rsRef.current.seen[id]) replaceState((s) => withResearch(s, (r) => { if (!r.seen[id]) r.seen[id] = Date.now(); })); };
  const setFilters = (fn: (f: Filters) => void) => replaceState((s) => withResearch(s, (r) => fn(r.filters)));
  const byId = (id: string): Paper | null => cache?.papers.find((p) => p && p.id === id) || null;
  return { cache, loaded, loading, error, held, kept, rs, check, toggleSave, markRead, markSeen, setFilters, byId };
}
