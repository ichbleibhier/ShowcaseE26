/* THE BAR, THE BODY AND THE SIDES, ASKED MID-SESSION (lane WORKOUT).
   Five questions the web asks from inside a workout: what does this bar weigh (index.html
   openBarModal), is the bodyweight a bodyweight movement is loaded from right (openBwFix), which
   limb is this one done on (openSidesPicker), what does this movement train (openExerciseIntro),
   and switching between bar-total and plates-only (openBarModeConvert).

   Every rule is the shared engine's. What this file adds is the plumbing the phone needs and the
   web does not: the live session is kept beside the training state on the phone (useApp().active),
   not inside it, so it is put back in for the engine and taken out again before the state is
   handed back. Nothing here decides a load, a clamp the web does not also make, or a muscle.

   Everything is pure: state in, state out. The sheets (BarSheet, BwFixSheet, SidesSheet,
   IntroSheet) take these results as props and hand the person's choice back, so they can be
   tested without an app around them. */
import { createEngine, todayStr, type State } from "@element26/core";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

/* An engine on a copy of the state with the live session put back in, at `now`. `act` may be null. */
function on(st: State, act: Any, now: number): Any {
  const e: Any = createEngine({});
  e.setClock(() => now);
  e.setState(clone({ ...(st || {}), active: act || null }));
  return e;
}
/* The state the app keeps: whatever the engine ended with, minus the session, which lives elsewhere. */
function stateOf(e: Any): State {
  const out: Any = e.getState();
  delete out.active;
  return out as State;
}

/* ================================================================== WHAT DOES THIS BAR WEIGH */

export type BarKind = "barbell" | "smith";

/* Which bar, if any, a movement is loaded on (index.html barKindFor). The engine answers "what does
   this implement weigh" per movement (barAddendFor) but does not export the equipment table that
   barKindFor reads, so the table is asked through the weigh: in plates-only mode barAddendFor is
   exactly the weight of the implement the movement uses, so two sentinel weights in a copy of the
   prefs say which one it is. Nothing is decided here; the engine's own equipment rules answer. The
   Smith is live in either mode; the barbell only while the number holds the bar (barMode "total"),
   as the web has it: in plates-only logging the bar is not in the number and there is nothing to
   change. */
const SENTINEL_BAR = 7771;
const SENTINEL_SMITH = 7772;
export function barKindOf(st: State, name: string): BarKind | null {
  try {
    const prefs: Any = (st && (st as Any).prefs) || {};
    const real: Any = createEngine({});
    real.setState({ prefs: clone(prefs) });
    const total = real.trainPrefs().barMode === "total";
    const probe: Any = createEngine({});
    probe.setState({ prefs: { ...clone(prefs), barMode: "plates", barWeight: SENTINEL_BAR, smithWeight: SENTINEL_SMITH } });
    const w = probe.barAddendFor(name);
    if (w === SENTINEL_SMITH) return "smith";
    if (w === SENTINEL_BAR && total) return "barbell";
    return null;
  } catch { return null; }
}

/* What the name chip on a card says (the web's exNameHTML): the kit in the room you are standing in,
   so on a Smith day away from home the chip says that gym's carriage. Null when the movement has no
   bar to weigh. `weight` is "not set" for a barbell with no bar weight, as the web says it. */
export interface BarChip { kind: BarKind; weight: string; label: string }
export function barChip(st: State, act: Any, now: number, name: string): BarChip | null {
  const kind = barKindOf(st, name);
  if (!kind) return null;
  try {
    const e = on(st, act, now);
    const unit = e.unitWord();
    let weight: string;
    if (kind === "smith") weight = e.smithWeight() + " " + unit;
    else {
      /* the room's bar weight is the engine's implement weight with the bar counted: a copy of the
         prefs in plates-only mode makes barAddendFor answer with the room's bar (0 = not set) */
      const room = on({ ...(st as Any), prefs: { ...((st as Any).prefs || {}), barMode: "plates" } }, act, now);
      const w = room.barAddendFor(name);
      weight = w > 0 ? w + " " + unit : "not set";
    }
    return { kind, weight, label: `${name}: ${kind === "smith" ? "Smith carriage" : "barbell"} ${weight}, tap to change` };
  } catch { return null; }
}

/* Everything the sheet shows for one kind (the web's openBarModal, word for word where it has words). */
export interface BarFacts {
  kind: BarKind; unit: "lb" | "kg"; title: string; blurb: string; inputLabel: string; placeholder: string;
  choices: number[]; current: number | null; otherOn: boolean;
}
export function barFacts(st: State, act: Any, now: number, kind: BarKind): BarFacts {
  const e = on(st, act, now);
  const smith = kind === "smith";
  const unit: "lb" | "kg" = e.unitWord();
  const p = e.trainPrefs();
  const raw = smith ? p.smithWeight : p.barWeight;
  const cur = raw == null || raw === "" ? null : parseFloat(raw);
  const kg = unit === "kg";
  const choices: number[] = (smith ? (kg ? e.SMITH_CHOICES_KG : e.SMITH_CHOICES_LB) : (kg ? e.BAR_CHOICES_KG : e.BAR_CHOICES_LB)).slice();
  return {
    kind, unit,
    title: smith ? "Smith machine carriage" : "What does this bar weigh?",
    blurb: (smith
      ? "Carriages run from about " + (kg ? "3" : "6") + " to " + e.smithBarDefault() + "+ " + unit + " depending on the machine, and warm-up percentages come off it."
      : "Warm-up percentages come off this, so a different gym's bar is worth a moment.")
      + " Same setting as in Settings. It stays until you change it back.",
    inputLabel: smith ? "Carriage weight" : "Bar weight",
    placeholder: String(smith ? e.smithBarDefault() : e.barDefault()),
    choices, current: cur != null && isFinite(cur) ? cur : null,
    otherOn: cur != null && isFinite(cur) && choices.indexOf(cur) < 0,
  };
}

/* Save what was typed or picked (the web's barModalSave). Blank or not a number clears it; otherwise
   it is rounded to a tenth and held between 5 (0 for a Smith) and 120, which are the web sheet's own
   limits. The same preference Settings edits, and the room's kit remembers it (rememberGymGear), so
   it comes back the next time you train there. Returns the state to commit and the words to say. */
export function saveBar(st: State, act: Any, now: number, kind: BarKind, raw: string): { state: State; said: string } {
  const e = on(st, act, now);
  const smith = kind === "smith";
  const v = parseFloat(String(raw == null ? "" : raw).trim().replace(",", "."));
  const val = (String(raw == null ? "" : raw).trim() === "" || !isFinite(v)) ? null
    : Math.max(smith ? 0 : 5, Math.min(120, Math.round(v * 10) / 10));
  const p = e.trainPrefs();
  if (smith) p.smithWeight = val; else p.barWeight = val;
  e.rememberGymGear();
  const unit = e.unitWord();
  const said = smith ? "Smith carriage " + e.smithWeight() + " " + unit
    : (val == null ? "Bar weight cleared" : "Bar " + val + " " + unit);
  return { state: stateOf(e), said };
}

/* Does this session have anything in it whose weight depends on the building? (index.html
   sessionHasBar, which the gym check asks before it offers the bar and the carriage.) */
export function sessionHasBar(st: State, act: Any): boolean {
  return !!(act && (act.entries || []).some((en: Any) => en && barKindOf(st, en.name)));
}

/* ================================================================== BAR MODE CONVERT */

/* The sheet that follows switching between "bar and plates" and "plates only" (openBarModeConvert).
   `st` is the state AFTER the switch, `to` the mode now, `from` the mode before. Null when there is
   nothing to ask: the same mode, or nothing logged and nothing planned is written the old way. */
export interface ConvertFacts { to: "total" | "plates"; from: "total" | "plates"; sets: number; plans: number; skipped: number; word: string; other: string }
const modeWord = (m: string) => (m === "total" ? "bar + plates" : "plates only");
export function convertFacts(st: State, act: Any, now: number, to: string, from: string): ConvertFacts | null {
  if (!to || !from || to === from) return null;
  try {
    const e = on(st, act, now);
    const pl = e.barModeConvertPlan(to);
    if (!pl.sets.length && !pl.plan.length) return null;
    return { to: to as Any, from: from as Any, sets: pl.sets.length, plans: pl.plan.length, skipped: pl.skipped || 0, word: modeWord(to), other: modeWord(to === "total" ? "plates" : "total") };
  } catch { return null; }
}
/* Do it. The plan and the apply are made on one engine, because the plan holds the very objects the
   apply rewrites. `n` is the number of logged sets rewritten, as the web's toast counts them. */
export function convertApply(st: State, act: Any, now: number, to: string, from: string): { state: State; n: number; said: string } {
  const e = on(st, act, now);
  const pl = e.barModeConvertPlan(to);
  const n = Number(e.barModeConvertApply(pl, to, from)) || 0;
  return { state: stateOf(e), n, said: n + " set" + (n === 1 ? "" : "s") + " rewritten as " + modeWord(to) };
}
export const CONVERT_LEFT_ALONE = "Left as it was. New sessions use the new convention";

/* ================================================================== COUNT YOURSELF IN */

/* The sets logged without the body in them (openBwFix). */
export interface BwMove { key: string; name: string; sets: number; sessions: number }
export interface BwCand { id: string; date: string; ei: number; si: number; name: string; from: number; to: number; w: number }
export interface BwFixFacts { moves: BwMove[]; haveWeight: boolean }
export function bwFixFacts(st: State, now: number): BwFixFacts {
  const e = on(st, null, now);
  return { moves: e.bwFixMoves() as BwMove[], haveWeight: Number(e.bwFixWeightAt(todayStr(new Date(now)))) > 0 };
}
/* What picking these movements would change, before anything is touched. */
export interface BwFixPreview { cands: BwCand[]; sessions: number; sample: BwCand[] }
export function bwFixPreview(st: State, now: number, keys: string[]): BwFixPreview {
  const e = on(st, null, now);
  /* an empty pick is "nothing selected", not "everything" (the engine reads no keys as all of them) */
  const cands: BwCand[] = keys.length ? e.bwFixCandidates(keys) : [];
  return { cands, sessions: new Set(cands.map((c) => c.id)).size, sample: cands.slice(0, 4) };
}
/* Fix them, and remember the movements so tomorrow's is not logged without you either
   (the web's bwGo). The engine keeps the undo record on the state (bwFixUndo). */
export function bwFixDo(st: State, now: number, keys: string[]): { state: State; n: number; said: string } {
  const e = on(st, null, now);
  const n = keys.length ? Number(e.bwFixApply(keys)) || 0 : 0;
  keys.forEach((k) => e.bwRemember(k, true));
  return { state: stateOf(e), n, said: n ? n + " set" + (n === 1 ? "" : "s") + " now count you" : "Nothing to change" };
}

/* ================================================================== SIDES AND WHAT IT TRAINS */

/* A live entry as the engine reads a movement (lib/workout.ts webShape, without the sets): the row
   the web built for this slot, carried on `frozen`, and the plan's note. */
export interface EntryLike { name: string; plan?: Any; frozen?: Record<string, unknown> }
const shapeOf = (en: EntryLike): Any => ({ ...clone(en.frozen || {}), name: en.name, note: (en.plan && en.plan.note) ?? (en.frozen || {}).note });

export type SidesMode = "" | "side" | "cross";
export interface SidesFacts { name: string; cur: SidesMode; line: string; limb: string }
/* How this movement is done now, in the web's words (sidesOf / sidesLine / limbWord). */
export function sidesFacts(st: State, en: EntryLike): SidesFacts {
  const e: Any = createEngine({});
  e.setState({ prefs: clone(((st as Any) || {}).prefs || {}) });
  const s = shapeOf(en);
  return { name: en.name, cur: (e.sidesOf(s) || "") as SidesMode, line: String(e.sidesLine(s)), limb: String(e.limbWord(en.name)) };
}
/* Say how it is done (the web's setSidesFor). The engine writes cross / uni / sideMode / startSide
   only where they disagree with its tables, so those four fields are copied back onto the entry's
   frozen row and nowhere else. Sets already drawn keep their shape: the web does the same. */
const SIDE_KEYS = ["cross", "uni", "sideMode", "startSide"];
export function setSides<T extends EntryLike>(st: State, en: T, want: SidesMode): T {
  const e: Any = createEngine({});
  e.setState({ prefs: clone(((st as Any) || {}).prefs || {}) });
  const s = shapeOf(en);
  e.setSidesFor(s, want);
  const frozen: Record<string, unknown> = { ...(en.frozen || {}) };
  SIDE_KEYS.forEach((k) => { if (s[k] === undefined) delete frozen[k]; else frozen[k] = s[k]; });
  return { ...en, frozen };
}

/* What this movement trains (openExerciseIntro's "known" and "unknown" states). The web can also
   ask its AI to place a movement it does not know ("working"); the engine has no such call, so
   an unplaced movement is "unknown", the web's own word for one it could not place. */
export interface IntroFacts {
  known: boolean; prime: string[]; also: { name: string; pct: number }[];
  src: "table" | "you" | "ai" | "ask" | "none"; srcLine: string;
}
export const INTRO_UNKNOWN = "Element 26 couldn't place this one confidently. Until it knows, its sets are not counted anywhere. Set what it trains and every session counts from then on, including ones already logged.";
export function introFacts(st: State, name: string): IntroFacts {
  const e = on(st, null, Date.now());
  const s = e.muscleSourceOf(name);
  const map: Record<string, number> | null = s && s.map;
  if (!map) return { known: false, prime: [], also: [], src: (s && s.src) || "none", srcLine: INTRO_UNKNOWN };
  const keys = Object.keys(map).sort((a, b) => map[b] - map[a]);
  const nameOf = (k: string) => String((e.GROUPS[k] && e.GROUPS[k].name) || k);
  const how = s.src === "table" ? "From Element 26's own tables."
    : s.src === "you" ? "You set this."
    : "Worked out for this exercise and saved, so it is never asked again.";
  return {
    known: true, src: s.src,
    prime: keys.filter((k) => map[k] >= 0.9).map(nameOf),
    also: keys.filter((k) => map[k] < 0.9).map((k) => ({ name: nameOf(k), pct: Math.round(map[k] * 100) })),
    srcLine: how + " Every set you log is shared out by these weights, which is how a compound counts differently from an isolation.",
  };
}
