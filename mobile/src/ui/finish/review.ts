/* THE END-OF-CYCLE REVIEW, AS DATA: the web's slideshow (index.html buildWrappedSlides,
   "Your cycle, wrapped") and its plain version for Reduce Motion (openCycleReviewSimple).

   Every figure is the web's: the review itself is S.lastReview, built by the web's own
   buildCycleReview() inside settleSession() when the cycle closed, and the words for loads,
   dates, hours and niggles come from the engine (fmtLoad, fmtDateShort, fmtHours,
   hurtDays, hurtAreaName). This file only lays the web's sentences out as slides the
   phone can draw. Icons the web draws (a dumbbell, a face for the feel score, the repeat
   arrows) are left out; the feel score is shown as its number. */
import type { Engine } from "@element26/core";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

export interface Slide {
  key: string;
  kicker?: string;
  hero?: string;                         // the large words ("Your cycle,\nwrapped")
  big?: { to: number; dur: number } | { text: string };   // a number that counts up, or one that does not
  unit?: string;
  pill?: string;
  sub?: string;
  rows?: [string, string][];
  chips?: { label: string; color: string }[];
  questions?: boolean;                   // the two questions (programme still right? anything outside training?)
  last?: boolean;                        // "Onto the next cycle", with its button
}
export interface Simple { vol: string; pct: number | null; line: string; dur: string | null; feel: string | null;
  moved: [string, string][]; stalled: [string, string][]; first: boolean }

/* index.html DAY_HEX, var()s resolved; anything else is the web's grey */
const DAY_HEX: Record<string, string> = { pushA: "#db6259", pullA: "#4f7cc9", legsA: "#ddd8cc", pushB: "#e07aa0", pullB: "#54aabd",
  legsB: "#9aa681", chest: "#db6259", back: "#4f7cc9", arms: "#E8C547", shoulders: "#4a9358", legs: "#ddd8cc" };
const s1 = (n: number, one: string, many: string) => (n === 1 ? one : many);
const loc = (n: number) => Number(n || 0).toLocaleString();

export function pctVsLast(r: Any): number | null {
  return r && r.prevVol && r.prevVol > 0 ? Math.round(((r.cur.vol - r.prevVol) / r.prevVol) * 100) : null;
}

export function simpleReview(r: Any, unit: string, dayName: (id: string) => string): Simple | null {
  if (!r || !r.cur) return null;
  const cur = r.cur;
  const line = Object.keys(cur.perDay || {}).filter((k) => cur.perDay[k]).map((k) => dayName(k) + " ×" + cur.perDay[k]).join(" · ");
  return {
    vol: loc(cur.vol) + " " + unit, pct: pctVsLast(r),
    line: cur.n + " workouts" + (line ? ", " + line : ""),
    dur: cur.avgDurMin ? cur.avgDurMin + " min" : null,
    feel: cur.avgFeel ? cur.avgFeel + "/5" : null,
    moved: (r.moved || []).map((m: Any) => [m.name, m.from + " → " + m.to + " " + unit]),
    stalled: (r.stalled || []).map((m: Any) => [m.name, m.w + " " + unit]),
    first: !(r.moved || []).length && !(r.stalled || []).length && r.prevVol == null,
  };
}

export function wrappedSlides(r: Any, unit: string, dayName: (id: string) => string, E: Engine): Slide[] {
  if (!r || !r.cur) return [];
  const cur = r.cur || {};
  const out: Slide[] = [];
  const n = cur.n || 0;
  out.push({ key: "intro", kicker: "Cycle complete", hero: "Your cycle,\nwrapped",
    sub: `${n} ${n === 1 ? "workout" : "workouts"} in the books. Let's look back at what you moved.` });
  const pct = pctVsLast(r);
  out.push({ key: "vol", kicker: "You moved a total of", big: { to: cur.vol || 0, dur: 1700 }, unit: unit === "kg" ? "kg" : "pounds",
    ...(pct != null ? { pill: (pct >= 0 ? "▲ +" + pct : "▼ " + pct) + "% vs last cycle" }
      : { sub: "Your first full cycle, the baseline every future one gets measured against." }) });
  out.push({ key: "n", kicker: "You showed up", big: { to: n, dur: 900 }, unit: n === 1 ? "workout" : "workouts",
    chips: Object.keys(cur.perDay || {}).filter((k) => cur.perDay[k])
      .map((k) => ({ label: dayName(k) + " ×" + cur.perDay[k], color: DAY_HEX[k] || "#9b99a0" })) });
  if (cur.totalReps) out.push({ key: "reps", kicker: "That added up to", big: { to: cur.totalReps, dur: 1600 }, unit: "reps",
    sub: `across ${loc(cur.totalSets || 0)} working sets. Every single one counted.` });
  if (cur.heaviest && cur.heaviest.w > 0) out.push({ key: "heavy", kicker: "Heaviest weight you touched", big: { to: cur.heaviest.w, dur: 1200 }, unit,
    sub: `on ${cur.heaviest.name}${cur.heaviest.reps ? `, for ${cur.heaviest.reps} reps` : ""}.` });
  if (r.moved && r.moved.length) out.push({ key: "moved", kicker: "Getting stronger", hero: "Lifts that\nclimbed",
    rows: r.moved.slice(0, 5).map((m: Any) => [m.name, `${m.from} → ${m.to} ${unit}`]) });
  if (cur.topVolEx && cur.topVolEx.name) out.push({ key: "top", kicker: "Your most-worked movement", hero: cur.topVolEx.name,
    pill: `${loc(Math.round(cur.topVolEx.vol))} ${unit} moved` });
  if (cur.avgFeel || cur.avgDurMin || cur.restCount) {
    let sub = "";
    const rc = cur.restCount;
    if (cur.avgDurMin) sub = `Average session ran about ${cur.avgDurMin} minutes${rc ? `, with ${rc} rest day${rc > 1 ? "s" : ""} to recover` : ""}.`;
    else if (rc) sub = `${rc} rest day${rc > 1 ? "s" : ""} taken to recover.`;
    out.push({ key: "felt", kicker: "How it felt", ...(cur.avgFeel ? { unit: `${cur.avgFeel} / 5 on average` } : { hero: "Recovery\ncounts too" }),
      ...(sub ? { sub } : {}) });
  }
  const cov = r.cov || {};
  if (cov.sessions != null) {
    const rows: [string, string][] = [["Days in the cycle", String(cov.days)]];
    if (cur.restCount) rows.push(["Rest days logged", String(cur.restCount)]);
    if (cov.nights) rows.push(["Nights of sleep", String(cov.nights)]);
    if (E.tracksWeight() && cov.weighs) rows.push(["Weigh-ins", String(cov.weighs)]);
    out.push({ key: "cov", kicker: "What it had to go on", big: { text: String(cov.sessions) }, unit: s1(cov.sessions, "session", "sessions"), rows,
      sub: "Everything after this is read off those. Where there was not enough, it says so rather than guessing." });
  }
  if (r.weight && !r.weight.thin) {
    const w = r.weight;
    out.push({ key: "weight", kicker: "The scale, and the bar",
      big: { text: (w.delta > 0 ? "+" : w.delta < 0 ? "−" : "") + String(Math.abs(w.delta)) }, unit,
      rows: [[E.fmtDateShort(w.from.d), E.fmtLoad(w.from.w)], [E.fmtDateShort(w.to.d), E.fmtLoad(w.to.w)], ["Lifts that moved up", String((r.moved || []).length)]],
      sub: w.verdict });
  } else if (r.weight && r.weight.thin && E.tracksWeight()) {
    out.push({ key: "weight", kicker: "The scale", hero: "Not enough\nto draw a line",
      sub: `${r.weight.line} Five pounds of muscle and five pounds of nothing look identical on a barbell — the scale is the only thing that tells them apart.` });
  }
  if (r.sleep) {
    const sl = r.sleep;
    const rows: [string, string][] = [["Nights logged", String(sl.n)]];
    if (sl.target) rows.push(["Your target", E.fmtHours(sl.target)]);
    if (sl.shortRpe != null) { rows.push(["After a shorter night", "RPE " + sl.shortRpe]); rows.push(["After a longer one", "RPE " + sl.longRpe]); }
    out.push({ key: "sleep", kicker: "Sleep", big: { text: String(sl.avg) }, unit: "hours, on average", rows,
      sub: sl.shortRpe != null
        ? "Sessions on the mornings after, sorted by the night before them. This is what happened, not what caused it — " + (sl.shortN + sl.longN) + " sessions is far too few to say why."
        : sl.thin ? "Under six nights, so there is a figure and nothing to compare it against."
          : "Not enough sessions with both a night and an RPE behind them to put the two side by side." });
  }
  if (r.hurts && (r.hurts.open.length || r.hurts.settled.length)) {
    const hu = r.hurts;
    const rows: [string, string][] = hu.open.slice(0, 4).map((x: Any) => [E.hurtAreaName(x.where) + " · " + E.aiTrim(x.ex, 20), E.hurtDays(x)]);
    if (hu.settled.length) rows.push(["Settled this cycle", String(hu.settled.length)]);
    out.push({ key: "hurts", kicker: "What was bothering you", big: { text: String(hu.open.length) }, unit: "still open", rows,
      sub: hu.open.length ? "Each of these is holding the weight on its movement until you mark it settled."
        : "All clear. Everything you flagged this cycle has been marked settled." });
  }
  out.push({ key: "ask", kicker: "Two questions", hero: "Anything it\ncould not see?", questions: true,
    sub: "Kept with this cycle so the next review has the context. Neither is required." });
  out.push({ key: "done", hero: "Onto the\nnext cycle", sub: "Fresh slate, same iron. Go get it.", last: true });
  return out;
}
/* index.html: each slide stays up 5.2 s, then the next (not the last). */
export const SLIDE_MS = 5200;
export const PLAN_ANSWERS: [string, string][] = [["yes", "Yes, carry on"], ["tweak", "Needs a change"], ["no", "Time for a new one"]];
