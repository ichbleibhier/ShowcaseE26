/* REVEAL (lane RB2, for the lead to promote into the kit). One entrance for the things that arrive with a screen: a short
   fade and a small rise that springs to rest, optionally after a stagger delay. It plays ONCE, when the screen first shows
   (never again on a re-render), which is the point: the one orchestrated moment, not scattered motion.
   Reduce Motion: a plain opacity fade, no travel. Jest or no Reanimated: it renders at once, still. Transform and opacity only. */
import { useEffect, useState, type ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { AView, hasMotion, useEnter, useReduceMotion } from "./anim";
import { MOTION } from "./tokens";

export function Reveal({ children, delay = 0, rise = 10, style }: { children?: ReactNode; delay?: number; rise?: number; style?: StyleProp<ViewStyle> }) {
  const reduce = useReduceMotion();
  const [shown, setShown] = useState(!hasMotion);
  useEffect(() => {
    if (!hasMotion) return;
    const t = setTimeout(() => setShown(true), Math.max(16, delay));
    return () => clearTimeout(t);
  }, [delay]);
  const st = useEnter(shown, rise, "settle", reduce);
  return <AView style={[style, st]}>{children}</AView>;
}

/* the stagger step between siblings (tokens.MOTION.stagger), capped so a long list never waits */
export const stagger = (i: number, cap = 8) => Math.min(i, cap) * MOTION.stagger;
