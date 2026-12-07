/* RB1 MOTION (redesign lane B1). Pieces the kit does not have yet; the lead can promote them into the kit.
   Same rules as anim.ts: Reanimated on the UI thread, transform and opacity only, springs where something lands, and Reduce
   Motion means fewer and gentler (a short fade, no travel). Under Jest Reanimated is absent, so every piece renders still.

   Rise      a panel that eases up into place when it first appears, staggered by its index (30 to 80 ms apart)
   usePop    a squash then a springy overshoot: the tick landing
   useRing   a ring of light that opens outward from the tick and fades
   Landed    mounts hidden then flips shown, so a toast or dock springs in instead of just appearing */
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { AView, RAM, useEnter, useReduceMotion } from "../anim";
import { MOTION } from "../tokens";

const bez = (c: readonly number[]) => RAM!.Easing.bezier(c[0], c[1], c[2], c[3]);

export function Rise({ index = 0, children, style }: { index?: number; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduce = useReduceMotion();
  let entering: unknown;
  if (RAM) {
    entering = reduce
      ? RAM.FadeIn.duration(MOTION.dur.fast)
      : RAM.FadeInDown.delay(Math.min(index, 6) * MOTION.stagger).duration(MOTION.dur.slow).easing(bez(MOTION.ease.out));
  }
  return <AView {...({ entering } as object)} style={style}>{children}</AView>;
}

/* POP: 1 at rest. When `on` turns true: a quick squash to .84, then the liquid spring back through 1 with overshoot. */
function usePopAnimated(on: boolean, reduce: boolean) {
  const k = RAM!.useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (reduce) return;
    if (on) k.set(RAM!.withSequence(RAM!.withTiming(0.84, { duration: 70, easing: bez(MOTION.ease.out) }), RAM!.withSpring(1, MOTION.spring.liquid)));
    else k.set(RAM!.withSpring(1, MOTION.spring.snap));
  }, [on, reduce]);
  return RAM!.useAnimatedStyle(() => ({ transform: [{ scale: k.get() }] }));
}
const usePopStatic = (): StyleProp<ViewStyle> => ({});
export const usePop: (on: boolean, reduce: boolean) => any = RAM ? usePopAnimated : usePopStatic;

/* RING: a light that opens outward (1 to 1.9) and fades, once, when `on` turns true */
function useRingAnimated(on: boolean, reduce: boolean) {
  const p = RAM!.useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!on || reduce) return;
    p.set(0);
    p.set(RAM!.withTiming(1, { duration: MOTION.dur.sheet, easing: bez(MOTION.ease.out) }));
  }, [on, reduce]);
  return RAM!.useAnimatedStyle(() => ({ opacity: 0.7 * (1 - p.get()), transform: [{ scale: 1 + 0.9 * p.get() }] }));
}
const useRingStatic = (): StyleProp<ViewStyle> => ({ opacity: 0 });
export const useRing: (on: boolean, reduce: boolean) => any = RAM ? useRingAnimated : useRingStatic;

/* LANDED: false on the first frame, true on the next, so useEnter has something to animate from */
export function useLanded(): boolean {
  const [on, setOn] = useState(!RAM);
  useEffect(() => { const t = setTimeout(() => setOn(true), 16); return () => clearTimeout(t); }, []);
  return on;
}
/* a floating thing that springs up from `hidden` px below when it mounts */
export function Landed({ hidden = 40, kind = "liquid", children, style, pointerEvents }:
  { hidden?: number; kind?: keyof typeof MOTION.spring; children?: ReactNode; style?: StyleProp<ViewStyle>; pointerEvents?: "none" | "auto" | "box-none" }) {
  const reduce = useReduceMotion();
  const on = useLanded();
  const rise = useEnter(on, hidden, kind, reduce);
  return <AView pointerEvents={pointerEvents} style={[style, rise]}>{children}</AView>;
}
