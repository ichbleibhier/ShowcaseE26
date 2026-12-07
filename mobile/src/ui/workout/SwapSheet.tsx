/* SWITCH AN EXERCISE MID-SESSION (index.html openSwapModal, then askSwapWhy). Just for today:
   the plan still asks for the original next time. The way back to what the plan asked for
   comes first; then a search of your own movements, or a name as typed. Then why, kept with
   the session (skippable). The switch itself is the web's applySwap (lib/workout.ts). Then the
   web's shortlist from its exercise library (swapChoices().library, the engine's swapOptionsFor),
   each with its gear and cue, before "or pick anything else", as openSwapModal lists it. */
import { useMemo, useState } from "react";
import { Text } from "react-native";
import { Button, Field } from "../kit";
import { TYPE } from "../theme";
import { SWAP_REASONS } from "../../lib/workout";
import { Choice, Sheet } from "./Sheet";

import { SP } from "../tokens";
/* index.html SWAP_GEAR_WORD, the web's words for a movement's gear (a table, not a rule) */
const GEAR_WORD: Record<string, string> = { dumbbell: "dumbbells", barbell: "barbell", bodyweight: "no equipment",
  plate: "a plate", band: "a band", other: "a strap or handle" };
export type SwapLib = { name: string; gear?: string; cue?: string };
const canon = (n: string) => String(n || "").toLowerCase().replace(/\s+/g, " ").trim();
export type SwapWhy = { code: string | null; text: string | null } | null;

export function SwapSheet({ name, planName, filled, back, mine, library = [], onPick, onClose }: {
  name: string; planName: string; filled: number; back: string | null; mine: string[]; library?: SwapLib[];
  onPick: (to: string, why: SwapWhy, isBack: boolean) => void; onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const [to, setTo] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const hits = useMemo(() => {
    const c = canon(q);
    if (c.length < 2) return [];
    const starts = mine.filter((n) => canon(n).startsWith(c)), has = mine.filter((n) => !canon(n).startsWith(c) && canon(n).includes(c));
    return starts.concat(has).slice(0, 14);
  }, [q, mine]);
  if (to) {
    const noteOf = () => (note.trim() ? note.trim().slice(0, 120) : null);
    return (
      <Sheet testID="swap-why" title="Why the switch?" onClose={onClose}
        sub={`Doing ${to} instead. This is kept with the session so the log still makes sense months from now. Skip it if you'd rather not.`}>
        {SWAP_REASONS.map((r) => <Choice key={r.code} testID={`why-${r.code}`} title={r.label} onPress={() => onPick(to, { code: r.code, text: noteOf() }, false)} />)}
        <Field testID="why-note" value={note} onChangeText={setNote} placeholder="anything worth remembering (optional)"
          accessibilityLabel="Anything worth remembering, optional" />
        <Button testID="why-skip" kind="quiet" title="Just switch it" onPress={() => { const t = noteOf(); onPick(to, t ? { code: null, text: t } : null, false); }} />
      </Sheet>);
  }
  return (
    <Sheet testID="swap-sheet" title={`Switch ${name}`} onClose={onClose}
      sub={filled ? `The ${filled} set${filled === 1 ? "" : "s"} you've already logged stay on ${name}. The rest move to whatever you pick.`
        : `Just for today. Your plan still asks for ${planName} next time.`}>
      {/* going back to what the plan asked for needs no reason: it is the reason */}
      {back ? <Choice testID="swap-back" title={`↩ ${back}`} sub="what your plan asked for" onPress={() => onPick(back, null, true)} /> : null}
      {library.map((o) => <Choice key={o.name} testID={`swap-lib-${o.name}`} title={o.name}
        sub={[o.gear ? GEAR_WORD[o.gear] || o.gear : "", o.cue || ""].filter(Boolean).join(" · ") || undefined} onPress={() => setTo(o.name)} />)}
      {back || library.length ? <Text style={[TYPE.caption, { marginVertical: SP.sm }]}>or pick anything else</Text> : null}
      <Field testID="swap-search" value={q} onChangeText={setQ} placeholder="Search your exercises"
        accessibilityLabel="Search your exercises, or type a name of your own" autoCorrect={false} />
      {canon(q).length < 2 ? <Text style={[TYPE.caption, { marginBottom: SP.md }]}>Type two letters to search, or use a name of your own.</Text> : null}
      {hits.map((n) => <Choice key={n} testID={`swap-hit-${n}`} title={n} onPress={() => setTo(n)} />)}
      {canon(q).length >= 2 && !hits.some((n) => canon(n) === canon(q))
        ? <Choice testID="swap-raw" title={`Use “${q.trim().slice(0, 60)}” as typed`} onPress={() => setTo(q.trim().slice(0, 60))} /> : null}
      <Button kind="quiet" title="Never mind" onPress={onClose} />
    </Sheet>
  );
}
