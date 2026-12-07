/* MOTION PLUMBING for the kit (Phase A). Reanimated 4 runs the springs on the UI thread. It cannot load under
   Jest (no native worklets), so it is required once, guarded: in the app `RA` is the module, in tests it is null
   and every hook below returns a plain, still value, so the same components render and behave the same, just
   without movement. Nothing here changes behaviour; it only moves things.

   Rules (expo-animation, emil-design-eng): transform and opacity only; springs where a finger or a landing is
   involved; never animate blur; Reduce Motion means fewer and gentler (no scale, no travel, short fades kept). */
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, View } from "react-native";
import { MOTION } from "./tokens";

type RAModule = typeof import("react-native-reanimated");
let RA: RAModule | null = null;
/* Under Jest the native worklets do not exist: do not even try (a failed require can leave a half-built module behind). */
if (!(typeof process !== "undefined" && process.env && process.env.JEST_WORKER_ID)) {
  try {
    const m = require("react-native-reanimated") as RAModule;
    RA = m && (m as any).default && (m as any).default.View && typeof m.useSharedValue === "function" && typeof m.useAnimatedStyle === "function" ? m : null;
  } catch { RA = null; }
}
export const hasMotion = !!RA;

/* An animatable View: Reanimated's in the app, a plain View in tests. */
export const AView: typeof View = (RA ? (RA as any).default.View : View) as any;

/* The system Reduce Motion switch, live. */
export function useReduceMotion(): boolean {
  const [r, setR] = useState(false);
  useEffect(() => {
    let live = true;
    try { AccessibilityInfo.isReduceMotionEnabled().then((v) => { if (live) setR(v); }).catch(() => {}); } catch { /* no bridge */ }
    let sub: { remove: () => void } | undefined;
    try { sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setR); } catch { /* no bridge */ }
    return () => { live = false; sub?.remove(); };
  }, []);
  return r;
}

const bez = (c: readonly number[]) => RA!.Easing.bezier(c[0], c[1], c[2], c[3]);

/* PRESS: 0 at rest, 1 fully pressed. Returns the style to put on the pressed view and the two handlers.
   Press-in is a quick ease-out (110 ms), release a spring (snap), so letting go feels physical and an
   interrupted press retargets from where it is. `scale` false (rows) dims instead of shrinking. */
function usePressAnimated(scale: boolean, reduce: boolean) {
  const p = RA!.useSharedValue(0);
  const amount = scale && !reduce ? 1 - MOTION.press.scale : 0;
  const style = RA!.useAnimatedStyle(() => ({
    transform: [{ scale: 1 - amount * p.get() }],
    opacity: 1 - (1 - MOTION.press.dim) * p.get(),
  }), [amount]);
  const onIn = () => { p.set(RA!.withTiming(1, { duration: MOTION.press.inMs, easing: bez(MOTION.ease.out) })); };
  const onOut = () => { p.set(reduce ? RA!.withTiming(0, { duration: MOTION.dur.fast }) : RA!.withSpring(0, MOTION.spring.snap)); };
  return { style, onIn, onOut };
}
function usePressStatic(scale: boolean, reduce: boolean) {
  const [down, setDown] = useState(false);
  return { style: { opacity: down ? MOTION.press.dim : 1, transform: [{ scale: down && scale && !reduce ? MOTION.press.scale : 1 }] } as any,
    onIn: () => setDown(true), onOut: () => setDown(false) };
}
export const usePress: (scale: boolean, reduce: boolean) => { style: any; onIn: () => void; onOut: () => void } = RA ? usePressAnimated : usePressStatic;

/* SLIDE: a number (px or 0..1) that springs to its target: the segmented thumb, the toggle thumb, a progress fill.
   `kind` picks the spring (liquid overshoots a little, settle does not). With Reduce Motion it jumps in a short fade-free timing. */
function useSlideAnimated(target: number, kind: keyof typeof MOTION.spring, reduce: boolean) {
  const x = RA!.useSharedValue(target);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; x.set(target); return; }
    x.set(reduce ? RA!.withTiming(target, { duration: MOTION.dur.fast, easing: bez(MOTION.ease.out) }) : RA!.withSpring(target, MOTION.spring[kind]));
  }, [target, kind, reduce]);
  return RA!.useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
}
function useSlideStatic(target: number) { return { transform: [{ translateX: target }] } as any; }
export const useSlide: (target: number, kind: keyof typeof MOTION.spring, reduce: boolean) => any = RA ? useSlideAnimated : useSlideStatic;

/* FADE-SLIDE for something that enters and leaves (toast, sheet): `shown` true springs it to 0, false to `hidden` px away. */
function useEnterAnimated(shown: boolean, hidden: number, kind: keyof typeof MOTION.spring, reduce: boolean) {
  const t = RA!.useSharedValue(shown ? 1 : 0);
  useEffect(() => {
    t.set(shown ? (reduce ? RA!.withTiming(1, { duration: MOTION.dur.base }) : RA!.withSpring(1, MOTION.spring[kind]))
      : RA!.withTiming(0, { duration: MOTION.dur.fast, easing: bez(MOTION.ease.out) }));   /* leaving is faster than entering */
  }, [shown, kind, reduce]);
  return RA!.useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, t.get() * 1.4)),
    transform: [{ translateY: reduce ? 0 : (1 - t.get()) * hidden }],
  }));
}
function useEnterStatic(shown: boolean) { return { opacity: shown ? 1 : 0 } as any; }
export const useEnter: (shown: boolean, hidden: number, kind: keyof typeof MOTION.spring, reduce: boolean) => any = RA ? useEnterAnimated : useEnterStatic;

/* SHIMMER: a 0..1 loop for skeletons. Still (0.5) when Reduce Motion is on or motion is unavailable. */
function useShimmerAnimated(reduce: boolean) {
  const t = RA!.useSharedValue(0);
  useEffect(() => {
    if (reduce) { t.set(0.5); return; }
    t.set(0);
    t.set(RA!.withRepeat(RA!.withTiming(1, { duration: MOTION.dur.shimmer, easing: RA!.Easing.linear }), -1, false));
    return () => { RA!.cancelAnimation(t); };
  }, [reduce]);
  return RA!.useAnimatedStyle(() => ({ opacity: 0.55 + 0.45 * Math.sin(t.get() * Math.PI) }));
}
function useShimmerStatic() { return { opacity: 0.7 } as any; }
export const useShimmer: (reduce: boolean) => any = RA ? useShimmerAnimated : useShimmerStatic;

/* TICKER: a number that counts to its new value (ease-out, about 600 ms). The first value shows at once; Reduce Motion
   and tests jump straight to the value. JS frames, but only for a moment and only on a change. */
export function useTicker(value: number, reduce: boolean, ms = 600): number {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (reduce || !hasMotion || !isFinite(value)) { from.current = value; setShown(value); return; }
    const a = from.current, t0 = Date.now();
    let raf = 0;
    const tick = () => {
      const k = Math.min(1, (Date.now() - t0) / ms), e = 1 - Math.pow(1 - k, 4);
      const v = a + (value - a) * e;
      from.current = v; setShown(v);
      if (k < 1) raf = requestAnimationFrame(tick); else { from.current = value; setShown(value); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reduce, ms]);
  return shown;
}

/* what the sheet needs for drag-to-dismiss, only where it can run */
export const RAM: RAModule | null = RA;
