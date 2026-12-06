/* History model: pure helpers over the stored session shape. Every figure comes from the shared
   engine (@element26/core); nothing here recomputes volume, sets, warm-ups or sides. */
import { createEngine, dayName, entryPerSide, setSide, sideSets, sessSets, sessVolume, type Session, type State } from "@element26/core";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/* The web's SESSION_DATE_FORMAT / SHORT_DATE_FORMAT (index.html 17048): "Sat, Jul 18". */
export function fmtDate(d: string | undefined): string {
  const date = new Date(`${d}T12:00:00`);
  return isNaN(date.getTime()) ? date.toLocaleDateString() : new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" }).format(date);
}
/* index.html nrmRaw: trim, lowercase, collapse spaces (the web's canonEx also applies exercise
   aliases; the engine does not export it, see handoff/lanes/L12.md). */
export const nrm = (s: unknown) => String(s == null ? "" : s).trim().toLowerCase().replace(/\s+/g, " ");

export const FEEL_WORDS = ["Rough", "Off", "Fine", "Good", "Excellent"];
export const SET_REASON: Record<string, string> = {
  heavy: "The weight was too heavy", fatigue: "I ran out of gas", form: "Form started breaking down",
  pain: "Pain, or something felt off", deliberate: "I stopped it short on purpose",
  fine: "Nothing wrong, that's just where it landed",
};
/* index.html TECHNIQUES labels and cues (words only; the engine does not export them). */
export const TECH: Record<string, { label: string; cue: string; sub?: string }> = {
  lengthened: { label: "Lengthened partials", cue: "Finish in the stretched position with partial reps, once full reps stop." },
  dropset: { label: "Drop set", cue: "At failure, strip the weight and go again with no rest.", sub: "drop" },
  myoreps: { label: "Myo-reps", cue: "One activation set near failure, then short mini-sets with a few breaths between.", sub: "mini-set" },
  restpause: { label: "Rest-pause", cue: "Go to failure, rest 15-20 seconds, then squeeze out more. Repeat.", sub: "burst" },
  cluster: { label: "Cluster set", cue: "One set broken into small bunches with a planned pause between each.", sub: "cluster" },
  amrap: { label: "AMRAP", cue: "Last set is as many reps as possible." },
  failure: { label: "To failure", cue: "Take the last set to genuine failure." },
};

export const dayLabel = (state: State, s: Session) => (s.workoutId ? dayName(state as Any, s.workoutId as string) : "Workout");

/* index.html supersetMap (72630): letters for back-to-back pairs. */
export function supersetMap(entries: Any[]) {
  const out: (null | { letter: string; pos: 1 | 2; partner: string })[] = entries.map(() => null);
  let n = 0;
  entries.forEach((e, i) => {
    if (!e || !e.superset || !entries[i + 1]) return;
    const letter = String.fromCharCode(65 + (n++ % 26));
    out[i] = { letter, pos: 1, partner: entries[i + 1].name };
    out[i + 1] = { letter, pos: 2, partner: e.name };
  });
  return out;
}

export interface SetLine { key: string; text: string; label: string; warmup: boolean; side: "L" | "R" | null; flag?: string; subs: string[] }
const loadText = (w: unknown) => (w != null && w !== "" ? String(w) : "bw");
/* index.html fmtSet: "40×12 · RPE 8". */
const fmtSet = (st: Any) => `${loadText(st.weight)}×${st.reps || "?"}${st.rpe ? ` · RPE ${st.rpe}` : ""}`;
const plainSet = (st: Any) => `${st.weight != null && st.weight !== "" ? st.weight : "bodyweight"} for ${st.reps || "unknown"} reps${st.rpe ? `, RPE ${st.rpe}` : ""}`;

/* index.html setListHTML: one line per SIDE-SET through the adapter; sets with no reps are not listed. */
export function setLines(e: Any, warm: boolean[]): SetLine[] {
  const rows = entryPerSide(e)
    ? sideSets(e).map((x) => ({ st: x.ref as Any, i: x.si, side: x.side }))
    : ((e.sets || []) as Any[]).map((st, i) => ({ st, i, side: setSide(e, i) }));
  const lines: SetLine[] = [];
  rows.forEach(({ st, i, side }, k) => {
    if (!st || !st.reps) return;
    const parent = (e.sets || [])[i] || st;
    const subs = Array.isArray(parent.sub) ? parent.sub.filter((r: Any) => r && ((r.reps !== "" && r.reps != null) || (r.weight !== "" && r.weight != null))) : [];
    const subLabel = (TECH[(e.tech || []).find((t: Any) => t && TECH[t.k] && TECH[t.k].sub)?.k]?.sub) || "extra";
    const flag = parent.why && SET_REASON[parent.why.code] ? SET_REASON[parent.why.code] + (parent.why.note ? `: ${parent.why.note}` : "") : undefined;
    lines.push({
      key: `${i}-${side || "x"}-${k}`, text: fmtSet(st), side: side || null, flag, warmup: !!warm[i],
      subs: subs.map((r: Any, n: number) => `${subLabel} ${n + 1} ${fmtSet(r)}`),
      label: `${side ? (side === "L" ? "Left" : "Right") + ", " : ""}set ${i + 1}${warm[i] ? ", warm-up" : ""}: ${plainSet(st)}${flag ? `. ${flag}` : ""}`,
    });
  });
  return lines;
}

/* One engine per state version, used read-only (warm-up flags, records). */
export function engineFor(state: State) {
  const e = createEngine({});
  e.setState(JSON.parse(JSON.stringify(state)));
  return e;
}

export interface SessionFigures { volume: number; sets: number; minutes: number; prs: number }
export function figures(s: Session, prs: number): SessionFigures {
  return { volume: sessVolume(s), sets: sessSets(s), prs,
    minutes: s.startedAt && s.finishedAt ? Math.round((s.finishedAt - s.startedAt) / 60000) : 0 };
}

/* viewHistoryBody (48482): matches the day's name, the date as it reads, or any exercise. Newest first.
   `workout` (an id, "" for all) narrows by day first. */
export function filterSessions(state: State, query: string, workout = ""): Session[] {
  const hq = nrm(query);
  return [...(state.sessions || [])].reverse().filter((s) => {
    if (workout && s.workoutId !== workout) return false;
    if (!hq) return true;
    if (nrm(dayLabel(state, s)).includes(hq)) return true;
    if (nrm(fmtDate(s.date)).includes(hq)) return true;
    return (s.entries || []).some((e) => nrm(e.name).includes(hq));
  });
}
/* The workouts present in the log, in order of first appearance, for the chips. */
export function workoutsLogged(state: State): { id: string; name: string }[] {
  const seen = new Set<string>(); const out: { id: string; name: string }[] = [];
  for (const s of state.sessions || []) {
    const id = s.workoutId as string | undefined;
    if (id && !seen.has(id)) { seen.add(id); out.push({ id, name: dayName(state as Any, id) }); }
  }
  return out;
}
