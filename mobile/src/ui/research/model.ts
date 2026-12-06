/* RESEARCH, THE PURE PART. Ported from index.html (RESEARCH_TYPES, RESEARCH_TOPICS,
   researchFilterList, researchSearch, researchRank, researchWaitWords, researchState).
   Nothing in here touches the network, the disk or React, so the tests can drive it directly. */
export interface Paper {
  id: string; title: string; authors?: string[]; journal?: string; published?: string; publishedAt?: number; addedAt?: number;
  type?: string; topics?: string[]; quickTakeaway?: string; whatTheyStudied?: string; participants?: string;
  whatTheyFound?: string; forLifters?: string; limitations?: string[]; url?: string; doi?: string;
  population?: string; actionable?: boolean; applyTo?: string;
}
export interface Filters { topics: string[]; types: string[]; recency: string }
export interface ResearchState { saved: Record<string, number>; read: Record<string, number>; seen: Record<string, number>; filters: Filters }

export const RESEARCH_FRESH_MS = 24 * 60 * 60 * 1000;
export const RESEARCH_STALE_MS = 7 * 24 * 60 * 60 * 1000;
export const RESEARCH_PAGE = 12;
export const RESEARCH_RETRY_MS = [2 * 60 * 1000, 8 * 60 * 1000, 32 * 60 * 1000, 2 * 60 * 60 * 1000, 6 * 60 * 60 * 1000];

export const RESEARCH_TYPES = [
  { k: "meta", t: "META-ANALYSIS", rank: 6 }, { k: "systematic", t: "SYSTEMATIC REVIEW", rank: 5 },
  { k: "rct", t: "RANDOMIZED TRIAL", rank: 4 }, { k: "controlled", t: "CONTROLLED STUDY", rank: 3 },
  { k: "observational", t: "OBSERVATIONAL", rank: 2 }, { k: "review", t: "REVIEW", rank: 1 }, { k: "mechanistic", t: "MECHANISTIC", rank: 1 },
];
export const RESEARCH_TOPICS = [
  { k: "hypertrophy", t: "Hypertrophy" }, { k: "strength", t: "Strength" }, { k: "recovery", t: "Recovery" },
  { k: "nutrition", t: "Nutrition" }, { k: "supplements", t: "Supplements" }, { k: "programming", t: "Programming" },
  { k: "exercise", t: "Exercise selection" }, { k: "fatigue", t: "Fatigue" }, { k: "sleep", t: "Sleep" }, { k: "injury", t: "Injury" },
];
export const RESEARCH_RECENCY = [
  { k: "latest", t: "Latest", days: 0 }, { k: "m1", t: "Past month", days: 31 }, { k: "m3", t: "Past 3 months", days: 92 },
  { k: "y1", t: "Past year", days: 366 }, { k: "all", t: "All", days: 0 },
];
export const typeLabel = (k?: string) => RESEARCH_TYPES.find((x) => x.k === k)?.t || "STUDY";
export const typeRank = (k?: string) => RESEARCH_TYPES.find((x) => x.k === k)?.rank || 0;
export const topicLabel = (k: string) => RESEARCH_TOPICS.find((x) => x.k === k)?.t || k;

/* The user's own research state lives in the synced state under `research`, as on the web. */
export function readResearchState(s: object | null | undefined): ResearchState {
  const sr: any = s ? (s as any).research : null;
  const r: any = sr && typeof sr === "object" ? sr : {};
  const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, number>) : {});
  const f: any = r.filters && typeof r.filters === "object" ? r.filters : {};
  return { saved: obj(r.saved), read: obj(r.read), seen: obj(r.seen),
    filters: { topics: Array.isArray(f.topics) ? f.topics : [], types: Array.isArray(f.types) ? f.types : [], recency: f.recency || "latest" } };
}
/* A new state object with `research` rewritten by fn: never mutates the one it is given. */
export function withResearch<S extends object>(s: S, fn: (r: ResearchState) => void): S {
  const r = readResearchState(s);
  const next: ResearchState = JSON.parse(JSON.stringify(r));
  fn(next);
  const pr: any = (s as any).research;
  const prev: any = pr && typeof pr === "object" ? pr : {};
  return { ...s, research: { ...prev, ...next } };
}

export function filterList(papers: Paper[], f: Filters): Paper[] {
  const rec = RESEARCH_RECENCY.find((x) => x.k === (f.recency || "latest"));
  const cut = rec && rec.days ? Date.now() - rec.days * 86400000 : 0;
  return (papers || []).filter((p) => {
    if (!p || !p.id) return false;
    if (cut && !((p.publishedAt || 0) >= cut)) return false;
    if (f.topics.length && !(p.topics || []).some((t) => f.topics.indexOf(t) > -1)) return false;
    if (f.types.length && f.types.indexOf(p.type || "") < 0) return false;
    return true;
  });
}
/* the web's nrm(): lower case, accents folded */
const nrm = (s: string) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export function search(papers: Paper[], q: string): Paper[] {
  const needle = nrm(q).trim();
  if (!needle) return papers;
  const words = needle.split(/\s+/).filter(Boolean);
  return (papers || []).filter((p) => {
    const hay = nrm([p.title, p.journal, (p.topics || []).map(topicLabel).join(" "), p.quickTakeaway, p.forLifters].join(" "));
    return words.every((w) => hay.indexOf(w) > -1);
  });
}
/* The feed is a ranking, never a score (see researchRank). Personal relevance is not ported. */
export function rank(p: Paper, trained = false): number {
  const ageDays = Math.max(0, (Date.now() - (p.publishedAt || 0)) / 86400000);
  const fresh = Math.max(0, 1 - ageDays / 366);
  return (p.actionable ? 1 : 0) * 8 + typeRank(p.type) + fresh * 2 + (trained && p.population === "trained" ? 1 : 0) + (p.quickTakeaway ? 1 : 0);
}
export const sortFeed = (papers: Paper[]) => papers.map((p) => ({ p, r: rank(p) })).sort((a, b) => b.r - a.r).map((x) => x.p);

export function waitWords(until: number, now = Date.now()): string {
  const ms = Math.max(0, until - now);
  if (ms < 90 * 1000) return "in a moment";
  const mins = Math.round(ms / 60000);
  if (mins < 60) return "in about " + mins + " minute" + (mins === 1 ? "" : "s");
  const hrs = Math.round(ms / 3600000);
  return "in about " + hrs + " hour" + (hrs === 1 ? "" : "s");
}
export function relTime(ms: number, now = Date.now()): string {
  const d = Math.max(0, now - ms);
  if (d < 60000) return "just now";
  if (d < 3600000) return Math.round(d / 60000) + " min ago";
  if (d < 86400000) return Math.round(d / 3600000) + "h ago";
  const n = Math.round(d / 86400000);
  return n + " day" + (n === 1 ? "" : "s") + " ago";
}
export function byline(p: Paper): string {
  const a = Array.isArray(p.authors) ? p.authors : [];
  const by = a.length ? a[0] + (a.length > 1 ? " et al." : "") : "";
  return [by, p.published || ""].filter(Boolean).join(" · ");
}
/* Only a web address is ever opened from a paper's link. */
export const safeUrl = (u?: string) => (u && /^https?:\/\//i.test(u) ? u : "");
