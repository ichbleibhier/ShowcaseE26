/* THE BODY TAB'S SECOND LAYER: the sheets that open from a muscle, a weak point or the log.
   Every rule is the shared engine's. What is here is what each web function READ to draw its
   sheet (index.html openMuscleDetail, openWeakPoint, openDeclineCase, openOwnFix,
   openLandmarkChain, openTapeConvert, openLogFix, openMuscleEditor) and what its buttons WROTE,
   as a pure state-in, state-out function run through today/rest.ts withEngine, so the screen
   commits the result with replaceState and never decides a rule itself.

   The engine's typed surface (engine.ts) is looser than the functions behind it: several of
   these take the analysis first (planAnswersFinding(A, w), fixGap(A, m, w)), as they do on the
   web. They are called through `Any` here, with the web's own arguments. */
import type { State } from "@element26/core";
import { withEngine } from "../today/rest";
import { gName, r1, type BodyView } from "./model";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const DAY_MS = 864e5;
const at = (now: number) => new Date(now);

/* ---- a head of a muscle (index.html openMuscleDetail) ---------------------------------- */
export interface RegionView {
  key: string; name: string; g: string; group: string; tech: string; where: string; cue: string;
  own: number; heads: { key: string; name: string; share: number; on: boolean }[];
  fair: number; verdict: string; exs: { name: string; sets: number }[];
}
export function regionView(view: BodyView, key: string): RegionView | null {
  const e: Any = view.e, A = view.A, R = e.REGIONS[key];
  if (!R) return null;
  const g: string = R.g, group = gName(g).toLowerCase();
  const own = (A.rwk.sets || {})[key] || 0, share = (A.rwk.share || {})[key] || 0;
  const heads: string[] = (e.GROUP_REGIONS[g] || []).slice();
  const fair = heads.length ? 1 / heads.length : 1, rel = share / fair;
  /* this head's own share of the group, which is the whole point of head-level tracking */
  const verdict = own <= 0 ? "Nothing is training this head at the moment."
    : rel < 0.5 ? `This head is getting well under its fair share of your ${group} work.`
    : rel > 1.4 ? `This head is taking the lion's share of your ${group} work.`
    : `This head is getting a fair share of your ${group} work.`;
  const per = (A.rwk.exs || {})[key] || {};
  const exs = Object.keys(per).sort((a, b) => per[b] - per[a]).map((name) => ({ name, sets: per[name] }));
  return {
    key, name: R.name, g, group: gName(g), tech: R.tech, where: R.where, cue: R.cue, own,
    heads: heads.map((k) => ({ key: k, name: e.REGIONS[k].name, share: (A.rwk.share || {})[k] || 0, on: k === key })),
    fair, verdict, exs,
  };
}
export const headsOf = (view: BodyView, g: string): string[] => ((view.e as Any).GROUP_REGIONS[g] || []).slice();

/* ---- a weak point and the case for it (index.html openWeakPoint) ----------------------- */
export interface WeakView {
  idx: number; w: Any; g: string; name: string; L: Any; sets: number; pos: number; color: string;
  exs: { name: string; sets: number }[];
  acted: string[]; untested: boolean; answered: boolean; kind: string;
  already: { daysLeft: number } | null; plan: Any;
  canOwn: boolean; sevWord: string; quietDays: number; backSoon: boolean; canDecline: boolean;
}
export function weakPointView(view: BodyView, idx: number): WeakView | null {
  const e: Any = view.e, A = view.A, w = (A.weak || [])[idx];
  if (!w) return null;
  const g: string = w.muscle, L = A.lm[g], o = A.wk[g] || {}, sets = o.sets || 0;
  /* counted at GROUP level: summing the per-head numbers would double-count, because one set of a
     pressing movement pays into all three heads of the chest */
  const exs = o.exs || {};
  let gm: Any = {};
  try { gm = e.muscleMetric(A, g, "volume") || {}; } catch { gm = {}; }
  const acted = (() => { try { return e.planFixesFor(g, w.kind) || []; } catch { return []; } })();
  const untested = (() => { try { return !!acted.length && !!e.planFixUntested(w); } catch { return false; } })();
  const answered = (() => { try { return !!e.planAnswersFinding(A, w); } catch { return false; } })();
  const ease = e.activeEases()[g];
  const plan = ease ? null : (() => { try { return e.findingPlan(w, A); } catch { return null; } })();
  const sev = w.sev || 1;
  return {
    idx, w, g, name: gName(g), L, sets,
    /* the bar runs 0 to a little past MRV, so "over the ceiling" is visible rather than clipped */
    pos: Math.max(0, Math.min(100, sets / Math.max(1, L.mrv * 1.15) * 100)) / 100, color: gm.color || "",
    exs: Object.keys(exs).sort((a, b) => exs[b] - exs[a]).map((name) => ({ name, sets: exs[name] })),
    acted: acted.slice(0, 3).map((c: Any) => e.planFixLine(c)), untested, answered, kind: w.kind,
    already: ease ? { daysLeft: Math.max(1, Math.ceil((ease.until - view.now) / DAY_MS)) } : null, plan,
    canOwn: !ease && (w.kind === "under" || w.kind === "balance" || w.kind === "none"),
    sevWord: (e.SEV_WORD || {})[sev] || "", quietDays: e.QUIET_DAYS, backSoon: sev >= 3, canDecline: !!w.optional,
  };
}
/* "Do it for me": the engine's own applyFinding, run on the same analysis the sheet drew. */
export function applyWeak(st: State, now: number, idx: number): State {
  return withEngine(st, at(now), (e: Any) => e.applyFinding(idx)).state;
}
/* "End it now": the web's `delete easeMap()[g]`. */
export function endEase(st: State, now: number, g: string): State {
  return withEngine(st, at(now), (e: Any) => { delete e.easeMap()[g]; }).state;
}
/* "Don't flag this until it's important": put the finding down, with what it was when it was
   put down, so isQuiet() can tell when it has got worse. */
export function quietWeak(st: State, now: number, idx: number): State {
  return withEngine(st, at(now), (e: Any) => {
    const w = (e.computeBodyAnalysisAt(now).weak || [])[idx];
    if (w) e.quietMap()[e.quietKey(w)] = { band: w.sev || 1, score: w.score, at: now, act: w.act };
  }).state;
}
/* "Don't flag <muscle> again": a mute that deletes nothing, the group is still tracked. */
export function declineMuscle(st: State, now: number, g: string): State {
  return withEngine(st, at(now), (e: Any) => { e.declinedMap()[g] = now; }).state;
}
export function declineView(view: BodyView, g: string) { return (view.e as Any).declineCase(g) as { head: string; body: string; cost: string; keep: string; drop: string }; }

/* ---- fixing it in your own way (index.html openOwnFix, the gap page) ------------------- */
export interface OwnFixView {
  idx: number; w: Any; m: string; name: string; gap: Any; rec: Any; list: string[]; why: string; sentence: string;
  after: number | null; projection: Any; balance: Any; canApply: boolean; held: boolean; daysLeft: number;
}
export function ownFixView(view: BodyView, idx: number): OwnFixView | null {
  const e: Any = view.e, A = view.A, w = (A.weak || [])[idx];
  if (!w) return null;
  const m: string = w.muscle, M = e.MUSCLES[m];
  if (!M) return null;
  const gap = e.fixGap(A, m, w);
  /* the recommendation is the spread plan, because that is the one the app would make on its own:
     the same call findingPlan makes, which is why "Do this" below can be that plan's own writer */
  const rec = gap.need > 0 ? e.spreadPlan(A, m, gap.need, w.avoid, null) : null;
  const has = !!rec && ((rec.adds || []).length || (rec.newExs || []).length);
  let fp: Any = null;
  try { fp = e.findingPlan(w, A); } catch { fp = null; }
  const after = has ? r1(gap.have + (rec.gained || 0)) : null;
  const added = has ? rec.gained || 0 : 0;
  return {
    idx, w, m, name: M.name, gap, rec: has ? rec : null,
    list: has && fp && fp.mode === "spread" ? fp.list || [] : [],
    why: has ? e.spreadWhy(rec, m, M) : "",
    sentence: has ? recSentence(e, rec) : "",
    after: has && gap.kind !== "balance" ? after : null,
    projection: has ? e.fixProjection(A, m, added) : null,
    balance: has && w.kind === "balance" ? e.balanceProjection(A, m, added) : null,
    canApply: has && !!fp && fp.mode === "spread",
    held: !!e.deloadHoldsVolume(), daysLeft: e.deloadHoldsVolume() ? e.deloadDaysLeft() : 0,
  };
}
/* index.html fxRecSentence: the recommendation as one sentence somebody could repeat out loud. */
function recSentence(e: Any, rec: Any): string {
  const joinList = (l: string[]) => l.length <= 1 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1];
  const news: Any[] = rec.newExs || [], adds: Any[] = rec.adds || [];
  if (news.length) {
    const days = Array.from(new Set(news.map((n) => e.dayName(n.wid))));
    let t = `Add ${news[0].sets} set${news[0].sets === 1 ? "" : "s"} of ${news[0].name} to ${joinList(days as string[])}`;
    const also = adds.reduce((n, a) => n + (a.to - a.from), 0);
    if (also > 0) t += `, and ${also} more set${also === 1 ? "" : "s"} across ${joinList(Array.from(new Set(adds.map((a) => e.dayName(a.wid)))) as string[])}`;
    return t;
  }
  if (adds.length === 1) return `${adds[0].name} goes from ${adds[0].from} to ${adds[0].to} sets on ${e.dayName(adds[0].wid)}`;
  const days = Array.from(new Set(adds.map((a) => e.dayName(a.wid))));
  return `Add ${rec.rawSets} set${rec.rawSets === 1 ? "" : "s"} across ${joinList(days as string[])}`;
}
/* "Do this". During a deload the same plan is parked rather than applied (index.html
   fxCommitPlan): the button says so, and queueAfterDeload holds it until the week is over. */
export function applyRecommended(st: State, now: number, idx: number): { state: State; held: boolean } {
  const r = withEngine(st, at(now), (e: Any) => {
    const w = (e.computeBodyAnalysisAt(now).weak || [])[idx];
    if (!w) return false;
    if (e.deloadHoldsVolume()) {
      const gap = e.fixGap(e.computeBodyAnalysisAt(now), w.muscle, w);
      const fix = { mode: "spread", spEx: "", spDays: [], spread: gap.need > 0 ? gap.need : 3 };
      e.queueAfterDeload(w.muscle, fix, e.fixPlanLabel(fix, w.muscle));
      return true;
    }
    e.applyFinding(idx);
    return false;
  });
  return { state: r.state, held: !!r.result };
}

/* ---- where a muscle's three numbers come from (index.html openLandmarkChain) ---------- */
export interface ChainView {
  g: string; name: string; conf: Any; L: Any; now: number;
  yours: string; ranges: { t: string; v: string; range: string }[];
  hist: { when: string; which: string; text: string; why: string }[];
}
const LAND = [{ k: "mev", t: "Floor" }, { k: "mav", t: "Target" }, { k: "mrv", t: "Ceiling" }];
export function chainView(view: BodyView, g: string): ChainView | null {
  const e: Any = view.e, A = view.A;
  let L: Any = null;
  try { L = (A.lm && A.lm[g]) || e.adjustedLandmarks(A, g); } catch { L = null; }
  if (!L) return null;
  let conf: Any = null;
  try { conf = e.landmarkConfidence(g); } catch { conf = null; }
  const hist: Any[] = [];
  LAND.forEach((x) => (e.landmarkHistory(g, x.k) || []).forEach((h: Any) => hist.push({ ...h, which: x.t })));
  hist.sort((a, b) => b.at - a.at);
  const word = e.LM_WHY_WORD || {};
  return {
    g, name: gName(g), conf, L, now: r1(A.vol && A.vol[g] != null ? A.vol[g] : 0),
    yours: `MEV ${e.fmtLandmark(L.mev)}, MAV ${e.fmtLandmark(L.mav)}, MRV ${e.fmtLandmark(L.mrv)}`,
    ranges: LAND.map((x) => ({ t: x.t, v: e.fmtLandmark(L[x.k]), range: conf ? e.fmtLandmarkRange(L[x.k], conf) : e.fmtLandmark(L[x.k]) })),
    hist: hist.map((x) => ({
      when: e.fmtDateShort(new Date(x.at).toLocaleDateString("en-CA")), which: x.which,
      text: `${x.from == null ? "set" : String(x.from)}${x.to == null ? ", back to Element 26's figure" : " to " + String(x.to)}${x.src === "calibration" ? "% of the population figure" : ""}`,
      why: `${word[x.src] || x.src}${x.note ? ": " + x.note : ""}`,
    })),
  };
}

/* ---- switching tape units (index.html openTapeConvert, and the unit switch that opens it) - */
export function setTapeUnit(st: State, to: "cm" | "in"): State {
  const next: Any = JSON.parse(JSON.stringify(st || {}));
  next.prefs = Object.assign({}, next.prefs, { tapeUnit: to });
  return next as State;
}
/* how many written measurements are still in the other unit: nothing logged means nothing to offer */
export function tapeHits(st: State, now: number, to: "cm" | "in"): number {
  return withEngine(st, at(now), (e: Any) => (e.tapeConvertPlan(to).hits || []).length).result;
}
export function convertTape(st: State, now: number, to: "cm" | "in"): { state: State; n: number } {
  const r = withEngine(st, at(now), (e: Any) => e.tapeConvertApply(e.tapeConvertPlan(to)));
  return { state: r.state, n: r.result as number };
}

/* ---- been logging one side of the bar (index.html openLogFix) --------------------------- */
export type LogFixScope = "smith" | "barbell" | "both";
export interface LogFixView { n: number; sessions: number; planN: number; sample: { name: string; from: string; to: string }[]; mode: string; total: boolean }
export function logFixView(st: State, now: number, scope: LogFixScope): LogFixView {
  return withEngine(st, at(now), (e: Any) => {
    const cands: Any[] = e.logFixCandidates(scope) || [];
    const total = e.trainPrefs().barMode === "total";
    return {
      n: cands.length, sessions: new Set(cands.map((c) => c.id)).size, planN: (e.logFixPlanCandidates(scope) || []).length,
      sample: cands.slice(0, 4).map((c) => ({ name: c.name, from: e.fmtLoad(c.from), to: e.fmtLoad(c.to) })),
      mode: total ? "bar and plates together" : "plates only", total,
    };
  }).result;
}
export function applyLogFix(st: State, now: number, scope: LogFixScope): { state: State; n: number } {
  const r = withEngine(st, at(now), (e: Any) => e.logFixApply(scope));
  return { state: r.state, n: r.result as number };
}

/* ---- which muscles a movement trains (index.html openMuscleEditor) ----------------------- */
export interface EditorStart { map: Record<string, number>; guessed: boolean; keys: string[] }
export function editorStart(view: BodyView, name: string): EditorStart {
  const e: Any = view.e;
  const cur = e.muscleSourceOf(name) || {}, rec = e.exMuscleRec(name);
  return { map: Object.assign({}, cur.map || (rec && rec.guess) || {}), guessed: !cur.map && !!(rec && rec.guess), keys: (e.MKEYS || []).slice() };
}
/* one tap steps main, assists, a little, clear (the web's own cycle) */
export function nextWeight(v: number): number { return v === 0 ? 1 : v >= 0.9 ? 0.5 : v >= 0.4 ? 0.2 : 0; }
export const weightWord = (v: number) => (v >= 0.9 ? "main" : v >= 0.4 ? "assists" : v > 0 ? "a little" : "none");
/* null when no main muscle is picked, which is the web's "Pick at least one main muscle" */
export function saveMuscleMap(st: State, now: number, name: string, picked: Record<string, number>): State | null {
  const r = withEngine(st, at(now), (e: Any) => {
    const map = e.cleanMuscleMap(picked);
    if (!map) return false;
    e.exMuscleStore()[e.exmKey(name)] = { at: now, src: "you", map, name: String(name) };
    return true;
  });
  return r.result ? r.state : null;
}
