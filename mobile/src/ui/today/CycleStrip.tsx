/* The cycle strip on Today: one plate per slot of the split's layout (P1 B1 L1 rest …), the
   one you are on ringed, finished ones ticked, and a line under it saying how far through
   the cycle you are. Read only, as the web's strip is for a scheduled plan. */
import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { State } from "@element26/core";
import { cycleOf, plateLabel } from "./cycle";
import { GlassCard, ProgressTrack } from "../kit";
import { C, ELEV, GLASS, SEM, TYPE } from "../theme";
import { Rise } from "../rb1/motion";

import { HIT, R, SP } from "../tokens";
export function CycleStrip({ state, now }: { state: State; now?: Date }) {
  const c = cycleOf(state, now);
  if (!c) return null;
  const days = c.plates.filter((p) => p.kind === "day");
  const doneDays = days.filter((p) => p.done).length;
  return (
    <Rise index={5}>
      <GlassCard blur={false}>
        <Text accessibilityRole="header" style={[TYPE.caption, { marginBottom: SP.md }]}>Your cycle</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} testID="cycle-strip" accessibilityLabel="The training cycle">
          <View style={{ flexDirection: "row", gap: SP.sm }}>
            {c.plates.map((p) => (
              <View key={p.slot} testID={"plate-" + p.slot} accessible accessibilityLabel={plateLabel(p)}
                style={[s.plate, p.kind === "rest" && s.rest, p.done && s.done, p.past && !p.done && s.past, p.current && s.cur]}>
                {/* the glass tint is a layer behind the text, so the plate itself keeps a plain ground (and no opacity) */}
                {!p.current && p.kind !== "rest" && (p.done || !p.past) ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: p.done ? SEM.good.fill : GLASS.regular.tint }]} /> : null}
                <Text style={[s.name, p.kind === "rest" && { color: C.dim }, p.done && { color: SEM.good.ink }, p.current && { color: C.bg }]}>{p.kind === "rest" ? "Rest" : p.short}{p.done ? " ✓" : ""}</Text>
                <Text style={[s.wd, p.current && { color: C.bg }]}>{p.weekday}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
        {days.length ? <View style={{ marginTop: SP.md }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <ProgressTrack value={doneDays / days.length} tone="accent" height={6} />
        </View> : null}
        <Text style={[TYPE.callout, { marginTop: SP.md }]} testID="cycle-line">{c.line}</Text>
      </GlassCard>
    </Rise>
  );
}
/* a plate is a small glass tile: done ones glow mint, today's is the cream one (as the hero's day pill), rests are dashed */
const s = StyleSheet.create({
  plate: { minWidth: HIT + SP.md, paddingVertical: SP.md, paddingHorizontal: SP.md, borderRadius: R.inner, borderCurve: "continuous", alignItems: "center",
    overflow: "hidden", borderWidth: StyleSheet.hairlineWidth, borderColor: GLASS.regular.border },
  rest: { borderStyle: "dashed" },
  done: { borderColor: SEM.good.line },
  /* "already passed" without whole-plate opacity (it dropped the weekday below contrast): no fill, text keeps a solid colour */
  past: {},
  cur: { backgroundColor: C.text, borderColor: C.text, boxShadow: ELEV.glow("rgba(233,230,225,.22)") },
  name: { ...TYPE.bodyStrong },
  wd: { ...TYPE.micro, marginTop: 2 },
});
