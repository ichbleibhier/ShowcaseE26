/* MOTION PLUMBING for the kit (Phase A). Reanimated 4 runs the springs on the UI thread. It cannot load under
   Jest (no native worklets), so it is required once, guarded: in the app `RA` is the module, in tests it is null
   and every hook below returns a plain, still value, so the same components render and behave the same, just
   without movement. Nothing here changes behaviour; it only moves things.

   Rules (expo-animation, emil-design-eng): transform and opacity only; springs where a finger or a landing is
   involved; never animate blur; Reduce Motion means fewer and gentler (no scale, no travel, short fades kept). */
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, View } from "react-native";
import { EMOTION, MOTION } from "./tokens";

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

/* iOS Low Power Mode, live (lane FG): when it is on, the glass heads show their still and do not play their loop.
   expo-battery is read inside a try, so a build or a test without it simply reads "off". */
let Bat: any = null; // eslint-disable-line @typescript-eslint/no-explicit-any
try { Bat = require("expo-battery"); } catch { Bat = null; }
export function useLowPower(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let live = true;
    let sub: { remove: () => void } | undefined;
    try { Bat?.isLowPowerModeEnabledAsync?.().then((v: boolean) => { if (live) setOn(!!v); }).catch(() => {}); } catch { /* no module */ }
    try { sub = Bat?.addLowPowerModeListener?.((e: { lowPowerMode: boolean }) => setOn(!!(e && e.lowPowerMode))); } catch { /* no module */ }
    return () => { live = false; try { sub?.remove(); } catch { /* gone */ } };
  }, []);
  return on;
}

const bez = (c: readonly number[]) => RA!.Easing.bezier(c[0], c[1], c[2], c[3]);

/* PRESS: 0 at rest, 1 fully pressed. Returns the style to put on the pressed view and the two handlers.
   Press-in is a quick ease-out (110 ms), release a spring (snap), so letting go feels physical and an
   interrupted press retargets from where it is. `scale` false (rows) dims instead of shrinking. */
function usePressAnimated(scale: boolean, reduce: boolean, ed = false) {
  const p = RA!.useSharedValue(0);
  /* ed = the editorial press: a firmer 0.955 scale, a bouncier release (EMOTION). Today keeps the 0.97 / snap pair. */
  const amount = scale && !reduce ? 1 - (ed ? EMOTION.press.scale : MOTION.press.scale) : 0;
  const style = RA!.useAnimatedStyle(() => ({
    transform: [{ scale: 1 - amount * p.get() }],
    opacity: 1 - (1 - MOTION.press.dim) * p.get(),
  }), [amount]);
  const onIn = () => { p.set(RA!.withTiming(1, { duration: ed ? EMOTION.press.inMs : MOTION.press.inMs, easing: bez(MOTION.ease.out) })); };
  const onOut = () => { p.set(reduce ? RA!.withTiming(0, { duration: MOTION.dur.fast }) : RA!.withSpring(0, ed ? EMOTION.spring.press : MOTION.spring.snap)); };
  return { style, onIn, onOut };
}
function usePressStatic(scale: boolean, reduce: boolean, ed = false) {
  const [down, setDown] = useState(false);
  return { style: { opacity: down ? MOTION.press.dim : 1, transform: [{ scale: down && scale && !reduce ? (ed ? EMOTION.press.scale : MOTION.press.scale) : 1 }] } as any,
    onIn: () => setDown(true), onOut: () => setDown(false) };
}
export const usePress: (scale: boolean, reduce: boolean, ed?: boolean) => { style: any; onIn: () => void; onOut: () => void } = RA ? usePressAnimated : usePressStatic;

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
export function useTicker(value: number, reduce: boolean, ms = 520): number {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (reduce || !hasMotion || !isFinite(value)) { from.current = value; setShown(value); return; }
    const a = from.current, t0 = Date.now();
    let raf = 0;
    let last = 0;
    const tick = () => {
      const now = Date.now(), k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 4);
      /* every other frame is enough for a counting number: half the renders, same look */
      if (k < 1 && now - last < 30) { raf = requestAnimationFrame(tick); return; }
      last = now;
      const v = a + (value - a) * e;
      from.current = v; setShown(v);
      if (k < 1) raf = requestAnimationFrame(tick); else { from.current = value; setShown(value); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reduce, ms]);
  return shown;
}


const bezier = (c: readonly number[]) => RA!.Easing.bezier(c[0], c[1], c[2], c[3]);

/* POP (promoted from rb1/motion, lane RC): 1 at rest. When `on` turns true: a quick squash to .84, then the liquid spring back
   through 1 with overshoot. The squash is the anticipation; the overshoot is the landing the buzz should line up with. */
function usePopAnimated(on: boolean, reduce: boolean) {
  const k = RA!.useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (reduce) return;
    if (on) k.set(RA!.withSequence(RA!.withTiming(0.84, { duration: 70, easing: bezier(MOTION.ease.out) }), RA!.withSpring(1, MOTION.spring.liquid)));
    else k.set(RA!.withSpring(1, MOTION.spring.snap));
  }, [on, reduce]);
  return RA!.useAnimatedStyle(() => ({ transform: [{ scale: k.get() }] }));
}
const usePopStatic = (): any => ({});
export const usePop: (on: boolean, reduce: boolean) => any = RA ? usePopAnimated : usePopStatic;

/* RING: a light that opens outward (1 to 1.9) and fades, once, when `on` turns true */
function useRingAnimated(on: boolean, reduce: boolean) {
  const p = RA!.useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!on || reduce) return;
    p.set(0);
    p.set(RA!.withTiming(1, { duration: MOTION.dur.sheet, easing: bezier(MOTION.ease.out) }));
  }, [on, reduce]);
  return RA!.useAnimatedStyle(() => ({ opacity: 0.7 * (1 - p.get()), transform: [{ scale: 1 + 0.9 * p.get() }] }));
}
const useRingStatic = (): any => ({ opacity: 0 });
export const useRing: (on: boolean, reduce: boolean) => any = RA ? useRingAnimated : useRingStatic;

/* LANDED flag: false on the first frame, true on the next, so useEnter has something to animate from */
export function useLanded(): boolean {
  const [on, setOn] = useState(!RA);
  useEffect(() => { const t = setTimeout(() => setOn(true), 16); return () => clearTimeout(t); }, []);
  return on;
}

/* PUNCH: a one-shot scale pulse, fired by changing `key` (a value that just landed: a new best, a count that grew).
   0.92 -> 1 on the liquid spring. Still under Reduce Motion and Jest. */
function usePunchAnimated(key: unknown, reduce: boolean) {
  const k = RA!.useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (reduce) return;
    k.set(0.92);
    k.set(RA!.withSpring(1, MOTION.spring.liquid));
  }, [key, reduce]);
  return RA!.useAnimatedStyle(() => ({ transform: [{ scale: k.get() }] }));
}
const usePunchStatic = (): any => ({});
export const usePunch: (key: unknown, reduce: boolean) => any = RA ? usePunchAnimated : usePunchStatic;

/* what the sheet needs for drag-to-dismiss, only where it can run */
export const RAM: RAModule | null = RA;


/* ---------------------------------------------------------------------------------------------
   EDITORIAL MOTION (redesign). Reduce Motion = fades only and no counting; Jest = still, final values. */

/* the stagger delay of the i-th piece of a screen (55 ms apart, capped so a long list never waits) */
export const eDelay = (i: number): number => Math.min(Math.max(0, i), EMOTION.staggerCap) * EMOTION.stagger;

/* COUNT: a number that counts up from `from` (default 0) to `value` when it mounts, and again to each new value.
   Ease-out (expo), EMOTION.count.ms. Reduce Motion, Jest and non-finite values: the value at once, no counting. */
export function useCount(value: number, reduce: boolean, { from = 0, ms = EMOTION.count.ms, delay = 0 }: { from?: number; ms?: number; delay?: number } = {}): number {
  const skip = reduce || !hasMotion || !isFinite(value);
  const [shown, setShown] = useState(skip ? value : from);
  const last = useRef(skip ? value : from);
  useEffect(() => {
    if (skip) { last.current = value; setShown(value); return; }
    const a = last.current, t0 = Date.now() + delay;
    let raf = 0, tick = 0;
    const step = () => {
      const now = Date.now();
      if (now < t0) { raf = requestAnimationFrame(step); return; }
      const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 5);
      if (k < 1 && now - tick < 28) { raf = requestAnimationFrame(step); return; }
      tick = now;
      const v = a + (value - a) * e;
      last.current = v; setShown(v);
      if (k < 1) raf = requestAnimationFrame(step); else { last.current = value; setShown(value); }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, skip, ms, delay]);
  return shown;
}
