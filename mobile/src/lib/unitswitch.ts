/* SWITCHING POUNDS <-> KILOS ON THE PHONE (lane L6). The web's switchUnitsConverting() and
   undoUnitSwitch() (index.html, "SWITCHING POUNDS <-> KILOS CONVERTS"), as pure functions:
   state in, new state out; the input is never touched. Every load is converted by the shared
   engine's convertLoads (packages/core), from its explicit field list.

   What the web does, in order, and so what this does:
     switch: a backup of the whole state as it is; every logged session without a unit is
             stamped with the unit it was logged in (session.unit = from); every load
             converted; prefs.units = to.
     undo:   the backup comes back exactly; sessions logged since the switch (ids the backup
             does not have) are kept, converted back and stamped with the old unit.
   Saving the backup (lib/unitbackup.ts) and the savedAt stamp (AppState.replaceState) are
   the caller's; tests/specs/unitswitchparity.mjs holds both against the web in Chromium. */
import { convertLoadValue, convertLoads, LB_KG, type State, type Units } from "@element26/core";

/* What the web keeps in localStorage "e26.unitBackup" + acctNS(). The web compresses `body`;
   here it is the plain JSON of the state before the switch. */
export interface UnitBackup { at: number; from: Units; to: Units; body: string }
export const UNDO_DAYS = 30;

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
export const unitsIn = (st: State | null | undefined): Units =>
  st && st.prefs && (st.prefs as any).units === "kg" ? "kg" : "lb";
/* The factor that turns a load written in `from` into one written in the other unit. */
export const factorTo = (to: Units) => to === "kg" ? LB_KG : 1 / LB_KG;

export interface SwitchResult { state: State; backup: UnitBackup | null; n: number }
/* Already in `to`: nothing changes and no backup is needed (the web's {ok:true, n:0}). */
export function switchUnits(st: State, to: Units, now: number): SwitchResult {
  if (unitsIn(st) === to) return { state: st, backup: null, n: 0 };
  const from: Units = to === "kg" ? "lb" : "kg";
  const backup: UnitBackup = { at: now, from, to, body: JSON.stringify(st) };
  const next: any = clone(st);
  (next.sessions || []).forEach((x: any) => { if (x && !x.unit) x.unit = from; });
  const n = convertLoads(next, factorTo(to));
  next.prefs = Object.assign({}, next.prefs, { units: to });
  return { state: next, backup, n };
}

/* The web's unitBackupInfo(): a backup older than 30 days, or one without a body, is no
   backup. */
export function usableBackup(b: UnitBackup | null | undefined, now: number): UnitBackup | null {
  if (!b || !b.body || now - b.at > UNDO_DAYS * 864e5) return null;
  return b;
}

/* The state as it was before the switch, with anything logged since carried across.
   null when the backup cannot be read (the web: "nothing was changed"). */
export function undoUnits(st: State, b: UnitBackup): State | null {
  let was: any;
  try { was = JSON.parse(b.body); } catch { return null; }
  if (!was || typeof was !== "object") return null;
  const known = new Set((was.sessions || []).map((x: any) => x && x.id));
  const since = ((st as any).sessions || []).filter((x: any) => x && !known.has(x.id));
  if (since.length) {
    const tmp: any = { sessions: clone(since) };
    convertLoads(tmp, factorTo(b.from));
    tmp.sessions.forEach((x: any) => { x.unit = b.from; });
    was.sessions = (was.sessions || []).concat(tmp.sessions);
  }
  return was as State;
}

/* The words, as the web's Settings > Units page has them. */
export const unitWord = (u: Units) => u === "kg" ? "kilos" : "pounds";
export function confirmSwitchText(st: State, to: Units) {
  const from: Units = to === "kg" ? "lb" : "kg";
  const ex = 100, exTo = convertLoadValue(ex, factorTo(to));
  const n = ((st as any).sessions || []).length;
  return {
    title: "Convert everything to " + unitWord(to) + "?",
    body: "Every weight you have logged, your plan, your records, your weigh-ins and your equipment are converted: "
      + ex + " " + from + " becomes " + exTo + " " + to + ".\n\nA backup is saved first, and you can undo the switch from this page for " + UNDO_DAYS + " days.",
    meta: n + " logged " + (n === 1 ? "session" : "sessions") + " will be converted",
    yes: "Convert to " + to,
    no: "Keep " + from,
  };
}
export function confirmUndoText(b: UnitBackup) {
  return {
    title: "Undo the switch to " + unitWord(b.to) + "?",
    body: "Everything goes back to how it was before the switch. Workouts you have logged since are kept and converted back. Other settings you changed since the switch go back too.",
    yes: "Undo the switch",
    no: "Keep " + b.to,
  };
}
export const undoButtonText = (b: UnitBackup) => "Undo the switch to " + unitWord(b.to);
export const SWITCHED = (to: Units) => "Converted to " + unitWord(to) + ". Undo is on this page.";
export const UNDONE = (b: UnitBackup) => "Back to " + unitWord(b.from) + ".";
export const BACKUP_FAILED = "Couldn't save a backup on this phone, so nothing was changed. Free some space on the phone and try again.";
export const UNDO_FAILED = "The backup couldn't be read, so nothing was changed.";
