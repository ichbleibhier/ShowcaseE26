/* WHAT TODAY ASKS FOR, BESIDES THE WORKOUT (lane FG): the rest-day soreness check and the weigh-in line.
   The web's soreDueHTML / weighDueHTML and their taps (index.html "THE HOUR THE REST-DAY CHECK IS ASKED AT"
   and the [data-sdue] / #soreDueSkip / #weighDue handlers). Every rule is the shared engine's: which muscles
   are due, the hour it opens, the first answer setting that hour, what an answer and a skip write, and when a
   weigh-in is due. Nothing here decides a rule; it runs the engine on a copy and hands the copy back. */
import { createEngine, type State } from "@element26/core";
import { withEngine } from "./rest";

export interface SoreDue { g: string; name: string }
export interface WeighDue { kind: "weight" | "tape"; when: string; line: string }
export interface TodayDue {
  sore: SoreDue[];           // muscles at the end of their recovery window today (empty before the hour)
  soreFirst: boolean;        // no hour learned yet: the first answer sets it
  weigh: WeighDue | null;    // a weigh-in (or tape) that is due; the very first is offered on Body, not here
}
export const SORE_WORDS: string[] = (() => { try { return createEngine({}).SORE_WORDS.slice(); } catch { return ["none", "a little", "sore", "very sore"]; } })();

const safe = <T,>(f: () => T, d: T): T => { try { return f(); } catch { return d; } };

export function todayDue(st: State, now: Date): TodayDue {
  const { result } = withEngine(st, now, (e) => {
    const due: string[] = safe(() => e.domsDueToday(), []);
    const open = due.length ? safe(() => e.domsCheckOpen(), false) : false;
    const sore = open ? due.map((g) => ({ g, name: safe(() => e.gName(g), g) })) : [];
    const first = !(e.getState() as any).domsCheckTime;
    let weigh: WeighDue | null = null;
    if (safe(() => e.tracksWeight(), false)) {
      const d = safe(() => e.bodyLogDue("weight"), null);
      const t = safe(() => e.bodyLogDue("tape"), null);
      const use = d && d.due ? d : t && t.due ? t : null;
      if (use && !use.first) {
        weigh = { kind: use.kind, when: use.over > 0 ? safe(() => e.rbDays(use.over), use.over + " days") + " overdue" : "due today",
          line: safe(() => e.bodyDueLine(use), "") };
      }
    }
    return { sore, first, weigh };
  });
  return { sore: result.sore, soreFirst: result.first, weigh: result.weigh };
}

/* one tap: the answer, tagged as the rest-day peak reading; the first answer sets the hour */
export function answerSore(st: State, now: Date, g: string, v: number): { state: State; learned: string | null; say: string } {
  const { state, result } = withEngine(st, now, (e) => {
    e.soreWrite(g, v, e.SORE_BY_PEAK);
    const learned = e.domsCheckTimeLearn();
    return { learned, name: safe(() => e.gName(g), g) };
  });
  const say = result.learned
    ? "Saved. From now on this check comes around " + hm12(result.learned) + ", so the readings compare"
    : result.name + ": " + (SORE_WORDS[v] || "");
  return { state, learned: result.learned, say };
}

/* "Not now": recorded as waved away, so it is not asked again today */
export function skipSore(st: State, now: Date): State {
  return withEngine(st, now, (e) => { e.soreSkipMark(safe(() => e.domsDueToday(), [])); }).state;
}

function hm12(hm: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hm);
  if (!m) return hm;
  const h = +m[1], mi = m[2];
  return ((h % 12) || 12) + (mi === "00" ? "" : ":" + mi) + (h < 12 ? " am" : " pm");
}
