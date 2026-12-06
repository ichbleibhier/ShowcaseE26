/* THE FIRST RUN ON THE PHONE (lane G): the rules, no screens.

   The web's first run for somebody with no plan (index.html): account, then "Pounds or
   kilos?" (viewAccount "units", trainPrefs().units), then the importer's opening screen
   (aiHeroHTML) and its "Build me a plan" (openBuildPage): eight questions
   (BUILD_QUESTIONS, buildStepHTML), the preview with its choice (buildPreviewHTML), and
   "Use this plan" (adoptBuiltPlan). The plan itself is the engine's: buildPlan and
   adoptBuiltPlan run in packages/core's generated engine, which is index.html's own code.
   This file only holds the answers the way the web's bindBuildPage holds them.

   Everything is pure: state in, new state out, the input never touched. The engine runs on
   a copy, on the clock given. tests/specs/onboardparity.mjs runs THIS file against the web
   app driven through its own screens, and compares the state. */
import { createEngine, DEFAULT_SPLIT, type State } from "@element26/core";
import W from "./words.json";

type Any = any;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

export const WORDS = W;
export type Question = "goal" | "eat" | "age" | "days" | "minutes" | "gear" | "focus" | "you";
export const QUESTIONS = W.questions as Question[];

/* index.html BUILD_DEFAULTS */
export interface Answers {
  goal: string; days: number; minutes: number; gear: string; level: string | null; eat: string | null;
  trainingWeeks: number | null; priority: string[]; protect: string[]; sex: string | null; bodyweight: number | null;
}
export function freshAnswers(): Answers { return clone(W.defaults) as Answers; }

/* The engine on a copy of the state and a fixed clock; its save/sync/render are no-ops
   (the caller stores the result). */
function withEngine<R>(st: State, now: number, fn: (e: ReturnType<typeof createEngine>) => R): { state: State; result: R } {
  const copy: Any = clone(st || {});
  if (!Array.isArray(copy.sessions)) copy.sessions = [];
  const engine = createEngine({}, { nowMs: () => now });
  engine.setState(copy);
  const result = fn(engine);
  return { state: engine.getState(), result };
}

/* THE STATE THE BUILDER WORKS ON. A new web profile is never empty: defaultState() gives it
   the starter programme (defaultProgram(): buildProgram(DEFAULT_SPLIT, "full",
   "intermediate")), and buildPlan reads it (the volume the Body tab would measure today feeds
   the targets). The phone starts with no programme, so the builder is handed the web's
   starter, made by the engine's own buildProgram through switchSplit on a scratch copy (only
   its programme is kept). defaultProgram is not an engine root yet (handoff/lanes/G.md);
   onboardparity checks this is the web's defaultProgram() exactly. Nothing else changes. */
export function workState(st: State, now: number): State {
  const s: Any = clone(st || {});
  if (s.program && Object.keys(s.program).length) return s;
  const scratch = withEngine({ sessions: [], setup: { gear: "full", level: "intermediate" } } as Any, now, (e) => e.switchSplit(DEFAULT_SPLIT)).state as Any;
  /* the web's key order: the days, then the finisher */
  const prog: Any = {};
  Object.keys(scratch.program).filter((k) => k !== "finisher").forEach((k) => { prog[k] = scratch.program[k]; });
  prog.finisher = scratch.program.finisher || [];
  s.program = prog;
  return s;
}

/* "Pounds or kilos?" (index.html data-unitpick: trainPrefs().units = pick). With nothing
   logged there is nothing to convert, so the web just sets it, and so does this. */
export function setUnits(st: State, units: "lb" | "kg"): State {
  const next: Any = clone(st || {});
  next.prefs = Object.assign({}, next.prefs || {}, { units });
  return next;
}
export const unitsOf = (st: State): "lb" | "kg" => ((st as Any).prefs && (st as Any).prefs.units === "kg" ? "kg" : "lb");

/* One tap on an option (index.html bindBuildPage, data-buildset). Returns the new answers,
   and the web's toast when it refuses (a third priority muscle). */
export function pick(a: Answers, key: keyof Answers, value: string | number): { answers: Answers; said: string | null } {
  const next = clone(a);
  const v = String(value);
  if (key === "priority") {
    const i = next.priority.indexOf(v);
    if (i > -1) next.priority.splice(i, 1);
    else if (next.priority.length < 2) next.priority.push(v);
    else return { answers: a, said: "Two is the limit. Pushing everything at once means nothing gets extra" };
  } else if (key === "protect") {
    const i = next.protect.indexOf(v);
    if (i > -1) next.protect.splice(i, 1); else next.protect.push(v);
  } else if (key === "days" || key === "minutes" || key === "trainingWeeks") {
    (next as Any)[key] = parseInt(v, 10);
  } else {
    (next as Any)[key] = v;
  }
  return { answers: next, said: null };
}
/* The bodyweight box (index.html bindBuildPage step()): read on Next and Back, not on Skip. */
export function withBodyweight(a: Answers, text: string): Answers {
  const v = parseFloat(text);
  return { ...a, bodyweight: isFinite(v) && v > 0 ? v : null };
}

export interface Built { program: Any; split: Any; meso: Any; report: Any }
/* The preview's question, once offered, stays on the screen (index.html buildPreviewHTML:
   BUILD_UI.choiceOf). */
export type Choice = "keep" | "longer" | "day";
export interface Preview { built: Built; choice: Choice; choiceOf: Any | null; work: State }

/* The last question answered: build (index.html data-buildnext past the end). `work` is the
   state the builds ran on: the web builds on its live state, and buildPlan leaves a trace in
   it (an empty profile, from buildTargets), so the plan is adopted from the same state. */
export function build(work: State, a: Answers, now: number): Preview {
  const r = withEngine(work, now, (e) => e.buildPlan(a));
  const built = r.result as Built;
  return { built, choice: "keep", choiceOf: built.report && built.report.choice ? built.report.choice : null, work: r.state };
}
/* One of the three answers to the preview's question rebuilds the plan (data-buildchoice). */
export function choose(p: Preview, a: Answers, v: Choice, now: number): Preview {
  const ch = p.choiceOf || (p.built && p.built.report && p.built.report.choice);
  if (!ch) return { ...p, choice: v };
  const ask: Any = Object.assign({}, a);
  if (v === "longer") ask.minutes = ch.need;
  else if (v === "day") ask.days = Math.min(6, (ch.days || a.days) + 1);
  try {
    const r = withEngine(p.work, now, (e) => e.buildPlan(ask));
    const built = r.result as Built;
    return { built, choice: v, choiceOf: p.choiceOf || (built.report && built.report.choice) || null, work: r.state };
  } catch {
    return { ...p, choice: v };
  }
}
/* "Use this plan" (index.html adoptBuiltPlan): the plan, the split, the block, the profile
   from the answers, the cycle started today at day one. null when it is not a built plan. */
export function adopt(p: Preview, now: number): State | null {
  const r = withEngine(p.work, now, (e) => e.adoptBuiltPlan(p.built));
  return r.result ? r.state : null;
}

/* The same, onto the state as it is when "Use this plan" is tapped (normally the state the
   builds started from). The builder's work state is rebuilt from it, keeping the trace the
   builds left in it, so a change that landed meanwhile (a sync) is not thrown away. */
export function adoptOnto(current: State, p: Preview, now: number): State | null {
  const w: Any = workState(current, now);
  const was: Any = p.work;
  /* what the builds added (an empty profile, the empty S.quiet / S.declined lists the
     engine's readers create, as the web's do on its live state) */
  Object.keys(was).forEach((k) => { if (w[k] === undefined || w[k] === null) w[k] = clone(was[k]); });
  return adopt({ ...p, work: w }, now);
}

/* ---- the preview's words (index.html buildPreviewHTML) ---- */
const r1 = (n: number) => Math.round(n * 10) / 10;
export function dayMinutesOf(p: Preview, wid: string): { sets: number; mins: number | null } {
  const q = (p.built.report && p.built.report.quality) || {};
  const m = (q.minutes || []).find((x: Any) => x.wid === wid) || {};
  const list = p.built.program[wid] || [];
  return { sets: m.sets || list.reduce((t: number, e: Any) => t + (parseInt(e.sets, 10) || 0), 0), mins: m.mins == null ? null : m.mins };
}
export interface VolRow { id: string; name: string; now: number; low: number; high: number; priority: boolean; under: boolean; over: boolean }
export function volumeRows(p: Preview): VolRow[] {
  const rep = p.built.report || {};
  return W.groups.map((g) => {
    const v = (rep.weekly || {})[g.id] || 0;
    const t = (rep.targets || {})[g.id] || {};
    const top = t.top || t.mav || 0;
    return { id: g.id, name: g.name, now: r1(v), low: r1(t.mev || 0), high: r1(top),
      priority: (rep.priority || []).indexOf(g.id) > -1, under: v + 0.05 < (t.mev || 0), over: v > top + 0.05 };
  });
}
/* The engine's notes are the web's sentences; their dashes become full stops on the phone
   (the app's copy rule, D-021), as the cycle review's do. */
export const undash = (t: unknown): string => String(t == null ? "" : t)
  .replace(/\s*[\u2014]\s*([a-z])/g, (_m, c: string) => ". " + c.toUpperCase())
  .replace(/\s*[\u2014]\s*/g, ". ");
export function summary(p: Preview): { fails: Any[]; warns: number; title: string; notes: string[] } {
  const q = (p.built.report && p.built.report.quality) || { fail: [], warn: [] };
  const sp = p.built.split || {};
  return { fails: (q.fail || []).map((f: Any) => ({ ...f, msg: undash(f.msg) })), warns: (q.warn || []).length,
    title: sp.name + ", " + sp.tag, notes: ((p.built.report || {}).notes || []).slice(0, 6).map(undash) };
}
export interface ChoiceWords { head: string; priority: string | null; lead: string; need: string | null;
  options: { v: Choice; title: string; sub: string }[] }
/* The question the time budget raises, in the web's words. One change: the web's dash in
   the "Keep" answer is a full stop here (the app's copy rule, D-021). */
export function choiceWords(p: Preview): ChoiceWords | null {
  const ch = p.choiceOf || (p.built.report && p.built.report.choice);
  if (!ch) return null;
  const names: string[] = (ch.muscles || []).map((m: Any) => String(m.name).toLowerCase());
  const said = names.length ? names.slice(0, 5).join(", ") + (names.length > 5 ? " and " + (names.length - 5) + " more" : "") : "";
  const pri: Any[] = ch.priority || [];
  const one = pri.length === 1;
  const priority = pri.length
    ? `${pri.map((x) => x.name).join(" and ")} ${one ? "is" : "are"} what you asked to push, and ${one ? "it is" : "they are"} getting ${pri.map((x) => String(x.now)).join(" and ")} sets a week against a target of ${pri.map((x) => String(x.want)).join(" and ")}. There is not enough time in ${ch.budget} minutes ${ch.days === 1 ? "" : "× " + ch.days + " days "}for the target. Change the time, not the priority.`
    : null;
  const lead = (ch.over || []).length
    ? "Even at its shortest, " + (ch.over.length === 1 ? "one day" : ch.over.length + " days") + " of this plan runs past the " + ch.budget + " minutes you have."
    : "To fit " + ch.budget + " minutes a session, " + said + " " + (names.length === 1 ? "is" : "are") + " on maintenance volume rather than growth volume.";
  const need = ch.need > ch.budget ? "Keeping every muscle at its growth floor would need about " + ch.need + " minutes a session." : null;
  const options: ChoiceWords["options"] = [{ v: "keep", title: "Keep " + ch.budget + " minutes",
    sub: names.length
      ? "Growth is slower for " + said + ". Maintenance volume still holds the muscle you have and still adds to it, just slowly. A session you finish beats one you skip."
      : "The sessions stay the length you asked for." }];
  if (ch.need > ch.budget) options.push({ v: "longer", title: "Make sessions " + ch.need + " minutes",
    sub: "Everything stays at its growth floor. " + (ch.need - ch.budget) + " minutes more per session, " + ((ch.need - ch.budget) * ch.days) + " more a week." });
  if (ch.days < 6) options.push({ v: "day", title: "Add a training day",
    sub: "Rebuild on " + (ch.days + 1) + " days a week at " + ch.budget + " minutes. The same week's work, spread thinner, which is usually the best of the three if the day exists." });
  return { head: "This plan needs a decision from you", priority, lead, need, options };
}
