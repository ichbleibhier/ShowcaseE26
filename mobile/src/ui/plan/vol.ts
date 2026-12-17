/* THE VOLUME FIX AND THE VOLUME ADJUSTER, AS NUMBERS AND WRITES (index.html openVolFix, openVolAdjust,
   volChoicesHTML, volAdjTotals).

   Every rule here is the shared engine's: which movements train a muscle (volEntriesFor), which one can
   give up a set at the least cost (volCutRanked, volCutEffect), what that cost reads as (volEffectSay),
   whether being over is a problem or a reading (volOverSignal), whether somebody already said "leave it"
   (volAckActive, volAckSet), and the plan log row (logPlanChange). What the web does inline in the two
   sheets and the engine has no name for is copied from the web: the arithmetic of the offered cut and add,
   the words of the choices, the spread loop and the adjuster's apply. They are written here as functions of
   (state, now) so the sheets can be proved without a screen, and every write returns the new state for
   AppState.replaceState rather than touching the one it was handed. */
import { type State } from "@element26/core";
import { withEngine } from "../today/rest";
import { r1, lm } from "./quality";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/* one movement that trains the muscle, as the adjuster lists it */
export interface VolEntry { key: string; wid: string; ei: number; name: string; day: string; f: number; sets: number }
/* one row of "What would you like to do?" */
export interface VolChoice { id: "cut" | "cutdeep" | "spread" | "pick" | "leave" | "add" | "ex"; title: string; sub: string; primary: boolean }
/* a word on the bar's scale, `at` as a percent from the left, or pinned to either end */
export interface ScaleWord { text: string; at: number | "start" | "end"; warn?: boolean }
export interface VolFix {
  g: string; name: string; sym: string; state: string; v: number; mev: number; mrv: number; top: number;
  kept: string; keptV: number;
  /* the bar: the filled part, the overflow past the ceiling, the ticks, the words under it */
  fillPct: number; overFrom: number; overTo: number; ticks: { at: number; aim?: boolean }[]; scale: ScaleWord[];
  /* **bold** markers in the sentences; the screen splits on them */
  say: string;
  choices: VolChoice[];
  rows: { k: string; v: string }[];
  science: string;
}
export interface Done { state: State; said: string; ok: boolean }

/* the engine's reading of the plan, or null when the check cannot read it (index.html openVolFix returns) */
function qualityOf(e: Any): Any {
  try { return e.planQuality(e.getState().program, e.currentSplit(), e.planCheckOpts()); } catch { return null; }
}

/* everything openVolFix works out before it draws, by the web's own arithmetic, kept with the live
   references the writes below need (they must change the entries of the engine's own copy) */
function facts(e: Any, g: string): Any {
  const q = qualityOf(e);
  if (!q) return null;
  const x = (q.volume || []).find((v: Any) => v.g === g);
  if (!x) return null;
  const cands: Any[] = e.volEntriesFor(g);
  const best = cands[0];
  /* TO CUT, THE MOVEMENT WITH THE LEAST TO LOSE, not the one with the most of it (volCutRanked). */
  const ranked: Any[] = e.volCutRanked(g, q.volume, 1);
  const pick = ranked[0] || null;
  const fat = pick ? pick.c : null;
  const aim = Math.max(x.mev, Math.min(x.top, x.mrv));
  /* CUT WHAT IS NEEDED, NOT WHAT WOULD BE TIDIEST: being under the ceiling is the fix; going on down to
     the middle of the range is its own offer. */
  const cutBy = Math.max(1, Math.ceil(x.v - x.mrv + 0.05));
  const deepBy = Math.max(0, Math.ceil(x.v - aim - 0.05));
  const toFloor = Math.max(1, Math.ceil(x.mev - x.v - 0.05));
  /* WHAT THIS ONE BUTTON CAN ACTUALLY DO: a movement cannot go below one set or below what its slot is for. */
  const fatNow = fat ? fat.sets : 0;
  const fatFloor = fat ? Math.max(1, e.buildMinSets(fat.e)) : 0;
  const canCut = fat ? Math.max(0, Math.min(cutBy, fatNow - fatFloor)) : 0;
  const canCutDeep = fat ? Math.max(0, Math.min(deepBy, fatNow - fatFloor)) : 0;
  const cutEff = fat && canCut > 0 ? e.volCutEffect(fat, g, q.volume, canCut) : null;
  /* The same honesty on the way up: one movement cannot go past the cap. */
  const bestNow = best ? best.sets : 0;
  const canAdd = best ? Math.max(0, Math.min(toFloor, e.MAX_SETS_PER_EXERCISE_GEN - bestNow)) : 0;
  return { q, x, cands, best, pick, fat, aim, cutBy, deepBy, toFloor, canCut, canCutDeep, cutEff, canAdd };
}

const sets = (n: number) => `${n} set${n === 1 ? "" : "s"}`;

/* index.html volChoicesHTML: the one-tap answer first, under it the other ways somebody might go */
function choicesOf(e: Any, g: string, f: Any): VolChoice[] {
  const { x, best, fat, canCut, canAdd, toFloor, cutEff, pick, canCutDeep } = f;
  const rows: VolChoice[] = [];
  const spread = f.cands.filter((c: Any) => c.sets > 0).length;
  const add = (id: VolChoice["id"], title: string, sub: string, primary = false) => rows.push({ id, title, sub, primary });
  const MAX = e.MAX_SETS_PER_EXERCISE_GEN;
  if (x.state === "over") {
    if (fat && canCut > 0) {
      const cost = cutEff ? e.volEffectSay(cutEff, g) : "";
      const tier = pick ? pick.tier : null;
      add("cut", `Take ${sets(canCut)} off ${fat.e.name}`,
        (cost || `On ${e.widName(fat.wid)}.`) + ` \u00b7 ${e.widName(fat.wid)}`
        + (tier === 0 ? ". This movement is for this muscle, so nothing else changes much." : "")
        + (canCut < x.v - x.mrv ? " It cannot give up the whole cut on its own." : ""), true);
      /* AND WHEN THE ONLY CUTS LEFT TAKE SOMETHING ELSE'S MAIN WORK, say it. */
      if (tier === 3) add("pick", "Every cut here costs another muscle",
        "Nothing trains this muscle on its own in your plan. Whatever comes off takes main work for something else with it. Open them and decide yourself.");
    }
    /* Every movement is already at its own minimum: said plainly rather than left as the absence of a button. */
    if (!fat && f.cands.length > 0) add("pick", "Every movement is already at its minimum",
      "Nothing can be trimmed further. Open them and take one out instead.", true);
    /* THE SECOND DECISION, KEPT SEPARATE FROM THE FIRST. */
    if (fat && canCutDeep > canCut) add("cutdeep", "Go further, to the middle of your range",
      `${sets(canCutDeep)} off ${fat.e.name} instead, down to about ${lm(x.top)}, where each further set still pays for itself.`);
    if (spread > 1 && canCut > 0) add("spread", "Spread the cut across every movement",
      "A set at a time, off whatever costs the least elsewhere, until it is under the ceiling.");
    if (canCut > 0) add("pick", "Choose where it comes off",
      "Every movement that trains this muscle, with the weekly total as you change it.");
    add("leave", "Leave it as it is", "You may be pushing this on purpose. Nothing is changed.");
  } else if (x.state === "under") {
    if (best && canAdd > 0) add("add", `Add ${sets(canAdd)} to ${best.e.name}`,
      `On ${e.widName(best.wid)}, where it already does the most for this muscle.`
      + (canAdd < toFloor ? ` That is as far as one movement goes: ${MAX} sets is its cap.` : ""), true);
    /* "Add a different exercise" opens the day's exercise editor, which this sheet cannot reach on its
       own: it is offered only where the screen can take the person there (see VolSheets onAddExercise). */
    add("ex", best && canAdd > 0 ? "Add a different exercise" : "Add an exercise for this",
      best && canAdd === 0
        ? `Everything training it is already at ${MAX} sets. Another movement is the only way up.`
        : "Nothing in the plan trains it enough; a new movement is the honest fix.",
      !(best && canAdd > 0));
    if (spread > 1) add("spread", "Spread the sets across every movement", "A set at a time, onto whatever is furthest from its own cap.");
    if (spread) add("pick", "Choose where they go", "Every movement that trains this muscle, with the weekly total as you change it.");
    add("leave", "Leave it as it is", "A muscle can be held at maintenance on purpose. Nothing is changed.");
  } else if (spread) {
    add("pick", "Change it anyway", "Every movement that trains this muscle, with the weekly total as you change it.");
  }
  return rows;
}

/* THE SHEET BEHIND A BAR (index.html openVolFix). null when the plan cannot be read or the muscle is not in it. */
export function volFix(st: State, now: number, g: string): VolFix | null {
  return withEngine(st, new Date(now), (e: Any): VolFix | null => {
    const f = facts(e, g);
    if (!f) return null;
    const { x } = f;
    /* THE BAR, DRAWN HONESTLY WHEN YOU ARE PAST THE END OF IT: the track is the useful range and anything
       past the ceiling is overflow in its own colour. */
    const span = Math.max(x.mrv, x.v, 1);
    const pctOf = (n: number) => Math.max(0, Math.min(100, (n / span) * 100));
    /* WHETHER THE TARGET'S WORD FITS, measured in characters rather than guessed (web: CH_PCT). */
    const CH = 2;
    const roomFor = (text: string, at: number) => at > pctOf(x.mev) + ("Minimum".length + 3) * CH
      && at < 100 - ("Ceiling".length + 3) * CH - (text.length / 2) * CH;
    const showAim = x.top > 0 && x.top < span && roomFor("18 TARGET", pctOf(x.top));
    const overPart = Math.max(0, x.v - x.mrv);
    const scale: ScaleWord[] = [{ text: "0", at: "start" }, { text: `${lm(x.mev)} MINIMUM`, at: pctOf(x.mev) }];
    if (showAim) scale.push({ text: `${lm(x.top)} TARGET`, at: pctOf(x.top) });
    const ceilWord = lm(x.mrv) + ((overPart <= 0 || roomFor("24 CEILING", pctOf(x.mrv))) ? " CEILING" : "");
    scale.push({ text: ceilWord, at: x.v > x.mrv ? pctOf(x.mrv) : "end" });
    if (overPart > 0) scale.push({ text: `${r1(x.v)} NOW`, at: "end", warn: true });
    const ticks: VolFix["ticks"] = [];
    if (x.mev > 0) ticks.push({ at: pctOf(x.mev) });
    if (x.top > 0 && x.top < span) ticks.push({ at: pctOf(x.top), aim: true });
    if (x.mrv > 0 && x.mrv < span) ticks.push({ at: pctOf(x.mrv) });

    /* IS BEING OVER THE CEILING A PROBLEM, OR JUST A READING? Only the body saying so makes it a failure. */
    const signal = e.volOverSignal(g);
    const kept = String(e.volAckActive(x) || "");
    const { aim, toFloor, cutBy } = f;
    const say = x.state === "under"
      ? `**Add ${sets(toFloor)} a week** to clear the minimum of ${lm(x.mev)}.`
        + (aim > x.mev + 0.05 ? ` Work up to **${lm(aim)}** over the block and it is doing as much as it usefully can.` : "")
      : x.state === "over"
        ? (signal
          ? `**Cut ${sets(cutBy)} a week**, to about ${r1(x.v - cutBy)}, back under the ceiling of ${lm(x.mrv)}. Your last cycle says **${signal}**, which is the body saying this volume is costing more than it returns.`
          : `**High: watch how it recovers.** Past about ${lm(x.mrv)} sets a week, extra sets usually cost more recovery than they return. This ceiling is an estimate for your training age. Your own recovery decides the real one. Nothing in your last cycle says this volume is hurting you, so this is worth watching rather than fixing. Cutting ${sets(cutBy)} would bring it under.`)
        : "This is the range to be in. Nothing needs doing.";

    const RIR: number[] = e.MESO_RIR;
    return {
      g, name: String(x.name), sym: String(e.groupSym(g) || ""), state: String(x.state), v: x.v, mev: x.mev, mrv: x.mrv, top: x.top,
      kept, keptV: kept === "priority" ? 0 : r1((e.volAckGet(g) || {}).v || x.v),
      fillPct: pctOf(Math.min(x.v, x.mrv)), overFrom: pctOf(x.mrv), overTo: pctOf(x.v), ticks, scale, say,
      choices: choicesOf(e, g, f),
      rows: [
        { k: "Minimum, to grow at all", v: lm(x.mev) },
        { k: "Target, the useful middle", v: lm(x.top) },
        { k: "Ceiling, past which it costs more than it returns", v: lm(x.mrv) },
        { k: "Spread over", v: "2 or more days" },
        { k: "Reps", v: "5 to 30, most in 6 to 12" },
        { k: "How close to failure", v: `${RIR[0]} reps left, down to ${RIR[RIR.length - 1]} by the end of the block` },
      ],
      /* the web's paragraph, with its dash made a comma and its glossary link made the plain word */
      science: `More sets grow more muscle, but the gain per set shrinks as you climb, and past MRV the extra sets usually cost more recovery than they return, about ${lm(x.mrv)} for ${String(x.name).toLowerCase()} at your training age. That figure is an estimate scaled off published tables, not a measurement of you: your own recovery decides the real one, and this app watches your cycles for it. Start a block near ${lm(x.mev)} and let it climb a set a week; the useful work is in the middle, not at the top.`,
    };
  }).result;
}

/* ---- the one-tap writes ---- */

/* index.html volCutOne. `deep` is "Go further"; otherwise the cut that clears the ceiling. */
export function volCut(st: State, now: number, g: string, deep = false): Done {
  const r = withEngine(st, new Date(now), (e: Any) => {
    const f = facts(e, g);
    /* only an over muscle is ever offered a cut, so only an over muscle is cut */
    if (!f || !f.fat || f.x.state !== "over") return { ok: false, said: "" };
    const fat = f.fat;
    const by = deep ? f.canCutDeep : f.canCut;
    const ent = (e.getState().program[fat.wid] || [])[fat.ei];
    if (!ent) return { ok: false, said: "" };
    const was = parseInt(ent.sets, 10) || 0;
    const floor = Math.max(1, e.buildMinSets(ent));
    const next = Math.max(floor, was - (by || f.canCut));
    if (next === was) return { ok: false, said: `${ent.name} is already at its minimum. Take the sets off another movement` };
    /* The side effect goes in the plan history too: "Sets 4 to 2" six weeks later does not say why a
       muscle you were not thinking about moved with it. */
    const cost = e.volEffectSay(e.volCutEffect(fat, g, f.q.volume, was - next), g);
    ent.sets = next;
    if (Array.isArray(ent.rpes)) ent.rpes = ent.rpes.slice(0, next);
    e.logPlanChange("sets", fat.wid, ent.name, ["Sets " + was + " \u2192 " + next + (cost ? " (" + cost + ")" : "")],
      { note: "Cut from the plan check: " + e.GROUPS[g].name.toLowerCase() + " was over its ceiling." });
    return { ok: true, said: `${sets(was - next)} off ${ent.name}` + (cost ? " \u00b7 " + cost : "") };
  });
  return { state: r.state, ok: r.result.ok, said: r.result.said };
}

/* index.html volAddOne */
export function volAdd(st: State, now: number, g: string): Done {
  const r = withEngine(st, new Date(now), (e: Any) => {
    const f = facts(e, g);
    if (!f || !f.best || f.x.state !== "under") return { ok: false, said: "" };
    const ent = (e.getState().program[f.best.wid] || [])[f.best.ei];
    if (!ent) return { ok: false, said: "" };
    const was = parseInt(ent.sets, 10) || 0;
    const MAX = e.MAX_SETS_PER_EXERCISE_GEN;
    const next = Math.min(MAX, was + f.canAdd);
    if (next === was) return { ok: false, said: `${ent.name} is already at ${MAX} sets. Add a movement instead` };
    ent.sets = next;
    if (Array.isArray(ent.rpes)) while (ent.rpes.length < next) ent.rpes.push(ent.rpes[ent.rpes.length - 1]);
    e.logPlanChange("sets", f.best.wid, ent.name, ["Sets " + was + " \u2192 " + next],
      { note: "Added from the plan check, for " + e.GROUPS[g].name.toLowerCase() + "." });
    return { ok: true, said: `${sets(next - was)} added to ${ent.name}` };
  });
  return { state: r.state, ok: r.result.ok, said: r.result.said };
}

/* index.html volSpread (inside openVolFix): a set at a time, off (or onto) whatever has most to spare,
   until the muscle is back inside its range. */
export function volSpread(st: State, now: number, g: string, state: string): Done {
  const r = withEngine(st, new Date(now), (e: Any) => {
    const MAX = e.MAX_SETS_PER_EXERCISE_GEN;
    let moved = 0, guard = 0;
    const changes: string[] = [];
    while (guard++ < 60) {
      const q2 = qualityOf(e);
      if (!q2) break;
      const v2 = (q2.volume || []).find((z: Any) => z.g === g);
      if (!v2) break;
      if (state === "over" && v2.state !== "over") break;
      if (state === "under" && v2.v + 0.05 >= v2.mev) break;
      const cands = e.volEntriesFor(g).map((c: Any) => ({ c, n: parseInt(c.e.sets, 10) || 0 }));
      if (state === "over") {
        /* STRICTER THAN THE RANKING, ON PURPOSE: the spread takes many steps without asking, so it may not
           take one that costs anything. Any step with a side effect is simply not available here. */
        const order = e.volCutRanked(g, q2.volume, 1).filter((z: Any) => !z.eff.belowTarget && !z.eff.belowFloor && !z.eff.ownMainHurt);
        const take = order[0];
        if (!take) break;
        const n = parseInt(take.c.e.sets, 10) || 0;
        const cost = e.volEffectSay(e.volCutEffect(take.c, g, q2.volume, 1), g);
        take.c.e.sets = n - 1;
        if (Array.isArray(take.c.e.rpes)) take.c.e.rpes = take.c.e.rpes.slice(0, n - 1);
        changes.push(take.c.e.name + " " + n + " \u2192 " + (n - 1) + (cost ? " (" + cost + ")" : ""));
      } else {
        const hit = cands.filter((z: Any) => z.n < MAX).sort((p: Any, q3: Any) => p.n - q3.n)[0];
        if (!hit) break;
        hit.c.e.sets = hit.n + 1;
        if (Array.isArray(hit.c.e.rpes) && hit.c.e.rpes.length === hit.n) hit.c.e.rpes.push(hit.c.e.rpes[hit.c.e.rpes.length - 1]);
        changes.push(hit.c.e.name + " " + hit.n + " \u2192 " + (hit.n + 1));
      }
      moved++;
    }
    if (!moved) return { ok: false, said: state === "over"
      ? "Every cut left would take another muscle under its target. Set them yourself instead"
      : "Nothing left to move. Set them yourself instead" };
    e.logPlanChange("sets", null, e.GROUPS[g].name, changes, { note: "Spread across every movement from the plan check." });
    /* The toast names what else moved, for the same reason the button did. */
    const said = changes.map((c) => { const m = c.match(/\(([^)]+)\)$/); return m ? m[1] : ""; }).filter(Boolean);
    /* AND IT SAYS WHEN IT STOPPED SHORT: reporting that as a finished job would be a lie somebody only
       finds out about on the card afterwards. */
    const q3 = qualityOf(e);
    const v3 = q3 && (q3.volume || []).find((z: Any) => z.g === g);
    const short = !!(v3 && state === "over" && v3.state === "over");
    /* the web says "off" either way; going up, "onto" is the true word */
    return { ok: true, said: `${sets(moved)} ${state === "over" ? "off" : "onto"} ${e.GROUPS[g].name.toLowerCase()}`
      + (said.length ? " \u00b7 " + said[said.length - 1] : "")
      + (short ? ". Still over: every further cut would cost another muscle" : "") };
  });
  return { state: r.state, ok: r.result.ok, said: r.result.said };
}

/* "Leave it as it is" and its undo (volAckSet, volAckClear) */
export function volLeave(st: State, now: number, g: string): Done {
  const r = withEngine(st, new Date(now), (e: Any) => {
    const q = qualityOf(e);
    const x = q && (q.volume || []).find((v: Any) => v.g === g);
    if (!x) return { ok: false, said: "" };
    e.volAckSet(g, x);
    return { ok: true, said: "Kept on purpose: " + e.GROUPS[g].name.toLowerCase() + " will not be flagged while it stays about here" };
  });
  return { state: r.state, ok: r.result.ok, said: r.result.said };
}
export function volUnleave(st: State, now: number, g: string): Done {
  return { state: withEngine(st, new Date(now), (e: Any) => e.volAckClear(g)).state, ok: true, said: "" };
}

/* index.html volAddExercise: the day whose week gives this muscle the least, where the new movement goes */
export function volAddExerciseDay(st: State, now: number, g: string): string | null {
  return withEngine(st, new Date(now), (e: Any) => {
    const prog = e.getState().program || {};
    const counts = Object.keys(prog).filter((wid) => Array.isArray(prog[wid])).map((wid) => ({ wid,
      n: prog[wid].reduce((t: number, en: Any) => t + e.muscleFrac(en.name, g) * (parseInt(en.sets, 10) || 0), 0) }));
    counts.sort((a, b) => a.n - b.n);
    return counts[0] ? counts[0].wid : null;
  }).result;
}

/* ---------------------------------------------------------------------------------- the adjuster */

export interface VolAdjust {
  g: string; name: string; entries: VolEntry[];
  mev: number; mrv: number; was: number;
  max: number;           // one movement's cap, from the engine
}
/* index.html openVolAdjust: every movement that trains the muscle, with the sets it has now. null when none does. */
export function volAdjust(st: State, now: number, g: string): VolAdjust | null {
  return withEngine(st, new Date(now), (e: Any): VolAdjust | null => {
    const list: Any[] = e.volEntriesFor(g);
    if (!list.length) return null;
    const q = qualityOf(e);
    const x = q && (q.volume || []).find((v: Any) => v.g === g);
    if (!x) return null;
    return {
      g, name: String(x.name), mev: x.mev, mrv: x.mrv, was: x.v, max: e.MAX_SETS_PER_EXERCISE_GEN,
      entries: list.map((c) => ({ key: c.wid + "|" + c.ei, wid: c.wid, ei: c.ei, name: String(c.e.name), day: String(e.widName(c.wid)), f: c.f, sets: c.sets })),
    };
  }).result;
}
/* index.html volAdjTotals: the muscle's week as it WOULD be, every other movement untouched, these at the
   numbers on screen. Every movement that trains the muscle is in the list, so the sum over it is the week. */
export function volAdjTotal(a: VolAdjust, want: Record<string, number>): { v: number; state: "under" | "over" | "ok" } {
  let v = 0;
  a.entries.forEach((c) => { v += c.f * (want[c.key] == null ? c.sets : want[c.key]); });
  const state = v + 0.05 < a.mev ? "under" : v > a.mrv + 0.05 ? "over" : "ok";
  return { v, state };
}
/* the adjuster's Apply. Nothing is written until here; a movement taken to zero is removed from its day. */
export function volApplyAdjust(st: State, now: number, g: string, want: Record<string, number>): Done {
  const r = withEngine(st, new Date(now), (e: Any) => {
    const prog = e.getState().program;
    const changes: string[] = [];
    /* Highest index first, so splicing one out cannot shift the index of another. */
    const edits = Object.keys(want).map((k) => { const [wid, ei] = k.split("|"); return { wid, ei: parseInt(ei, 10), n: want[k] }; })
      .sort((p, q) => q.ei - p.ei);
    edits.forEach((ed) => {
      const ent = (prog[ed.wid] || [])[ed.ei];
      if (!ent) return;
      const was = parseInt(ent.sets, 10) || 0;
      if (ed.n === was) return;
      if (ed.n === 0) {
        /* A pair that loses a member stops being a pair. */
        const list2 = prog[ed.wid] || [];
        const bfr = list2[ed.ei - 1], aft = list2[ed.ei + 1];
        if (ent.supersetEnd && bfr && bfr.superset && !bfr.supersetEnd) delete bfr.superset;
        else if (ent.superset && !ent.supersetEnd && aft && aft.supersetEnd) { delete aft.superset; delete aft.supersetEnd; }
        list2.splice(ed.ei, 1);
        changes.push(ent.name + " removed from " + e.widName(ed.wid));
        return;
      }
      ent.sets = ed.n;
      if (Array.isArray(ent.rpes)) {
        if (ent.rpes.length > ed.n) ent.rpes = ent.rpes.slice(0, ed.n);
        while (ent.rpes.length < ed.n) ent.rpes.push(ent.rpes[ent.rpes.length - 1]);
      }
      changes.push(ent.name + " " + was + " \u2192 " + ed.n + " sets on " + e.widName(ed.wid));
    });
    if (!changes.length) return { ok: false, said: "" };
    e.logPlanChange("sets", null, e.GROUPS[g].name, changes, { note: "Set by you from the plan check." });
    return { ok: true, said: changes.length + " change" + (changes.length === 1 ? "" : "s") + " applied" };
  });
  return { state: r.state, ok: r.result.ok, said: r.result.said };
}
