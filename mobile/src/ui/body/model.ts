/* BODY, the pure parts. Every figure on this screen comes from the shared engine
   (computeBodyAnalysisAt, bodyStatusNow, bodyFactRows, bodyKnowRows, ...). What is here is
   only names, wording and the shape of a weigh-in record (index.html bodyLog, MEAS_FIELDS,
   openBodyLog's save). The measurement trend is a port of the web's bodyTrend/measPair: the
   engine does not export them (see handoff/lanes/E.md). */
import { createEngine, type Engine, type State } from "@element26/core";
import { bandInk } from "../scales";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/* index.html GROUPS[g].name */
export const GROUP_NAME: Record<string, string> = {
  chest: "Chest", delts_front: "Front Delts", delts_side: "Side Delts", delts_rear: "Rear Delts", biceps: "Biceps",
  triceps: "Triceps", forearms: "Forearms", traps: "Traps", upper_back: "Mid Back", lats: "Lats", lower_back: "Lower Back",
  abs: "Abs", obliques: "Obliques", glutes: "Glutes", quads: "Quads", hams: "Hamstrings", calves: "Calves",
  adductors: "Adductors", neck: "Neck",
};
export const gName = (g: string) => GROUP_NAME[g] || g;

/* The engine's words are the web's, and some carry the long dash the native copy rules forbid. */
export function plain(s: unknown): string {
  /* an en dash between two numbers is a range ("10 to 14"); anywhere else it is a dash like the long one */
  return String(s == null ? "" : s).replace(/\s*—\s*/g, ", ").replace(/—/g, "-").replace(/(\d)\s*–\s*(\d)/g, "$1 to $2")
    .replace(/\s*–\s*/g, ", ").replace(/×/g, "x");
}
export const r1 = (n: number) => Math.round(n * 10) / 10;

/* One engine per state and instant. The engine reads the state it is given (and creates empty
   hurts/prefs on it), so it gets a copy. */
export interface BodyView {
  e: Engine; A: Any; now: number; status: Any; facts: Any[]; know: Any[]; tiles: Any[]; recTiles: Any[];
  unit: string; list: Any[]; hurts: Any[]; recentSettled: number;
  /* the web's enoughWP: weak points need four sessions over about a week */
  hasHistory: boolean;
}
export function buildBody(state: State, now: number): BodyView | null {
  if (!state.sessions || !state.sessions.length) return null;
  const e = createEngine({}, { nowMs: () => now } as Any);
  e.setClock(() => now);
  e.setState(JSON.parse(JSON.stringify(state)));
  const A = e.computeBodyAnalysisAt(now);
  const facts = e.bodyFactRows(A);
  const hurts = e.activeHurts();
  const recentSettled = e.hurtLog().filter((h: Any) => h && h.settled && h.settled >= now - 28 * 864e5).length;
  return {
    e, A, now, status: e.bodyStatusNow(A), facts, know: e.bodyKnowRows(facts, ""), tiles: e.bodyTiles(A), recTiles: e.bodyRecoveryTiles(A),
    unit: e.unitWord(), list: e.bodyLogList(), hurts, recentSettled,
    hasHistory: state.sessions.length >= 4 && (now - ((state.sessions[0] as Any).startedAt || now)) / 864e5 >= 6,
  };
}

/* ---- the bands: MEV / MAV / MRV against this window's weekly volume ---- */
export interface Band { mev: number; mav: number; mrv: number; max: number; at: number }
export function bandFor(A: Any, g: string): Band {
  const L = A.lm[g] || { mev: 0, mav: 0, mrv: 0 };
  const vol = A.vol[g] || 0;
  const max = Math.max(L.mrv * 1.25, vol * 1.05, 1);
  return { mev: L.mev, mav: L.mav, mrv: L.mrv, max, at: Math.min(1, vol / max) };
}
/* the zone colours, by the engine's band key */
export const BAND_COLOR: Record<string, string> = {
  under: bandInk("under"), optimal: bandInk("optimal"), high: bandInk("high"), over: bandInk("over"), queued: bandInk("queued"), none: bandInk("none"),
};
export function bandKey(A: Any, g: string): string {
  const st = A.state[g] || {};
  return st.proj ? st.band || "optimal" : st.k || st.band || "none";
}
/* the engine's one-line state, e.g. "on track for about 16.6 sets a week, which is productive" */
export const stateText = (A: Any, g: string) => {
  const t = plain((A.state[g] || {}).txt || "");
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
};
export const word = (v: number, cuts: [number, number], words: [string, string, string]) => (v < cuts[0] ? words[0] : v < cuts[1] ? words[1] : words[2]);

/* the days of this cycle still to come that carry work for a muscle (the web's pendingDayNames) */
export function pendingDays(A: Any, g: string): string[] {
  const c = A.cyc || {};
  const out: string[] = [];
  (c.remaining || []).forEach((id: string, i: number) => { if (c.byDay && c.byDay[id] && c.byDay[id][g] > 0) out.push((c.names || [])[i] || id); });
  return out;
}
export const dayList = (names: string[]) => names.length <= 1 ? names.join("") : names.slice(0, -1).join(", ") + " and " + names[names.length - 1];

export function lastTrained(o: Any, now: number): string {
  if (!o || !o.lastMs) return "not in this window";
  const hrs = Math.round((now - o.lastMs) / 3600e3);
  return hrs < 48 ? `${Math.max(0, hrs)} h ago` : `${Math.round(hrs / 24)} days ago`;
}

/* ---- the body log (index.html MEAS_FIELDS, bodyLog) ---- */
export const MEAS_FIELDS: { k: string; t: string; pair?: string }[] = [
  { k: "neck", t: "Neck" }, { k: "shoulders", t: "Shoulders" }, { k: "chest", t: "Chest" },
  { k: "arm_l", t: "Upper arm, left", pair: "arm" }, { k: "arm_r", t: "Upper arm, right", pair: "arm" },
  { k: "forearm_l", t: "Forearm, left", pair: "forearm" }, { k: "forearm_r", t: "Forearm, right", pair: "forearm" },
  { k: "waist", t: "Waist" }, { k: "hips", t: "Hips" },
  { k: "thigh_l", t: "Thigh, left", pair: "thigh" }, { k: "thigh_r", t: "Thigh, right", pair: "thigh" },
  { k: "calf_l", t: "Calf, left", pair: "calf" }, { k: "calf_r", t: "Calf, right", pair: "calf" },
];
export const MEAS_LEGACY = [
  { k: "arm", t: "Upper arm (before sides)" }, { k: "forearm", t: "Forearm (before sides)" },
  { k: "thigh", t: "Thigh (before sides)" }, { k: "calf", t: "Calf (before sides)" },
];
export const MEAS_ALL = [...MEAS_FIELDS, ...MEAS_LEGACY];
export const MEAS_GAP_PCT = 0.03;

export const tracksWeight = (st: Any) => !st.prefs || st.prefs.trackWeight !== false;
/* inches with pounds, centimetres with kilos, until the tape unit says otherwise */
export function lenWord(st: Any): "cm" | "in" {
  const t = st.prefs && st.prefs.tapeUnit;
  return t === "cm" || t === "in" ? t : st.prefs && st.prefs.units === "kg" ? "cm" : "in";
}
export const fmtLen = (v: number | null | undefined, st: Any) => v == null || !isFinite(v) ? "-" : `${r1(v)} ${lenWord(st)}`;
export const fmtW = (v: number | null | undefined, unit: string) => v == null || !isFinite(v) ? "-" : `${r1(v)} ${unit}`;

/* the web's bodyTrend: the change over about twelve weeks (or the last six entries) */
export function bodyTrend(list: Any[], key: string, now: number, days = 84) {
  const l = list.filter((x) => x[key] > 0);
  if (l.length < 2) return null;
  const cut = new Date(now - days * 864e5);
  const cutStr = `${cut.getFullYear()}-${String(cut.getMonth() + 1).padStart(2, "0")}-${String(cut.getDate()).padStart(2, "0")}`;
  const win = l.filter((x) => x.d >= cutStr);
  const use = win.length >= 2 ? win : l.slice(0, 6);
  const a = use[0], b = use[use.length - 1];
  const wk = Math.max(1, Math.round((new Date(a.d).getTime() - new Date(b.d).getTime()) / (7 * 864e5)));
  return { delta: r1(a[key] - b[key]), weeks: wk, points: use.map((x) => x[key]).reverse() as number[] };
}
export function deltaText(t: ReturnType<typeof bodyTrend>, fmt: (n: number) => string, compact = false): string {
  if (!t || !t.delta) return "";
  return (t.delta > 0 ? "+" : "-") + fmt(Math.abs(t.delta)) + (compact ? ", " : " over ") + t.weeks + " wk";
}
/* the web's measPair: the two sides of one girth on the newest entry that has both */
export function measPair(pair: string, list: Any[]) {
  const L = pair + "_l", R = pair + "_r";
  const rec = list.filter((x) => x[L] > 0 && x[R] > 0)[0];
  if (!rec) return null;
  const l = rec[L], r = rec[R], big = Math.max(l, r), small = Math.min(l, r);
  return { l, r, diff: r1(big - small), wide: big > 0 && (big - small) / big >= MEAS_GAP_PCT };
}
export const PAIRS = ["arm", "forearm", "thigh", "calf"];

/* ---- niggles (index.html HURT_AREAS, HURT_LEVELS, hurtDays) ---- */
export const HURT_AREA: Record<string, string> = {
  shoulder: "Shoulder", elbow: "Elbow", wrist: "Wrist", neck: "Neck", upback: "Upper back", lowback: "Lower back",
  hip: "Hip", knee: "Knee", ankle: "Ankle", hamstring: "Hamstring", groin: "Groin", other: "Somewhere else",
};
export const HURT_LEVEL: Record<string, string> = { niggle: "Noticed it", sore: "Held me back", sharp: "Sharp" };
export function hurtDays(h: Any, now: number): string {
  const d = Math.max(0, Math.floor((now - new Date(h.first || h.date).getTime()) / 864e5));
  return d < 1 ? "today" : d === 1 ? "since yesterday" : `for ${d} days`;
}

/* ---- LOGGING A NIGGLE (index.html openHurt, 17 Dec) --------------------------------

   Reading a niggle was already here; saying one was not, on either screen, which meant the
   phone had no way at all to tell the app that something hurt. That matters more than it
   sounds: an open niggle is what stops the app adding weight to a movement, so without it
   the plan keeps pushing a joint that is asking to be left alone.

   Every rule belongs to the engine (hurtAdd decides whether this is a new entry or a
   repeat, counts the times it has been said, and stamps it; hurtSettle keeps the record
   and releases the weight; hurtRemove is for one written down by mistake). What is here is
   the state in, the state out, and the list of movements to choose from. */
export interface HurtChoice { k: string; t: string; d?: string }
export interface HurtOptions { areas: HurtChoice[]; levels: HurtChoice[]; names: string[] }
function engineOn(st: State, now: number): Engine {
  const e = createEngine({}, { nowMs: () => now } as Any);
  e.setClock(() => now);
  e.setState(JSON.parse(JSON.stringify(st)));
  return e;
}
export function hurtOptions(st: State, now: number): HurtOptions {
  const e = engineOn(st, now);
  /* THE MOVEMENTS THEY ACTUALLY DO, not a library. A niggle is attached to one exercise by
     name, and offering the whole catalogue would be asking somebody to find their own
     bench press in a list of four hundred. The running session's movements come first,
     because that is where a niggle is normally noticed. */
  const names: string[] = [];
  const push = (n: unknown) => { const t = String(n || "").trim(); if (t && !names.includes(t)) names.push(t); };
  const act: Any = (st as Any).active;
  if (act && act.entries) act.entries.forEach((en: Any) => push(en && en.name));
  try { e.allExerciseNames().forEach(push); } catch { /* a profile with no history yet */ }
  return { areas: e.HURT_AREAS as HurtChoice[], levels: e.HURT_LEVELS as HurtChoice[], names };
}
/* The niggles that are open right now, for a screen that is not Body and does not build a
   whole BodyView to ask one question. */
export function openHurts(st: State, now: number): Any[] {
  try { return engineOn(st, now).activeHurts(); } catch { return []; }
}
/* Logged or updated. The running session's entry carries its own copy, because the grade
   card and the history read the session rather than this log. */
export function logHurt(st: State, now: number, exName: string, where: string, level: string, note: string): State {
  const e = engineOn(st, now);
  const rec: Any = e.hurtAdd(exName, where, level, String(note || "").trim());
  const next: Any = e.getState();
  const key = e.nrm(exName);
  if (next.active && next.active.entries) {
    next.active.entries.forEach((en: Any) => {
      if (en && e.nrm(en.name) === key) en.hurt = { where, level, at: rec && rec.at };
    });
  }
  return next as State;
}
/* It is over. The record stays and the weight is released. */
export function settleHurt(st: State, now: number, id: Any, exName: string): State {
  const e = engineOn(st, now);
  e.hurtSettle(id);
  e.clearEntryHurt(exName);
  return e.getState() as State;
}
/* It should never have been written down. The record goes with it. */
export function removeHurt(st: State, now: number, id: Any, exName: string): State {
  const e = engineOn(st, now);
  e.hurtRemove(id);
  e.clearEntryHurt(exName);
  return e.getState() as State;
}

/* ---- writing a weigh-in: what openBodyLog's Save and Delete do, state in, state out ---- */
const num = (raw: string): number | null => {
  const s = String(raw || "").trim();
  if (!s) return null;
  const v = parseFloat(s.replace(",", "."));
  return isFinite(v) && v > 0 ? Math.round(v * 10) / 10 : null;
};
export const hmOk = (t: string) => /^(\d{1,2}):(\d{2})$/.test(t) && +t.split(":")[0] < 24 && +t.split(":")[1] < 60;
export const hmNow = (now: number) => { const d = new Date(now); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
export const dayOf = (now: number) => { const d = new Date(now); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

export interface WeighInput { w: string; t: string; tape: Record<string, string> }
export interface WeighResult { state: State; saved: "weight" | "tape" | "none" }
export function saveWeighIn(st: State, day: string, input: WeighInput): WeighResult {
  const next: Any = JSON.parse(JSON.stringify(st));
  if (!next.bodyLog || typeof next.bodyLog !== "object") next.bodyLog = {};
  const out: Any = {};
  const w = num(input.w);
  if (w != null) out.w = w;
  MEAS_ALL.forEach((f) => { const v = num(input.tape[f.k]); if (v != null) out[f.k] = v; });
  if (w != null && hmOk(input.t)) out.t = input.t;
  if (!Object.keys(out).length) { delete next.bodyLog[day]; return { state: next, saved: "none" }; }
  next.bodyLog[day] = out;
  return { state: next, saved: w != null ? "weight" : "tape" };
}
export function deleteWeighIn(st: State, day: string): State {
  const next: Any = JSON.parse(JSON.stringify(st));
  if (next.bodyLog) delete next.bodyLog[day];
  return next;
}
