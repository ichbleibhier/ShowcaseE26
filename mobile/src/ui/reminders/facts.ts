/* THE FACTS THE SCHEDULE NEEDS, FROM THE PHONE'S STATE AND THE SHARED ENGINE (lane RM).

   schedule.ts is pure; this is where the engine (packages/core, the web's own code) is asked
   which day is up, whether a rest is due, and what the session opens with, for the web's
   reminderText(), sessionNameFor() and reminderHook() (index.html, REMINDERS).

   WHAT THE ENGINE DOES NOT EXPORT YET, and what this does instead (handoff/lanes/RM.md asks for
   the roots; once they are there the `E.reminderText` etc. branches below take over by themselves):
   * reminderHook's load: the web's planLoadFor(). Here: the plan's set loads or its weight, less an
     explicit `barAdd`, with "bar and plates" (the default) meaning no addend. A percentage-of-max
     row, or "plates only" without a stored addend, gets the hook without a load ("Opens with X").
   * findProgramEntry() matches canonical exercise names (aliases); here, case and spacing only.
   * domsRemindFor(): not in the engine at all, and the phone has no soreness check to answer yet,
     so no soreness reminder is computed on the phone (the schedule's rule for it is still ported
     and proved against the web with the web's own list). */
import { createEngine, currentSplit, dayName, rotationOf, type State } from "@element26/core";
import { composeTrainText, localDay, type ReminderFacts, type ReminderText, type TrainDay } from "./schedule";

const DAY_MS = 86400000;
const REBUILD_MAX_DAYS = 42;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const safe = <T,>(f: () => T, d: T): T => { try { return f(); } catch { return d; } };
const key = (n: unknown) => String(n == null ? "" : n).trim().toLowerCase().replace(/\s+/g, " ");

type Eng = ReturnType<typeof createEngine> & Record<string, any>;

function rotation(st: any): string[] {
  return safe(() => rotationOf(currentSplit(st)).rotation, [] as string[]);
}
/* findProgramEntry(name) with no day: the split's days in order, then the finisher; then ⇄ partners */
function findEntry(st: any, name: string): any {
  const k = key(name);
  const prog = st.program || {};
  const wids = rotation(st).concat(["finisher"]);
  for (const w of wids) for (const e of prog[w] || []) if (e && key(e.name) === k) return e;
  for (const w of wids) for (const e of prog[w] || []) if (e && e.alt && key(e.alt.name) === k) return e.alt;
  return null;
}
function barAdd(st: any, en: any): number | null {
  const v = Number(en && en.barAdd);
  if (en && en.barAdd != null && en.barAdd !== "" && isFinite(v) && v >= 0) return v;
  const mode = st.prefs && st.prefs.barMode;
  return mode === "plates" ? null : 0;   // "total" (the default): the bar is in the number
}
const round1 = (n: number) => Math.round(n * 10) / 10;
/* planLoadFor(first), where the phone can work it out; null when it cannot be sure */
function loadOf(st: any, en: any): number | null | "" {
  if (!en || !en.name) return "";
  const sl = Array.isArray(en.setLoads) ? en.setLoads.filter((v: number) => v > 0) : null;
  const add = barAdd(st, en);
  if (sl && sl.length) {
    if (add == null) return null;
    const net = Math.max.apply(null, sl) - add;
    return net > 0 ? round1(net) : "";
  }
  const pct = Number(en.pct);
  if ((isFinite(pct) && pct >= 0.3 && pct <= 1.2) || ((en.weight == null || en.weight === "") && /%/.test(String(en.weightNote || "") + String(en.note || "")))) return null;
  const raw = en.planWeight != null && en.planWeight !== "" ? en.planWeight : en.weight != null && en.weight !== "" ? en.weight : (findEntry(st, en.name) || {}).weight;
  if (raw == null || raw === "") return "";
  const w = parseFloat(raw);
  if (!isFinite(w)) return "";
  if (add == null) return null;
  const net = w - add;
  return net > 0 ? round1(net) : "";
}
function rebuildOf(st: any, en: any, now: number): any {
  if (!en) return null;
  const src = en.rebuild ? en : findEntry(st, en.name);
  const rb = src && src.rebuild;
  if (!rb || !rb.at || rb.from == null) return null;
  if (now - rb.at > REBUILD_MAX_DAYS * DAY_MS) return null;
  const src2 = en.weight != null && en.weight !== "" ? en.weight : en.planWeight != null && en.planWeight !== "" ? en.planWeight
    : src && src !== en ? src.weight : (findEntry(st, en.name) || {}).weight;
  const w = src2 == null || src2 === "" ? null : parseFloat(src2);
  if (w != null && !isNaN(w) && rb.weight != null && Math.abs(w - rb.weight) > 0.01) return null;
  return rb;
}
/* reminderHook(wid, ex) */
function hookOf(st: any, E: Eng, ex: any[], now: number): TrainDay["hook"] {
  const first = ex && ex[0];
  if (!first || !first.name) return null;
  const nm = first.name;
  const fmtLoad = (v: unknown) => E.fmtLoad(v as number);
  const l = safe(() => loadOf(st, first), null);
  const load = l === "" ? null : l;
  const withLoad = load != null ? nm + " at " + fmtLoad(load) : nm;
  const rot = rotation(st);
  if (Array.isArray(st.cycleDone) && rot.length && st.cycleDone.length === rot.length - 1)
    return { title: "Last session of the cycle", why: "Finish this one and the cycle closes. Opens with " + withLoad + "." };
  const byApp = safe(() => {
    const p = findEntry(st, nm);
    const b = p && p.byApp;
    if (b && b.at && now - b.at < 30 * DAY_MS && b.from != null && b.to != null && p.weight != null && parseFloat(p.weight) === parseFloat(b.to)) {
      const up = parseFloat(b.to) > parseFloat(b.from);
      return { title: nm + " is " + (up ? "up to " : "down to ") + fmtLoad(b.to),
        why: (up ? "Raised from " : "Cut from ") + fmtLoad(b.from) + " after your " + E.fmtDateShort(localDay(b.at)) + " grade. "
          + (b.why ? b.why + " " : "") + "First session at the new weight." };
    }
    return null;
  }, null);
  if (byApp) return byApp;
  const rb = safe(() => rebuildOf(st, first, now), null);
  if (rb && rb.from != null && rb.top != null) return { title: withLoad + ", rebuilding", why: "Working back up from " + rb.from + " reps to " + rb.top + " at the new load." };
  return { title: "Opens with " + withLoad, why: null };
}

function dayOf(st: any, E: Eng, forTomorrow: boolean, now: number): TrainDay {
  const rest = safe(() => (forTomorrow ? E.restDueNotToday() : E.isRestToday()), false);
  const rot = rotation(st);
  const wid = (forTomorrow ? rot[typeof st.pointer === "number" ? st.pointer : 0] : safe(() => E.todaysWorkoutId(), undefined)) || null;
  const name = wid ? dayName(st, wid) : null;
  const ex = wid ? safe(() => E.planSlotList(wid).filter((s: any) => !s.fin).map((s: any) => s.src), [] as any[]) : [];
  const hook = rest || !wid ? null : safe(() => hookOf(st, E, ex, now), null);
  return { rest, wid, name, ex, hook };
}

/* Everything schedule.ts needs, at `now`. Reads a copy; the state is never changed. */
export function reminderFacts(state: State, now: number): ReminderFacts {
  const st: any = clone(state || {});
  const E = createEngine({}) as Eng;
  E.setClock(() => now);
  E.setState(st);
  const today = localDay(now);
  const text = (forTomorrow: boolean): ReminderText => {
    if (typeof E.reminderText === "function") return safe(() => E.reminderText(forTomorrow), { title: "Time to train", body: "Ready when you are." });
    return composeTrainText(dayOf(st, E, forTomorrow, now), today);
  };
  const nameFor = (forTomorrow: boolean): string | null => {
    if (typeof E.sessionNameFor === "function") return safe(() => E.sessionNameFor(forTomorrow), null);
    const d = safe(() => dayOf(st, E, forTomorrow, now), null);
    return d && !d.rest ? d.name : null;
  };
  const doms = (day: string, strict: boolean): string[] =>
    typeof E.domsRemindFor === "function" && typeof E.gName === "function"
      ? safe(() => E.domsRemindFor(day, strict).map((m: string) => String(E.gName(m)).toLowerCase()), [] as string[]) : [];
  return {
    trainedToday: (Array.isArray(st.sessions) ? st.sessions : []).some((x: any) => x && x.date === today),
    trainText: { today: text(false), tomorrow: text(true) },
    sessionName: { today: nameFor(false), tomorrow: nameFor(true) },
    doms: {
      checkMin: typeof E.domsCheckMin === "function" ? safe(() => E.domsCheckMin(), 18 * 60) : 18 * 60,
      today: doms(today, true), tomorrow: doms(localDay(now + DAY_MS), false),
    },
  };
}
