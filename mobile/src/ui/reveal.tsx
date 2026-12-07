/* REVEAL (lane RB2): the one entrance for the things that arrive with a screen. Since Phase C it is the kit's Rise with a delay:
   Reanimated's `entering` runs on the UI thread, so nothing here sets state or waits on a JS timer. Plays once, when it mounts.
   Reduce Motion: a plain fade. Jest or no Reanimated: it renders at once, still. Transform and opacity only. */
import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { Rise } from "./kit";
import { MOTION } from "./tokens";

export function Reveal({ children, delay = 0, style }: { children?: ReactNode; delay?: number; rise?: number; style?: StyleProp<ViewStyle> }) {
  return <Rise delay={Math.max(0, delay)} style={style}>{children}</Rise>;
}

/* the stagger step between siblings (tokens.MOTION.stagger), capped so a long list never waits */
export const stagger = (i: number, cap = 8) => Math.min(i, cap) * MOTION.stagger;
