/* THE TICK: the button pressed hundreds of times a week, so it is the one that has to feel right.
   Press: the kit's 0.97 spring. Landing: a squash then a springy pop, a ring of mint light opening out of it, the disc
   filling with luminous mint and a check. Un-ticking is quiet (no ring). The buzz stays where the screens had it
   (in onPress). Reduce Motion: no pop, no ring; the fill and the check still change. */
import { StyleSheet, Text } from "react-native";
import { AView, useReduceMotion } from "../anim";
import { PressableScale } from "../kit";
import { ACCENT, C, ELEV, GLASS, SEM, TYPE } from "../theme";
import { HIT, R } from "../tokens";
import { usePop, useRing } from "../rb1/motion";

export const TICK = HIT;
export function Tick({ testID, done, label, hint, ready = false, onPress }:
  { testID: string; done: boolean; label: string; hint?: string; ready?: boolean; onPress: () => void }) {
  const reduce = useReduceMotion();
  const pop = usePop(done, reduce);
  const ring = useRing(done, reduce);
  return (
    <PressableScale testID={testID} accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={label}
      accessibilityHint={hint} hitSlop={8} onPress={onPress} style={{ width: TICK, height: TICK }}
      contentStyle={{ width: TICK, height: TICK }}>
      <AView pointerEvents="none" style={[StyleSheet.absoluteFill, s.ring, ring]} />
      <AView style={[s.disc, pop, done ? s.on : ready ? s.ready : s.off]}>
        {done ? <Text style={s.check}>{"✓"}</Text> : null}
      </AView>
    </PressableScale>
  );
}
const s = StyleSheet.create({
  ring: { borderRadius: R.pill, borderWidth: 2, borderColor: SEM.good.ink },
  disc: { width: TICK, height: TICK, borderRadius: R.pill, alignItems: "center", justifyContent: "center", borderWidth: 1, borderCurve: "continuous" },
  off: { backgroundColor: GLASS.thin.tint, borderColor: GLASS.regular.border },
  ready: { backgroundColor: ACCENT.soft, borderColor: ACCENT.line, boxShadow: ELEV.glow(ACCENT.glow.replace(/[\d.]+\)$/, ".25)")) },
  on: { backgroundColor: SEM.good.ink, borderColor: SEM.good.ink, boxShadow: ELEV.glow(SEM.good.glow) },
  check: { ...TYPE.bodyStrong, color: C.bg },
});
