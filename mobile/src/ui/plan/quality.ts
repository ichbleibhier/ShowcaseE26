/* A LOOK AT YOUR PLAN (index.html planQualityCardHTML / planVolHTML).
   The web's Program tab has always shown what the check makes of the plan: a bar per muscle with
   the floor marked on it, the muscles that are short lifted to the top, and the findings that are
   not about a muscle's weekly sets as their own rows. The phone showed none of it, so a plan on
   the phone was a list of days and nothing about whether it added up.

   The reading is the engine's. planQuality is the same function the web calls, asked the same
   question through planCheckOpts, so a muscle reads the same on both. Everything here is the
   arrangement: which rows go first, what the sentence above them says, what is folded. */
import { createEngine, type State } from "@element26/core";

type Any = any;

export interface VolRow { g: string; name: string; v: number; mev: number; mrv: number;
  state: string; sym: string; kept: string; pct: number; mark: number }
export interface Finding { k: string; label: string; msg: string }
export interface PlanCheck {
  ok: boolean;
  lead: string;
  under: VolRow[];
  rest: VolRow[];      // the other muscles, behind the fold
  legend: boolean;     // the three-colour key, only under a list that can show three
  fails: Finding[];    // the failures that are not about a muscle's weekly sets
  notes: Finding[];    // the warnings, folded
  error: string;       // non-empty when the check could not read the plan
}

/* the kinds are internal keys; "freq", "pushpull" and "quadham" are not words anybody reads */
const LABEL: Record<string, string> = { freq: "Frequency", high: "A lot", long: "Session length",
  maintenance: "Maintenance", pushpull: "Push / pull", quadham: "Quads / hams", lengthened: "Stretch",
  missing: "Missing", balance: "Balance", budget: "Time", session: "Packed day", under: "Not enough",
  over: "Too much",
  /* index.html's LABEL has no entry for this one, so the web prints the raw key "rpe" as the row
     label. That is a web bug, not a rule worth copying; the phone says RPE. Fix the web the next
     time index.html is touched. */
  rpe: "RPE" };
const lbl = (k: string) => LABEL[k] || k;
export const r1 = (n: number) => Math.round(n * 10) / 10;
export const lm = (v: number) => String(Math.round(v));
/* index.html joinList, for the one sentence that names several movements */
function joinList(a: string[]): string {
  if (a.length <= 1) return a[0] || "";
  if (a.length === 2) return a[0] + " and " + a[1];
  return a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
}

const EMPTY: PlanCheck = { ok: true, lead: "", under: [], rest: [], legend: false, fails: [], notes: [], error: "" };

export function planCheck(st: State, now: number): PlanCheck {
  let e: Any, q: Any;
  try {
    e = createEngine({});
    e.setClock(() => now);
    e.setState(JSON.parse(JSON.stringify(st)));
    if (!e.getState().program) return EMPTY;
    q = e.planQuality(e.getState().program, e.currentSplit(), e.planCheckOpts());
  } catch (err: Any) {
    /* IT USED TO RETURN NOTHING HERE, which is the worst of the three things it could do: the card
       did not appear, nothing said why, and the plan looked unexamined rather than unexaminable. */
    return { ...EMPTY, ok: false, error: (err && err.message) || "it stopped partway" };
  }
  const row = (x: Any): VolRow => {
    const ceiling = Math.max(x.mrv, x.v, 1);
    const kept = String(e.volAckActive(x) || "");
    return { g: String(x.g), name: String(x.name), v: Number(x.v) || 0, mev: Number(x.mev) || 0,
      mrv: Number(x.mrv) || 0, state: kept ? "kept" : String(x.state), sym: String(e.groupSym(x.g) || ""),
      kept, pct: Math.max(2, Math.min(100, (x.v / ceiling) * 100)),
      mark: Math.max(0, Math.min(100, (x.mev / ceiling) * 100)) };
  };
  const vol: VolRow[] = (Array.isArray(q.volume) ? q.volume : []).map(row);
  /* THE HEADLINE COUNTS WHAT IS STILL A QUESTION. A muscle somebody has already said "leave it" to,
     or told the builder to prioritise, is not one of the things this card is asking them to look at. */
  const live = vol.filter((x) => !x.kept);
  const nUnder = live.filter((x) => x.state === "under").length;
  const nOver = live.filter((x) => x.state === "over").length;
  const nKept = vol.length - live.length;
  const fail: Any[] = Array.isArray(q.fail) ? q.fail : [];
  const warn: Any[] = Array.isArray(q.warn) ? q.warn : [];
  const clean = !fail.length && !warn.length;
  const lead = nUnder
    ? (nUnder === 1 ? "One muscle is" : nUnder + " muscles are") + " getting less each week than they need to grow."
    : nOver
      ? (nOver === 1 ? "One muscle is" : nOver + " muscles are") + " getting more than you can recover from."
      : clean
        ? "Every muscle is inside its range, every session inside the caps, nothing unbalanced."
        : nKept
          ? "Every muscle is inside its range, or kept where you put it."
          : "Every muscle is inside its range.";

  /* THE SAME SENTENCE, TWELVE TIMES, IS NOT TWELVE FINDINGS. The volume failures are drawn as bars,
     so what is left as a row is everything that is not about a muscle's weekly sets. */
  const fails: Finding[] = fail.filter((x) => !((x.k === "under" || x.k === "over") && x.muscle))
    .map((x) => ({ k: String(x.k), label: lbl(String(x.k)), msg: String(x.msg || "") }));
  /* the gap list is near-identical lines about different movements, so it reads as one */
  const miss = warn.filter((x) => x.k === "missing" && x.want);
  const notes: Finding[] = [];
  if (miss.length === 1) notes.push({ k: "missing", label: "Missing", msg: String(miss[0].msg || "") });
  else if (miss.length) notes.push({ k: "missing", label: "Missing",
    msg: "Nothing in the week covering " + joinList(miss.map((x) => String(x.want).replace(/^(an?|the) /, ""))) + "." });
  warn.filter((x) => !(x.k === "missing" && x.want))
    .forEach((x) => notes.push({ k: String(x.k), label: lbl(String(x.k)), msg: String(x.msg || "") }));

  /* WHAT IS WRONG FIRST, THE REST BEHIND IT: the short ones are lifted out of body order into their
     own list at the top, and the others keep the order they were in, one tap below. */
  const short = vol.filter((x) => x.state === "under");
  const top = short.length ? short : vol;
  const back = short.length ? vol.filter((x) => short.indexOf(x) < 0) : [];
  return { ok: !!q.ok, lead, under: top, rest: back,
    legend: !top.every((x) => x.state === "under"), fails, notes, error: "" };
}
