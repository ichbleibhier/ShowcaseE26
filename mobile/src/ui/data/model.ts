/* YOUR DATA ON THE PHONE (lane DT, owner decision 10): save a backup file, export the history
   CSV, and restore from a backup file carefully. No GitHub.

   Everything here is pure and works on copies, so tests/specs/backupparity.mjs runs this
   file in plain Node against the web app in Chromium. The file text and the CSV are the
   web's own code, copied out of index.html by tools/native/extract-engine.mjs:
   * payload()     = index.html exportJSON's body: BACKUP_FIELDS, the two capped logs and the
                     e26 stamp. `sync` (the old GitHub token), `active` (the workout in
                     progress) and the account credential are not in it; the credential is
                     not in the training state at all (lib/secure.ts).
   * buildCSV()    = the web's history CSV (one row per exercise, a set per column, the gym
                     on the session's own row, spreadsheet formulas neutralised).
   * backupLooksReal / mergeBackup = the web's importJSON check and merge.
   The restore repeats index.html adoptBackup() step by step (see restoreFrom). */
import { createEngine, type Engine, type State } from "@element26/core";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
/* MOVE_FILE_KIND on the web: a whole browser's storage saved at the old address. */
export const MOVE_FILE_KIND = "e26-device-move";

function engineOn(st: State, now: number): Engine {
  const e = createEngine({}, { nowMs: () => now });
  e.setState(clone(st || {}) as State);
  return e;
}

/* index.html profSlug() for the one person on this phone (decision 9): the name, lower case,
   anything else a dash, at most 28 characters, "person" when nothing is left. The web's
   profile name defaults to the account name, or "Me". */
export function slugOf(name?: string | null): string {
  const base = String(name || "Me").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 28);
  return base || "person";
}

/* ------------------------------------------------------------------ saving */
export interface OutFile { name: string; text: string; mime: string; uti: string }
/* The web's exportJSON(): payload() and "element26-<slug>-<YYYY-MM-DD>.json". */
export function backupFile(st: State, who: string | null | undefined, now: number): OutFile {
  const e = engineOn(st, now);
  return { name: "element26-" + slugOf(who) + "-" + e.todayStr() + ".json", text: e.payload(), mime: "application/json", uti: "public.json" };
}
/* The web's buildCSV(). The web only ever writes it to a GitHub repo, as
   ironlog/<slug>/workout-log.csv; a file on the phone is named like the backup. */
export function csvFile(st: State, who: string | null | undefined, now: number): OutFile {
  const e = engineOn(st, now);
  return { name: "element26-" + slugOf(who) + "-workout-log-" + e.todayStr() + ".csv", text: e.buildCSV(), mime: "text/csv", uti: "public.comma-separated-values-text" };
}
/* ONE WORKOUT, OUT (index.html openWorkoutExport / workoutExportText). The backup is every
   workout; this is the one you are looking at, which is what somebody sends to a coach or keeps
   beside a spreadsheet. The text is the engine's workoutExportText, so the file a phone writes and
   the file the web writes are the same file.

   The web offers Copy and Download. A phone has one share sheet that covers both and more (Files,
   Mail, AirDrop, a message), so there is one action here rather than two, and no clipboard
   dependency added for a thing the share sheet already does. */
export interface WorkoutOut { file: OutFile; exercises: number; workingSets: number; lines: number }
export function workoutOut(st: State, now: number, sessId: string): WorkoutOut | null {
  const e = engineOn(st, now);
  const s: Any = ((e.getState() as Any).sessions || []).find((x: Any) => x && x.id === sessId);
  if (!s) return null;
  const text = (e as Any).workoutExportText(s);
  let workingSets = 0;
  try { workingSets = Number((e as Any).workoutExport(s).workout.workingSets) || 0; } catch { workingSets = 0; }
  const day = String(s.date || "").slice(0, 10) || e.todayStr();
  return { file: { name: "element26-workout-" + day + ".json", text, mime: "application/json", uti: "public.json" },
    exercises: Array.isArray(s.entries) ? s.entries.length : 0, workingSets, lines: text.split("\n").length };
}

/* THE RECORDS THAT COULD NOT BE READ (index.html badRecordsReport / exportBadRecords).
   When a set or an exercise arrives in a shape the app cannot read, it is set aside rather than
   dropped, and this is the file that hands those aside records over so somebody can look at them.
   It is deliberately the smallest file in the app: the broken records, what the repair passes did,
   and the names of the movements that WERE readable in the same session, because that is most of
   the context for reading a broken one. No account id or key, no programme, no body log, no
   sessions that were fine, and the session's own note is left out on purpose, so the one thing the
   file promises is that you can send it without having to read it first.

   The report is the engine's. `badRecordsText` and `haveBadRecords` are a JSON.stringify and a
   length in the web, so they are written here rather than extracted; the live session is kept
   beside the training state on the phone, so it is put back in as S.active for the engine. */
export interface BadRecords { file: OutFile; sessions: number; repairs: number }
export function badRecords(st: State, act: Any, now: number): BadRecords | null {
  try {
    const e = createEngine({}, { nowMs: () => now });
    e.setState(clone({ ...((st || {}) as Any), active: act }) as State);
    const r: Any = (e as Any).badRecordsReport();
    const sessions = Array.isArray(r && r.sessions) ? r.sessions.length : 0;
    if (!sessions) return null;
    const text = JSON.stringify(r, null, 1);
    return { file: { name: "element26-setaside-" + e.todayStr() + ".json", text, mime: "application/json", uti: "public.json" },
      sessions, repairs: Array.isArray(r.repairs) ? r.repairs.length : 0 };
  } catch { return null; }
}

/* What would be in the file, for the screen: how many workouts and how many rows. */
export function exportSummary(st: State): { sessions: number; rest: number; skipped: number } {
  const s: Any = st || {};
  return { sessions: Array.isArray(s.sessions) ? s.sessions.length : 0,
    rest: Array.isArray(s.restLog) ? s.restLog.length : 0, skipped: Array.isArray(s.skipLog) ? s.skipLog.length : 0 };
}

/* ------------------------------------------------------------------ reading a file */
export type Read = { ok: true; data: Any } | { ok: false; code: "json" | "move" | "notBackup" | "shape" | "empty"; why: string };
/* index.html importJSON(): not JSON, a device-move file, not a backup (no sessions list and no
   programme). The words are the web's. Two refusals are the phone's own:
   * a move file restores a whole browser (its accounts and profiles); the phone has one
     person and no browser storage, so it says where to open it instead;
   * a workout that is not an object with a list of exercises. The web's migrate() repairs
     those on load (repairStoredSessions); the phone cannot run migrate(), and its screens
     would fail on them, so it refuses the file rather than adopt it broken. */
export function readBackup(text: string): Read {
  if (!String(text || "").trim()) return { ok: false, code: "empty", why: "That file is empty." };
  let d: Any;
  try { d = JSON.parse(text); } catch { return { ok: false, code: "json", why: "That file isn't readable JSON." }; }
  if (d && d.kind === MOVE_FILE_KIND) return { ok: false, code: "move", why: "That file moves a whole browser's data from the old web address. Open it in the web app, in Settings, Your data." };
  if (!createEngine({}).backupLooksReal(d)) return { ok: false, code: "notBackup", why: "That file isn't an Element 26 backup." };
  const bad = (Array.isArray(d.sessions) ? d.sessions : []).filter((s: Any) => !s || typeof s !== "object" || Array.isArray(s)
    || (s.entries !== undefined && !Array.isArray(s.entries))).length;
  if (bad) return { ok: false, code: "shape", why: bad + " workout" + (bad === 1 ? " is" : "s are") + " in a shape this phone can't open. Restore the file in the web app first, then sync." };
  return { ok: true, data: d };
}

export interface Preview {
  sessions: number;
  first: string | null;          // YYYY-MM-DD of the oldest workout in the file
  last: string | null;
  plan: string | null;           // the file's split name, as the Plan tab says it
  version: string | null;        // what made the file (the e26 stamp); null for a file older than the stamp
  exportedAt: number | null;
  have: number;                  // workouts on this phone now
  havePlan: string | null;
}
const dateOf = (s: Any): string | null => (s && typeof s.date === "string" && s.date) ? s.date : null;
export function previewOf(d: Any, current: State, now: number): Preview {
  const list: Any[] = Array.isArray(d && d.sessions) ? d.sessions : [];
  const dates = list.map(dateOf).filter(Boolean).sort() as string[];
  const nameOf = (st: Any): string | null => {
    if (!st || !st.program || typeof st.program !== "object") return null;
    try { return engineOn(st, now).splitName() || null; } catch { return null; }
  };
  const cur: Any = current || {};
  return {
    sessions: list.length, first: dates[0] || null, last: dates[dates.length - 1] || null,
    plan: nameOf(d), version: d && d.e26 && d.e26.version ? String(d.e26.version) : null,
    exportedAt: d && d.e26 && typeof d.e26.exportedAt === "number" ? d.e26.exportedAt : null,
    have: Array.isArray(cur.sessions) ? cur.sessions.length : 0, havePlan: nameOf(cur),
  };
}

/* ------------------------------------------------------------------ restoring */
export type Mode = "merge" | "replace";
export interface Restored { state: State; said: string; added: number; updated: number; total: number }
/* index.html adoptBackup(d, mode), step by step, on a copy:
   replace: a fresh default state keeping only `sync` ("never carried in a file, never lost"),
            then the file merged into it;  merge: the file merged into what is here.
   Then: fresh off, savedAt now, a cycleStart that came in the file is kept (cycleV2), the
   split applied, a missing cycleStart inferred from the newest workout, the cycle's ticks and
   the stall counters rebuilt. The web also runs migrate() and its one-time seeds here; the
   phone cannot copy those (migrate reaches browser storage), exactly as it does not run them
   on a state pulled from the account. The web runs them on the synced state the next time it
   opens. The caller stores the result with AppState.replaceState (which stamps savedAt). */
export function restoreFrom(current: State, file: Any, mode: Mode, now: number): Restored {
  const d = clone(file);
  const cur: Any = clone(current || {});
  const e = createEngine({}, { nowMs: () => now });
  const before = Array.isArray(cur.sessions) ? cur.sessions.length : 0;
  let S: Any;
  let stats: { added: number; updated: number; kept: number };
  if (mode === "replace") {
    e.setState({} as State);
    S = e.defaultState();
    S.sync = cur.sync;
    if (S.sync === undefined) delete S.sync;
    S.sessions = [];
    stats = e.mergeBackup(S, d);
    stats.kept = 0;
  } else {
    S = cur;
    if (!Array.isArray(S.sessions)) S.sessions = [];
    stats = e.mergeBackup(S, d);
  }
  S.fresh = false;
  S.savedAt = now;
  const fileCycle = d.cycleStart != null && d.program;
  if (fileCycle) S.cycleV2 = true;
  e.setState(S);                                       // applySplit(), as the web does next
  if (!fileCycle && (S.sessions || []).length) {
    const newest = S.sessions.reduce((t: number, x: Any) => Math.max(t, x.startedAt || 0), 0);
    if (newest) S.cycleStart = e.inferCycleStart(newest);
  }
  e.recomputeCycle(false);
  try { e.rebuildStalls(); } catch { /* as the web */ }
  const out: Any = e.getState();
  const after = (out.sessions || []).length;
  const said = mode === "replace"
    ? "Restored " + after + " workout" + (after === 1 ? "" : "s")
    : "Brought in " + stats.added + " workout" + (stats.added === 1 ? "" : "s")
      + (stats.updated ? ", updated " + stats.updated : "")
      + ". " + after + " total" + (before ? " (was " + before + ")" : "");
  return { state: out as State, said, added: stats.added, updated: stats.updated, total: after };
}

/* ------------------------------------------------------------------ the safety copy */
/* Kept on the phone before every restore, under its own key (lib/unitbackup.ts does the same
   for a units switch): the whole state as it was, when, and what replaced it. */
export interface SafetyCopy { at: number; mode: Mode; file: string; body: string }
export function safetyOf(current: State, mode: Mode, fileName: string, now: number): SafetyCopy {
  return { at: now, mode, file: fileName, body: JSON.stringify(current || {}) };
}
/* UNDO: the state as it was before the restore. A workout finished on this phone after the
   restore is not thrown away: it is kept, as a units switch's undo keeps one (unitswitch.ts).
   null when the copy is unreadable (nothing is changed then). */
export function undoRestore(current: State, b: SafetyCopy | null): State | null {
  if (!b || typeof b.body !== "string") return null;
  let was: Any;
  try { was = JSON.parse(b.body); } catch { return null; }
  if (!was || typeof was !== "object" || Array.isArray(was)) return null;
  const out: Any = clone(was);
  if (!Array.isArray(out.sessions)) out.sessions = [];
  const have = new Set(out.sessions.map((s: Any) => s && s.id).filter(Boolean));
  const since = ((current as Any) && Array.isArray((current as Any).sessions) ? (current as Any).sessions : [])
    .filter((s: Any) => s && (s.finishedAt || s.startedAt || 0) > b.at && !(s.id && have.has(s.id)));
  if (since.length) {
    out.sessions = out.sessions.concat(clone(since)).sort((x: Any, y: Any) => (x.startedAt || 0) - (y.startedAt || 0));
  }
  return out as State;
}
