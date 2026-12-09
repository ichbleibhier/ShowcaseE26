/* The Record Book's figures. The records themselves (bands, what a record beat, trend, "in
   reach") come from the shared engine's buildRecordBook / recordsInReach, which are the web
   app's own code. This file only turns them into words the way the web's rbVal / rbDays /
   rbTrend do; it computes no record. Units come from the state's prefs, as the engine's. */
import { createEngine } from "@element26/core";
import type { State } from "@element26/core";

const DAY_MS = 86400000;
export type Unit = "lb" | "kg";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function loadBook(state: State): { book: Any[]; reach: Any[] } {
  /* the engine may tidy the state it is given (the web does), so it gets a copy */
  const engine = createEngine({});
  engine.setState(JSON.parse(JSON.stringify(state || {})));
  const book = engine.buildRecordBook() || [];
  return { book, reach: engine.recordsInReach(book) || [] };
}
export const fmtLoad = (v: number, unit: Unit) => `${Math.round(v * 10) / 10} ${unit}`;
export function rbVal(r: Any, hit: Any, unit: Unit): string {
  if (!hit) return "";
  return (r && r.bw) || !(hit.w > 0) ? `${hit.reps} reps` : `${fmtLoad(hit.w, unit)} × ${hit.reps}`;
}
export function rbDays(n: number): string {
  if (!(n > 0)) return "less than a day";
  if (n === 1) return "a day";
  if (n < 14) return `${n} days`;
  if (n < 60) return `${Math.round(n / 7)} weeks`;
  return `${Math.round(n / 30)} months`;
}
export const rbSince = (at: number) => Math.max(0, Math.round((Date.now() - (at || 0)) / DAY_MS));
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function shortDate(d: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || "");
  return m ? `${MONTHS[+m[2] - 1]} ${+m[3]}` : d || "";
}
export function trendText(r: Any, unit: Unit): { text: string; up: boolean } {
  if (!r.trend) return { text: "one session so far", up: false };
  if (!r.trend.delta) return { text: `level · ${r.trend.weeks} wk`, up: false };
  const d = r.trend.delta, a = Math.abs(d);
  const amount = r.bw ? `${a} rep${a === 1 ? "" : "s"}` : fmtLoad(a, unit);
  return { text: `${d > 0 ? "▲" : "▼"} ${amount} · ${r.trend.weeks} wk`, up: d > 0 };
}
/* a record set in the last 30 days is "beaten in the last month" (the web's RB_FRESH_MS) */
export const isFresh = (r: Any) => !!(r.lastRecAt && r.lastRecAt >= Date.now() - 30 * DAY_MS);
export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/* EVERY SESSION ON A LIFT (lane FG): the engine's liftSessions (index.html liftHistoryHTML), oldest first, and
   the chart's points worked out the web's way (liftChartHTML): the top set's load, or its reps on a movement
   with no load; time across, value up, scaled to fit with no axes. */
export interface LiftPoint { x: number; y: number; v: number; date: string; last: boolean }
export function liftHistory(state: State, name: string): Any[] {
  try {
    const e = createEngine({});
    e.setState(JSON.parse(JSON.stringify(state || {})));
    return e.liftSessions(name) || [];
  } catch { return []; }
}
export function liftChart(list: Any[], bw: boolean, W = 320, H = 92, PAD = 6): { pts: LiftPoint[]; rising: boolean } | null {
  if (!list || list.length < 2) return null;
  const val = (x: Any) => (bw || !(x.top.w > 0) ? x.top.reps : x.top.w);
  const vals = list.map(val);
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const span = hi - lo || 1;
  const t0 = list[0].at, tN = list[list.length - 1].at;
  const tspan = tN - t0 || 1;
  const r1 = (n: number) => Math.round(n * 10) / 10;
  const pts = list.map((x, i) => ({
    x: r1(PAD + ((x.at - t0) / tspan) * (W - PAD * 2)), y: r1(H - PAD - ((val(x) - lo) / span) * (H - PAD * 2)),
    v: val(x), date: x.date, last: i === list.length - 1,
  }));
  return { pts, rising: vals[vals.length - 1] > vals[0] };
}
