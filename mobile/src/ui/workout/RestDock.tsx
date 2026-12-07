/* THE REST TIMER AS A LIQUID GLASS ELEMENT. A floating panel, inset from the screen edges and clear of the home indicator:
   thick frosted glass (real blur, a cool tint, a sheen, a soft specular rim, the float shadow), which springs up from below
   when a rest starts and drops away when it ends. Inside it sit the clock, its progress and the controls (RestBar and
   RestControls). The scroll view under it takes DOCK_SPACE of bottom room so the last set is never covered. */
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { AView, RAM, useReduceMotion } from "../anim";
import { ELEV, GLASS } from "../theme";
import { BLUR, GUTTER, MOTION, R, SP } from "../tokens";

export const DOCK_SPACE = 236;
const bez = (c: readonly number[]) => RAM!.Easing.bezier(c[0], c[1], c[2], c[3]);

export function RestDock({ bottom, children }: { bottom: number; children: ReactNode }) {
  const reduce = useReduceMotion();
  let entering: unknown, exiting: unknown;
  if (RAM) {
    entering = reduce ? RAM.FadeIn.duration(MOTION.dur.fast) : RAM.FadeInDown.springify().damping(15).stiffness(170).mass(0.9);
    exiting = reduce ? RAM.FadeOut.duration(MOTION.dur.fast) : RAM.FadeOutDown.duration(MOTION.dur.fast).easing(bez(MOTION.ease.out));
  }
  return (
    <AView {...({ entering, exiting } as object)} testID="rest-dock" style={[s.outer, { bottom: bottom + SP.sm, boxShadow: ELEV.float }]}>
      <View style={s.clip}>
        <BlurView intensity={BLUR.thick} tint="dark" style={StyleSheet.absoluteFill} />
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: GLASS.thick.tint }]} />
        <LinearGradient pointerEvents="none" colors={GLASS.sheen as any} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 0.5 }} style={StyleSheet.absoluteFill} />
        <LinearGradient pointerEvents="none" colors={["rgba(255,255,255,0)", GLASS.edgeTop, "rgba(255,255,255,0)"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={{ position: "absolute", top: 0, left: R.panel, right: R.panel, height: 1 }} />
        {children}
      </View>
    </AView>
  );
}
const s = StyleSheet.create({
  outer: { position: "absolute", left: GUTTER, right: GUTTER, borderRadius: R.panel, borderCurve: "continuous" },
  clip: { borderRadius: R.panel, borderCurve: "continuous", overflow: "hidden", borderWidth: StyleSheet.hairlineWidth, borderColor: GLASS.thick.border },
});
