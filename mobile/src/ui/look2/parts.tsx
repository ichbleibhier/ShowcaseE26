/* LANE V2 (look pass): the web's surfaces, set once, used by History, Body, Plan, Research, Records and
   Onboarding. LOCAL to those screens on purpose: ui/kit.tsx, tokens.ts and theme.ts belong to lane V1, so the
   lead may move these into the kit later (WebCard, PageLabel, Seg, PillButton, Chip, gradeInk).
   Values are read off index.html: .card is the "cell" (--slab #101012, a 1px rgba(233,230,225,.13) frame, radius 12),
   .hw/.pg-lab are lowercase 13/500 labels in --e26-ink-2, .btn.ghost is an outline pill, .seg.hist-seg is a pill track
   whose selected half is cream with the prism edge, .hn-b is a small outlined chip. Looks only: no logic here. */
import type { ReactNode } from "react";
import * as buzz from "../../lib/haptics";
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { C, FONT } from "../theme";
import { useLargeText } from "../a11y";

export const W = {
  slab: "#101012", frame: "rgba(233,230,225,.13)", line: "rgba(255,255,255,.10)", ink2: "#A9A9A9", ink3: "#8E8E8E",
  chip: "rgba(255,255,255,.04)", ok: "#4a9358", okSoft: "rgba(74,147,88,.09)", okLine: "rgba(74,147,88,.4)",
} as const;

/* the web's .card: one flat cell, one hairline frame, tight corners */
export function WebCard({ children, style, pad = true }: { children: ReactNode; style?: ViewStyle; pad?: boolean }) {
  return <View style={[s.card, pad && { paddingVertical: 16, paddingHorizontal: 16 }, style]}>{children}</View>;
}
/* .pg-lab / .hw-k: a lowercase 13px label over the column (not an uppercase caption inside a card) */
export function PageLabel({ children, right, style }: { children: ReactNode; right?: ReactNode; style?: ViewStyle }) {
  const large = useLargeText();
  return (
    <View style={[{ marginHorizontal: 20, marginTop: 18, marginBottom: 8, flexDirection: large ? "column" : "row", justifyContent: "space-between", alignItems: large ? "flex-start" : "baseline" }, style]}>
      <Text accessibilityRole="header" style={s.label}>{children}</Text>
      {right ? <Text style={s.labelRight}>{right}</Text> : null}
    </View>
  );
}
/* the label inside a card: same face, lowercase */
export const CardLabel = ({ children, right, header = true }: { children: ReactNode; right?: ReactNode; header?: boolean }) => (
  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
    <Text accessibilityRole={header ? "header" : undefined} style={s.label}>{children}</Text>{right ? <Text style={s.labelRight}>{right}</Text> : null}
  </View>);

/* .btn.ghost: transparent outline pill; "primary" is the cream pill */
export function PillButton({ title, onPress, kind = "ghost", testID, haptic = "tap", small, icon, style }:
  { title: string; onPress: () => void; kind?: "ghost" | "primary"; testID?: string; haptic?: "tap" | "none"; small?: boolean; icon?: ReactNode; style?: ViewStyle }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={() => { if (haptic === "tap") buzz.tap(); onPress(); }}
      style={({ pressed }) => [s.pill, small && { minHeight: 44, paddingHorizontal: 16 }, kind === "primary" ? { backgroundColor: C.text, borderColor: C.text } : { borderColor: W.line },
        pressed && { opacity: 0.6 }, style]}>
      {icon}<Text style={[s.pillText, small && { fontSize: 14 }, kind === "primary" && { color: C.bg }]}>{title}</Text>
    </Pressable>
  );
}

/* .seg.hist-seg: a pill track, the chosen half cream with the prism edge. Each half is its own button. */
export function Seg({ items, value }: { items: { id: string; label: string; onPress: () => void; testID?: string }[]; value: string }) {
  return (
    <View accessibilityRole="tablist" style={s.seg}>
      {items.map((it) => {
        const on = it.id === value;
        const inner = <View style={[s.segIn, on && { backgroundColor: C.text }]}><Text style={[s.segText, on && { color: C.bg }]}>{it.label}</Text></View>;
        return (
          <Pressable key={it.id} testID={it.testID} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={on ? undefined : buzz.withSelect(it.onPress)} style={{ flex: 1 }}>
            {on ? <LinearGradient colors={["#ff4f4f", "#ffb13b", "#ffe86b", "#5fe0ff", "#6f7dff", "#c86bff"]} locations={[0, .22, .4, .66, .86, 1]}
              start={{ x: 0, y: 0.3 }} end={{ x: 1, y: 0.7 }} style={{ borderRadius: 20, padding: 1.5 }}>{inner}</LinearGradient> : <View style={{ padding: 1.5 }}>{inner}</View>}
          </Pressable>);
      })}
    </View>
  );
}

/* .hn-b / topic chips: a small outlined pill */
export function Chip({ children, on, tone, onPress, testID, label, big }: { children: ReactNode; on?: boolean; tone?: "ok" | "plain"; onPress?: () => void; testID?: string; label?: string; big?: boolean }) {
  const ok = tone === "ok";
  const body = (
    <View style={[s.chip, big && { minHeight: 44, paddingHorizontal: 16, justifyContent: "center", backgroundColor: C.card2 },
      ok && { borderColor: W.okLine, backgroundColor: W.okSoft }, on && { backgroundColor: C.text, borderColor: C.text }]}>
      <Text style={[s.chipText, big && { fontSize: 15, color: C.text }, ok && { color: W.ok }, on && { color: C.bg }]}>{children}</Text>
    </View>);
  if (!onPress) return body;
  return <Pressable testID={testID} onPress={buzz.withSelect(onPress)} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!on }}>{body}</Pressable>;
}

/* the web's gradeColor ramp (index.html 59909): red under 60%, gold at 75%, sage from 90% */
const RAMP: [number, [number, number, number]][] = [[0, [0xc9, 0x67, 0x5f]], [.6, [0xc9, 0x67, 0x5f]], [.75, [0xd9, 0xb9, 0x4a]], [.9, [0x6e, 0x8f, 0x84]], [1, [0x6e, 0x8f, 0x84]]];
export function gradeInk(pct: number): string {
  const p = Math.max(0, Math.min(1, pct || 0));
  for (let i = 1; i < RAMP.length; i++) {
    if (p <= RAMP[i][0]) {
      const [a, ca] = RAMP[i - 1], [b, cb] = RAMP[i], t = b === a ? 0 : (p - a) / (b - a);
      return "#" + ca.map((v, k) => Math.round(v + (cb[k] - v) * t).toString(16).padStart(2, "0")).join("");
    }
  }
  return "#6e8f84";
}
/* the six rotation colours (index.html --d-*), in the order the split's days take them */
export const DAY_COLORS = ["#d1584f", "#4f7cc9", "#ddd8cc", "#e07aa0", "#54aabd", "#9aa681", "#d1584f", "#4f7cc9"];

const s = StyleSheet.create({
  card: { backgroundColor: W.slab, borderRadius: 12, borderWidth: 1, borderColor: W.frame, marginHorizontal: 16, marginBottom: 12 },
  label: { fontFamily: FONT, fontSize: 13, fontWeight: "500", color: W.ink2, textTransform: "lowercase" },
  labelRight: { fontFamily: FONT, fontSize: 13, color: W.ink3, fontVariant: ["tabular-nums"] },
  pill: { minHeight: 48, borderRadius: 28, borderWidth: 1, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8, paddingHorizontal: 18 },
  pillText: { fontFamily: FONT, fontSize: 16, fontWeight: "600", color: C.text },
  seg: { flexDirection: "row", gap: 3, padding: 3, borderRadius: 24, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, marginHorizontal: 16, marginBottom: 16 },
  segIn: { minHeight: 44, borderRadius: 20, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  segText: { fontFamily: FONT, fontSize: 15, fontWeight: "600", color: W.ink2 },
  chip: { borderWidth: 1, borderColor: W.line, borderRadius: 28, paddingHorizontal: 12, paddingVertical: 3, backgroundColor: W.chip, alignSelf: "flex-start" },
  chipText: { fontFamily: FONT, fontSize: 12, color: W.ink2 },
});

/* index.html faceIcon: a round face whose mouth deepens with the feel (1-5) */
import Svg, { Circle, Path } from "react-native-svg";
export function Face({ n, size = 16, color = W.ink2 }: { n: number; size?: number; color?: string }) {
  const i = Math.max(1, Math.min(5, Math.round(n) || 3)) - 1;
  const mouth = ["M8.2 16.2Q12 13.2 15.8 16.2", "M8.4 15.6Q12 14.2 15.6 15.6", "M8.4 14.8H15.6", "M8.4 14Q12 16.6 15.6 14", "M8 13.6Q12 18 16 13.6"][i];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" accessibilityElementsHidden importantForAccessibility="no">
      <Circle cx="12" cy="12" r="9.2" />
      {i >= 4 ? <><Path d="M7.7 10.4Q9.1 8.9 10.5 10.4" /><Path d="M13.5 10.4Q14.9 8.9 16.3 10.4" /></>
        : <><Circle cx="9.1" cy="10" r="1.15" fill={color} stroke="none" /><Circle cx="14.9" cy="10" r="1.15" fill={color} stroke="none" /></>}
      <Path d={mouth} />
    </Svg>);
}
