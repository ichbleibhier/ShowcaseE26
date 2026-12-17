/* THE FOUR QUESTIONS TODAY ASKS BELOW THE HERO (lane TODAY): "was this a normal session?", "how long had you been
   training?", a week of the streak, and "want a nudge?". Every rule is the shared engine's (injuryAskDue,
   markInjuryAnswer, notePriorWeeks, seedCalibrationFromHistory, resnapVolHold, experienceWhy, streakNow,
   markStreakWeek); what is here is the plumbing the web does inline in its sheets, copied with the function it
   came from named. State goes in a copy and comes out a copy, for AppState.replaceState. */
import { todayStr, type State } from "@element26/core";
import { withEngine } from "../today/rest";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/* ---- "Was this a normal session?" (index.html openInjuryAsk) ---- */
export interface InjuryAsk { date: string; startedAt: number; dayId: string; say: string }
/* The engine's own question: the newest of the last twelve sessions whose note reads as an injury and has not
   been answered. The engine types it as a boolean; it returns {sess, hit} or null, as the web's does. */
export function injuryAsk(st: State, now: Date): InjuryAsk | null {
  const due: Any = withEngine(st, now, (e) => (e as Any).injuryAskDue()).result;
  if (!due || !due.sess) return null;
  return { date: due.sess.date, startedAt: due.sess.startedAt, dayId: due.sess.workoutId, say: due.hit.say };
}
export const injuryDayName = (st: State, now: Date, id: string): string => withEngine(st, now, (e) => e.dayName(id)).result;
/* The web's markInjuryAnswer(s, marked), run on the engine's copy of that very session. */
export function answerInjury(st: State, now: Date, ask: InjuryAsk, marked: boolean): State {
  return withEngine(st, now, (e) => {
    const s: Any = (e.getState() as Any).sessions.find((x: Any) => x && x.startedAt === ask.startedAt && x.date === ask.date);
    if (s) (e as Any).markInjuryAnswer(s, marked);
  }).state;
}
export const INJURY_YES = "Marked. Nothing will be learned from that one";
export const INJURY_NO = "Kept as a normal session";
/* the web's fmtDate: weekday, month, day */
export const fmtSessionDate = (d: string) => {
  const t = new Date(d + "T12:00:00");
  return isNaN(t.getTime()) ? d : new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" }).format(t);
};

/* ---- "Before this app, how long had you been training?" (index.html priorTrainingAskDue, openPriorTrainingAsk) ---- */
export function priorAskDue(st: State): boolean {
  const s: Any = st || {};
  if (s.priorAsked) return false;
  if (s.priorTrainingWeeks != null) return false;
  return (s.sessions || []).length > 0;   // brand-new users get it in onboarding
}
export const priorChoices = (st: State, now: Date): Array<{ w: number; t: string; d: string }> =>
  withEngine(st, now, (e) => (e as Any).PRIOR_CHOICES).result;
/* An answer. The level moves the moment this is answered, so the seeding runs again against the corrected chain
   rather than the one that assumed a beginner, and a block in progress is re-held (resnapVolHold). */
export function answerPrior(st: State, now: Date, weeks: number): { state: State; level: string } {
  const { state, result } = withEngine(st, now, (e) => {
    const s: Any = e.getState();
    s.priorTrainingWeeks = Math.round(weeks) || 0;
    s.priorAsked = now.getTime();
    delete s.lmCalSeeded;
    try { (e as Any).seedCalibrationFromHistory(); } catch { /* the seeding is best effort, as on the web */ }
    try { (e as Any).resnapVolHold(); } catch { /* so is the re-hold */ }
    return (e as Any).experienceWhy().level as string;
  });
  return { state, level: result };
}
/* DECLINING IS NOT "I HAVE NEVER TRAINED". Left unset, the training age counts only the log, which reads as a
   beginner: the exact reading this question exists to correct. Two years is the middle answer and the one the
   builder already assumes when nobody says (DEFAULT_PRIOR_WEEKS). */
export function declinePrior(st: State, now: Date): State {
  return withEngine(st, now, (e) => {
    (e.getState() as Any).priorAsked = now.getTime();
    e.notePriorWeeks((e as Any).DEFAULT_PRIOR_WEEKS);
  }).state;
}
export const priorToast = (level: string) => "Targets updated for " + level + " training age";

/* ---- a week of the streak (index.html streakChipHTML, streakStripHTML, openStreakWeek) ---- */
export const STREAK_WORD: Record<string, string> = { hit: "on target", frozen: "paused", graced: "covered by a grace week", miss: "under target", live: "this week" };
export const STREAK_WORD_CAP: Record<string, string> = { hit: "On target", frozen: "Paused", graced: "Covered by a grace week", miss: "Under target", live: "This week" };
/* the web shows twelve weeks (STREAK_WEEKS_SHOWN), a constant the engine does not expose */
export const STREAK_SHOWN = 12;
export interface StreakWeek { key: string; state: string; sessions: number; planned: number; sets: number; plannedSets: number; deload: boolean; why?: string; day: number; title: string }
export interface StreakView {
  current: number; best: number; grace: number; nextGraceIn: number | null; weeks: StreakWeek[];
  chip: boolean;                      // the web shows the chip only when there is something to say, never a zero
  marks: Record<string, string>;
}
export function streakView(st: State, now: Date): StreakView | null {
  let r: Any;
  try { r = withEngine(st, now, (e) => ({ st: e.streakNow(), marks: { ...(e.streakMarks() as Any) }, short: (d: string) => e.fmtDateShort(d) })).result; } catch { return null; }
  const s = r.st;
  if (!s || !Array.isArray(s.weeks) || !s.weeks.length) return null;
  const live = s.weeks[s.weeks.length - 1];
  const chip = !(s.current < 2 && !(live && live.state === "live" && s.current >= 1));
  const weeks: StreakWeek[] = s.weeks.slice(-STREAK_SHOWN).map((w: Any) => ({
    key: w.key, state: w.state || "live", sessions: w.sessions, planned: w.planned, sets: w.sets, plannedSets: w.plannedSets,
    deload: !!w.deload, why: w.why, day: new Date(w.key + "T12:00:00").getDate(), title: r.short(w.key),
  }));
  return { current: s.current, best: s.best, grace: s.grace, nextGraceIn: s.nextGraceIn, weeks, chip, marks: r.marks };
}
export const streakChipText = (v: StreakView) => v.current + " week" + (v.current === 1 ? "" : "s") + " on target" + (v.grace ? " +" + v.grace : "");
export function streakSummary(v: StreakView): string {
  return (v.current >= 1
    ? v.current + " week" + (v.current === 1 ? "" : "s") + " on target" + (v.best > v.current ? ", with " + v.best + " your longest run" : ", your longest run yet") + "."
    : "Nothing on the board yet. One week at a time.")
    + (v.grace ? " You have " + v.grace + " grace week" + (v.grace === 1 ? "" : "s") + " banked, spent automatically on a week that comes up short." : "")
    + (v.nextGraceIn && v.current >= 1 ? " Another is earned in " + v.nextGraceIn + " more week" + (v.nextGraceIn === 1 ? "" : "s") + " on target." : "");
}
export function weekSay(w: StreakWeek): string {
  return (STREAK_WORD_CAP[w.state] || "This week") + ". " + w.sessions + " session" + (w.sessions === 1 ? "" : "s") + " logged against "
    + w.planned + " the plan asks for, and " + w.sets + " working sets against about " + w.plannedSets + "."
    + (w.deload ? " This was a deload week, so it counts as on target whatever the numbers say." : "");
}
/* markStreakWeek(key, kind): "ill" and "away" are marks, anything else clears. The engine drops its cached streak. */
export function markWeek(st: State, now: Date, key: string, kind: "ill" | "away" | null): State {
  return withEngine(st, now, (e) => (e as Any).markStreakWeek(key, kind)).state;
}

/* ---- "Want a nudge?" (index.html pushAskDue, openPushSheet) ---- */
/* The web asks only when the answer can work: signed in with a plan, not already on, never refused for good, not
   asked today, and the platform able to show them. "Not today" lasts a day rather than settling anything. */
export const pushAskDue = (o: { hasPlan: boolean; on: boolean; never: boolean; asked: string | null; blocked: boolean }, now: Date) =>
  o.hasPlan && !o.on && !o.never && !o.blocked && o.asked !== todayStr(now);
export const PUSH_TITLE = "Want a nudge?";
export const PUSH_BODY = "Element 26 can tell you which session is up, remind you to start the sleep clock at night, and ask how you slept in the morning. Three notifications at most, each one switchable on its own, and nothing else is ever sent.";
