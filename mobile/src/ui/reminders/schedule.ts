/* WHICH REMINDERS ARE DUE, AND WHEN (lane RM; owner decision #7: on the phone only, no server push).

   A port of the web's plannedReminders() (index.html, REMINDERS) and the helpers it reads:
   nextAtMinute, wakeSamples, medianOf, typicalSleepH, predictedWake, sleepNeedH, fmtMinOfDay,
   reminderVariant and the two lists of closing lines, and the composition half of reminderText.
   tests/specs/reminderparity.mjs runs this file against the real web page on the same state and
   clock and requires the same answer.

   PURE. No engine, no React, no notifications: the facts that need the engine (which day is up,
   its exercises, whether a soreness check is due) come in as `ReminderFacts`, built by facts.ts on
   the phone and by the web's own functions in the parity spec. Every "now" is the `now` passed in.

   ONE DIFFERENCE, ON PURPOSE. The web also posts the rest clock as a reminder ("rest"), because a
   browser tab cannot keep a timer alive. The phone already schedules that one itself
   (ui/workout/restAlarm.ts), so it is not computed here and this lane never touches it.
   Loadable by Node with its types stripped: erasable TypeScript only. */

export interface ReminderText { title: string; body: string }
export interface Reminder { kind: ReminderKind; at: number; title: string; body: string }
export type ReminderKind = "train" | "bed" | "wake" | "sore" | "sore2";
export const REMINDER_KINDS: ReminderKind[] = ["train", "bed", "wake", "sore", "sore2"];

/* The three switches, stored where the web keeps them (S.remindAt, S.remindBed, S.remindWake). */
export interface ReminderPrefs { remindAt?: string | null; remindBed?: boolean | null; remindWake?: boolean | null }

/* What the schedule needs that only the engine knows. */
export interface ReminderFacts {
  trainedToday: boolean;                                  // a session dated today is in the log
  trainText: { today: ReminderText; tomorrow: ReminderText };   // reminderText(false) / reminderText(true)
  sessionName: { today: string | null; tomorrow: string | null }; // sessionNameFor(false) / (true)
  /* the soreness check: its hour, and the muscles (already lower-case words) due today (strict) and tomorrow */
  doms: { checkMin: number; today: string[]; tomorrow: string[] };
}

export const DAY_MS = 86400000;
export const REMINDER_RETRY_MINUTES = 60;
const WAKE_LOOKBACK = 21;
const WAKE_MIN_SAMPLES = 3;
const WAKE_EARLIEST = 3 * 60, WAKE_LATEST = 13 * 60;
const SLEEP_NEED_DEFAULT = 8;

export const REMINDER_CLOSERS = [
  "Ready when you are.",
  "The card is already built.",
  "Everything is set up and waiting.",
  "Nothing to decide. It's all written down.",
  "Open it and the first set is there.",
  "Your numbers from last time are on the card.",
  "It will take as long as it takes.",
];
export const REST_CLOSERS = [
  "Tap to mark the rest and keep the cycle straight.",
  "Mark the rest so the cycle stays honest.",
  "A rest only counts once it is written down.",
  "Log the rest and the cycle carries on.",
];

/* ---- small things, exactly as the web writes them ---- */
export const localDay = (ms: number): string => {
  const d = new Date(ms), p = (n: number) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
};
export const r1 = (n: number) => Math.round(n * 10) / 10;
export function fmtHours(h: number): string {
  const m = Math.round(h * 60);
  return Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m";
}
export const fmtClockShort = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
export function fmtMinOfDay(min: number, now: number): string {
  const d = new Date(now); d.setHours(Math.floor(min / 60), min % 60, 0, 0);
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}
const HM = /^(\d{1,2}):(\d{2})$/;
/* "18:30" -> minutes past midnight, clamped like the web (23:59 at most); null if it is not a time */
export function minOfHm(v: unknown): number | null {
  const m = HM.exec(String(v == null ? "" : v));
  return m ? Math.min(23, +m[1]) * 60 + Math.min(59, +m[2]) : null;
}
/* The next time today or tomorrow that the clock reads `min`, at least a minute after notBefore. */
export function nextAtMinute(min: number, now: number, notBefore?: number): number {
  const n = new Date(now);
  const at = new Date(n.getFullYear(), n.getMonth(), n.getDate(), Math.floor(min / 60), min % 60, 0, 0);
  const floor = (notBefore || now) + 60000;
  while (at.getTime() <= floor) at.setDate(at.getDate() + 1);
  return at.getTime();
}
export function medianOf(a: number[]): number | null {
  const v = a.slice().sort((x, y) => x - y), n = v.length;
  if (!n) return null;
  return n % 2 ? v[(n - 1) / 2] : Math.round((v[n / 2 - 1] + v[n / 2]) / 2);
}
/* Same date and same seed, same line: stable all day, different tomorrow. */
export function reminderVariant(list: string[], seed: string, today: string): string {
  const key = String(today) + "|" + String(seed || "");
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return list[h % list.length];
}

/* ---- sleep and waking, from the state alone ---- */
export function sleepNeedH(st: any): number {
  const v = parseFloat(st && st.sleepTarget);
  return v > 0 ? v : SLEEP_NEED_DEFAULT;
}
export function wakeSamples(st: any): { min: number; dur: number }[] {
  const ci = (st && st.checkins) || {};
  const out: { min: number; dur: number }[] = [];
  Object.keys(ci).sort().slice(-WAKE_LOOKBACK).forEach((d) => {
    const c = ci[d];
    if (!c || !c.wokeAt) return;
    if (c.approx) return;                       // a remembered time is not a sample
    const t = new Date(c.wokeAt);
    if (!isFinite(t.getTime())) return;
    const min = t.getHours() * 60 + t.getMinutes();
    if (min < WAKE_EARLIEST || min > WAKE_LATEST) return;
    out.push({ min, dur: parseFloat(c.sleep) || 0 });
  });
  return out;
}
export function typicalSleepH(st: any): number {
  const d = wakeSamples(st).map((x) => x.dur).filter((v) => v >= 3 && v <= 14);
  if (d.length >= WAKE_MIN_SAMPLES) return (medianOf(d.map((v) => Math.round(v * 60))) as number) / 60;
  return sleepNeedH(st);
}
export interface Wake { min: number; why: string; n: number }
export function predictedWake(st: any): Wake | null {
  const wm = HM.exec(String((st && st.wakeTime) || ""));
  if (wm && +wm[1] < 24 && +wm[2] < 60) return { min: +wm[1] * 60 + +wm[2], why: "the wake time you set", n: 0 };
  const s = wakeSamples(st);
  if (s.length < WAKE_MIN_SAMPLES) return null;
  return { min: medianOf(s.map((x) => x.min)) as number, why: "the last " + s.length + " mornings you logged", n: s.length };
}

/* ---- the training sentence (reminderText), once the engine has said what the day is ---- */
export interface TrainDay {
  rest: boolean;                 // a rest is due (today, or tomorrow for tomorrow's sentence)
  wid: string | null;            // the session's id
  name: string | null;           // its name (dayMeta(wid).name)
  ex: { sets?: unknown }[];      // the session's movements, finishers left out
  hook: { title: string; why: string | null } | null;   // reminderHook(wid, ex)
}
export function composeTrainText(day: TrainDay, today: string): ReminderText {
  const name = day.name || "Your next session";
  if (day.rest) return { title: "Rest day. Nothing to log", body: name + " is next. " + reminderVariant(REST_CLOSERS, day.wid || "rest", today) };
  if (!day.wid) return { title: "Time to train", body: "Ready when you are." };
  const ex = day.ex;
  /* the web adds `e.sets || 0` as it finds it (a number, or a string that concatenates) */
  const sets = ex.reduce((n: any, e: any) => n + (e.sets || 0), 0);
  const shape = ex.length ? name + " · " + ex.length + " exercises, " + sets + " sets." : "";
  const closer = reminderVariant(REMINDER_CLOSERS, day.wid, today);
  const hook = day.hook;
  if (!hook) return { title: name, body: (shape ? shape + " " : "") + closer };
  const why = hook.why ? (shape ? shape + " " : "") + hook.why : shape;
  return { title: hook.title, body: why || closer };
}

/* ---- every reminder, computed together (plannedReminders, without the rest clock) ---- */
export function plannedReminders(st: any, prefs: ReminderPrefs, facts: ReminderFacts, now: number): Reminder[] {
  const out: Reminder[] = [];
  const today = localDay(now);
  const sameDate = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();
  const plusDay = (ms: number) => { const d = new Date(ms); d.setDate(d.getDate() + 1); return d.getTime(); };

  if (prefs.remindAt) {
    const min = minOfHm(prefs.remindAt);
    if (min != null) {
      const at = nextAtMinute(min, now);
      /* a day already trained is skipped: nothing is waiting */
      const sameDay = sameDate(at, now);
      const t = (!sameDay || facts.trainedToday) ? facts.trainText.tomorrow : facts.trainText.today;
      out.push({ kind: "train", at: facts.trainedToday && sameDay ? plusDay(at) : at, title: t.title, body: t.body });
    }
  }

  const p = (st && st.prefs && typeof st.prefs === "object") ? st.prefs : { sleepTime: "22:30", sleepPrompt: true };
  if (prefs.remindBed && p.sleepPrompt !== false) {
    const min = minOfHm(p.sleepTime || "22:30");
    if (min != null) {
      let at = nextAtMinute(min, now);
      /* tonight's question already answered (the clock is running, or "not yet"): tomorrow */
      const settled = !!(st.sleepPend && st.sleepPend.startedAt) || st.sleepAsked === today;
      if (settled && sameDate(at, now)) at = plusDay(at);
      const need = sleepNeedH(st);
      const wake = predictedWake(st);
      let title = "Turning in? It's " + fmtMinOfDay(min, now);
      if (need > 0 && wake) {
        const by = ((wake.min - Math.round(need * 60)) % 1440 + 1440) % 1440;
        title = "Asleep by " + fmtMinOfDay(by, now) + " for your " + r1(need) + " h";
      }
      const tmr = facts.sessionName.tomorrow ? " Tomorrow is " + facts.sessionName.tomorrow + "." : "";
      out.push({ kind: "bed", at, title,
        body: "Tap to start the clock. It measures the night instead of asking you to remember it in the morning." + tmr });
    }
  }

  if (prefs.remindWake && p.sleepPrompt !== false) {
    const w = predictedWake(st);
    if (w) {
      let at = nextAtMinute(w.min, now);
      const started: number | null = st.sleepPend && st.sleepPend.startedAt ? st.sleepPend.startedAt : null;
      /* a late night moves the morning, only ever later */
      if (started) {
        const fromBed = started + typicalSleepH(st) * 3600e3;
        if (fromBed > at && fromBed < at + 6 * 3600e3) at = fromBed;
      }
      const slept = started ? Math.max(0, (at - started) / 3600e3) : null;
      const todayBit = facts.sessionName.today ? " " + facts.sessionName.today + " today." : " Nothing to log today.";
      out.push({ kind: "wake", at,
        title: slept != null ? "Looks like " + fmtHours(slept) + " last night" : "Just woken up?",
        body: started
          ? "Phone down at " + fmtClockShort(started) + ". Tap to confirm you're up and the night goes on the record." + todayBit
          : "Tap and it takes now as the time you got up, so tonight has something to compare against." + todayBit });
    }
  }

  /* the rest-day soreness check, today if its hour is still ahead, else tomorrow; one follow-up */
  {
    const tmr = localDay(now + DAY_MS);
    const atOf = (day: string) => { const d = new Date(day + "T00:00:00"); d.setMinutes(facts.doms.checkMin); return d.getTime(); };
    let day: string | null = null;
    if (atOf(today) > now + 60000 && facts.doms.today.length) day = today;
    else if (facts.doms.tomorrow.length) day = tmr;
    const ms = day === today ? facts.doms.today : day ? facts.doms.tomorrow : [];
    if (day && ms.length) {
      const title = "How sore is your " + joinList(ms.slice(0, 3)) + "?";
      const body = "It is " + (ms.length === 1 ? "a day" : "the day") + " after your recovery window, which is when soreness peaks if it is going to. One tap each.";
      out.push({ kind: "sore", at: atOf(day), title, body });
      out.push({ kind: "sore2", at: atOf(day) + REMINDER_RETRY_MINUTES * 60000, title: "Still worth a tap", body });
    }
  }
  return out;
}
export function joinList(arr: string[]): string {
  if (arr.length <= 1) return arr.join("");
  if (arr.length === 2) return arr[0] + " and " + arr[1];
  return arr.slice(0, -1).join(", ") + ", and " + arr[arr.length - 1];
}

/* iOS keeps at most 64 pending local notifications per app and silently drops the rest. The rest
   alarm's one counts against it, so ours take what is left, soonest first. */
export const IOS_PENDING_LIMIT = 64;
export function capToLimit(items: Reminder[], others: number, limit = IOS_PENDING_LIMIT): Reminder[] {
  const room = Math.max(0, limit - Math.max(0, others));
  return items.slice().sort((a, b) => a.at - b.at).slice(0, room);
}
