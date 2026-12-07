/* ONE SET OF A ONE-LIMB MOVEMENT: A LEFT/RIGHT PAIR (index.html pairOpenHTML / pairSummaryHTML).

   The pair is one set. Each side has its own load, reps and effort; the tick is the pair's,
   and it waits for both sides (reps, and an effort where RPE is tracked), saying what is
   missing in the web's words. The second side aims at the first side's reps and takes its
   load until something else is typed (the web's pre-fill). "Swap sides" moves the numbers
   for a set logged on the wrong side. A finished pair folds to one line, as on the web. */
import { Pressable, Text, TextInput, View } from "react-native";
import * as buzz from "../../lib/haptics";
import { C, FONT, T } from "../theme";
import { joinLabel, useLargeText } from "../a11y";
import type { PairFacts, Side, SideSet } from "../../lib/workout";
import type { SetRx } from "../../lib/coach";

import { FS, NUM, R, SP } from "../tokens";
const cell = { ...NUM, fontFamily: FONT, fontSize: FS.strong, color: C.text, backgroundColor: C.card2, borderRadius: R.sm, paddingVertical: SP.md,
  paddingHorizontal: SP.xs, textAlign: "center", minWidth: 44, minHeight: 44, flex: 1 } as const;
const cellStacked = { ...cell, flex: 0, alignSelf: "stretch", textAlign: "left", paddingHorizontal: SP.md } as const;
export const sideWord = (sd: Side) => (sd === "L" ? "left" : "right");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/* "Left first, then right", or "Left only" for the weaker side's extra set */
export function sideOrderWords(want: Side[]): string {
  if (want.length < 2) return cap(sideWord(want[0] || "L")) + " only";
  return cap(sideWord(want[0])) + " first, then " + sideWord(want[1]);
}

export interface PairSetProps {
  name: string; ei: number; si: number; unit: string; want: Side[]; sides: Partial<Record<Side, SideSet>>;
  facts: PairFacts; rx?: SetRx; rpeOn: boolean; live: boolean; label?: string;
  onSide: (sd: Side, patch: Partial<SideSet>) => void; onTick: () => void; onSwap: () => void;
}
export function PairSet({ name, ei, si, unit, want, sides, facts, rx, rpeOn, live, label, onSide, onTick, onSwap }: PairSetProps) {
  const large = useLargeText();
  const n = si + 1, unitWord = unit === "kg" ? "kilograms" : "pounds";
  const idx = label ?? String(n);
  const done = facts.allDone;
  const tick = (
    <Pressable testID={`pd-${ei}-${si}`} accessibilityRole="checkbox" accessibilityState={{ checked: done }}
      accessibilityLabel={`${name} set ${n} done, both sides`} accessibilityHint={done ? undefined : facts.ready ? undefined : "Needs both sides logged first"}
      hitSlop={8} onPress={() => { if (!done && facts.ready) buzz.success(); else buzz.tap(); onTick(); }}
      style={{ width: 44, height: 44, borderRadius: R.pill, alignItems: "center", justifyContent: "center",
        backgroundColor: done ? C.ok : C.card2, borderWidth: 1, borderColor: done ? C.ok : facts.ready ? C.text : C.line }}>
      <Text style={{ color: C.text, fontSize: FS.strong }}>{done ? "✓" : ""}</Text>
    </Pressable>);
  const first = want[0] ? sides[want[0]] : undefined;
  const sideLine = (sd: Side, k: number) => {
    const v = sides[sd] || ({ weight: "", reps: "", rpe: "" } as SideSet);
    const word = sideWord(sd);
    /* the second side aims at the first side's reps (index.html setRowHTML pairFirst) */
    const aim = k > 0 && first && String(first.reps || "").trim() ? String(first.reps) : rx?.reps ?? undefined;
    const st = large ? cellStacked : cell;
    const load = <TextInput testID={`sw-${ei}-${si}-${sd}`} style={st} keyboardType="decimal-pad" value={v.weight ?? ""}
      accessibilityLabel={`${name} set ${n} ${word}, load in ${unitWord}`} onChangeText={(x) => onSide(sd, { weight: x.replace(",", ".") })} />;
    const reps = <TextInput testID={`sr-${ei}-${si}-${sd}`} style={st} keyboardType="number-pad" value={v.reps ?? ""}
      accessibilityLabel={`${name} set ${n} ${word}, reps`} accessibilityHint={aim ? `Target ${aim}` : undefined}
      placeholder={aim} placeholderTextColor={C.faint} onChangeText={(x) => onSide(sd, { reps: x.replace(/[^0-9]/g, "") })} />;
    const rpe = rpeOn ? <TextInput testID={`sp-${ei}-${si}-${sd}`} style={st} keyboardType="decimal-pad" value={v.rpe ?? ""}
      accessibilityLabel={`${name} set ${n} ${word}, effort, RPE`} placeholder={rx?.rpe ?? undefined} placeholderTextColor={C.faint}
      onChangeText={(x) => onSide(sd, { rpe: x.replace(",", ".") })} /> : null;
    const chip = <Text accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[T.label, { width: 24, textAlign: "center", color: sd === "L" ? C.text : C.dim }]}>{sd}</Text>;
    return large ? (
      <View key={sd} testID={`side-${ei}-${si}-${sd}`} style={{ marginTop: SP.sm }}>
        <Text style={T.label}>{cap(word)}</Text>{load}{reps}{rpe}
      </View>
    ) : (
      <View key={sd} testID={`side-${ei}-${si}-${sd}`} style={{ flexDirection: "row", alignItems: "center", gap: SP.sm, marginTop: SP.sm }}>
        {chip}{load}{reps}{rpe}
      </View>
    );
  };
  /* a finished pair folds to its summary line; tapping the tick opens it again */
  if (done) {
    const sum = facts.per.map((p) => `${p.sd} ${p.reps || "–"}${p.rpe ? " @" + p.rpe : ""}`).join("  ");
    const load = facts.sharedLoad ?? facts.per.map((p) => p.weight || "–").join("/");
    return (
      <View testID={`pair-${ei}-${si}`} style={{ flexDirection: "row", alignItems: "center", gap: SP.sm, marginBottom: SP.sm }}>
        <Text style={[T.body, { width: 24, color: C.faint }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{idx}</Text>
        <Text testID={`pairsum-${ei}-${si}`} style={[T.body, { flex: 1, color: C.dim }]}
          accessibilityLabel={joinLabel([`Set ${n}`, load ? `${load} ${unitWord}` : "", ...facts.per.map((p) => `${sideWord(p.sd)} ${p.reps} reps${p.rpe ? ", RPE " + p.rpe : ""}`), "done"])}>
          {load ? `${load} ${unit} · ` : ""}{sum}
        </Text>
        {tick}
      </View>);
  }
  return (
    <View testID={`pair-${ei}-${si}`} style={{ marginBottom: SP.md, borderLeftWidth: live ? 2 : 0, borderColor: C.warn, paddingLeft: live ? 8 : 0 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: SP.sm, flexWrap: "wrap" }}>
        <Text style={[T.body, { color: C.faint }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{idx}</Text>
        <Text style={[T.small, { flex: 1, minWidth: 120 }]}>{sideOrderWords(want)}</Text>
        {want.length > 1 ? (
          <Pressable testID={`pswap-${ei}-${si}`} accessibilityRole="button" accessibilityLabel={`Swap left and right for set ${n}`}
            accessibilityHint="For a set logged on the wrong side" onPress={onSwap} hitSlop={4}
            style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: SP.sm }}>
            <Text style={T.small}>⇄ Swap sides</Text>
          </Pressable>) : null}
        {tick}
      </View>
      {want.map(sideLine)}
      {live && !facts.ready ? <Text testID={`pneed-${ei}-${si}`} style={[T.small, { marginTop: SP.xs }]}>Needs {facts.missing.join(", ")}</Text> : null}
    </View>
  );
}
