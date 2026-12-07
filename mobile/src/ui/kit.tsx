import * as buzz from "../lib/haptics";
import type { ReactNode, Ref } from "react";
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { C, FONT, T } from "./theme";
import { ArrowIcon } from "./NavIcons";
import { BTN_HEIGHT, DANGER_INK, FS, GUTTER, NUM, R, SP } from "./tokens";
import { joinLabel, useLargeText } from "./a11y";

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}
/* haptic: what the press feels like (lib/haptics). Default: a soft tap; "danger" warns. */
export function Button({ title, onPress, kind = "primary", disabled, testID, haptic, hero, block }:
  { title: string; onPress: () => void; kind?: "primary" | "quiet" | "danger"; disabled?: boolean; testID?: string;
    haptic?: "tap" | "press" | "warn" | "none"; hero?: boolean; block?: boolean }) {
  const feel = haptic ?? (kind === "danger" ? "warn" : "tap");
  const press = () => { if (feel === "tap") buzz.tap(); else if (feel === "press") buzz.press(); else if (feel === "warn") buzz.warn(); onPress(); };
  /* The web's Start pill: ink fill, prism rim, the label then a dark disc with an arrow. */
  if (hero && kind === "primary") return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={press}
      style={({ pressed }) => [{ alignSelf: block ? "stretch" : "flex-start", marginVertical: SP.sm, opacity: pressed || disabled ? 0.6 : 1 }]}>
      <LinearGradient colors={C.prism as any} start={{ x: 0, y: 0.35 }} end={{ x: 1, y: 0.65 }} style={s.heroRim}>
        <View style={[s.heroIn, block && { justifyContent: "space-between" }]}>
          <Text style={[s.btnText, { color: C.bg, fontSize: FS.strong }]}>{title}</Text>
          <View style={s.heroDisc}><ArrowIcon color={C.text} /></View>
        </View>
      </LinearGradient>
    </Pressable>
  );
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled}
      onPress={press}
      style={({ pressed }) => [s.btn, kind === "primary" ? s.primary : kind === "danger" ? s.danger : s.quiet,
        (pressed || disabled) && { opacity: 0.6 }]}>
      <Text style={[s.btnText, kind === "primary" && { color: C.bg }, kind === "danger" && { color: DANGER_INK }]}>{title}</Text>
    </Pressable>
  );
}
/* One row = ONE VoiceOver element, read as "left, right. sub" (so a value is never heard
   without its field). `label` overrides the composed reading where the screen can say it better
   ("3 sets of 5 reps"). At large text the value drops under the name instead of squeezing it. */
export function Row({ left, right, sub, label }: { left: string; right?: string; sub?: string; label?: string }) {
  const large = useLargeText();
  const spoken = label ?? joinLabel([joinLabel([left, right]), sub], ". ");
  return (
    <View style={[s.row, large && { flexDirection: "column", alignItems: "flex-start" }]} accessible accessibilityLabel={spoken}>
      <View style={large ? undefined : { flex: 1 }}>
        <Text style={T.body}>{left}</Text>
        {sub ? <Text style={T.small}>{sub}</Text> : null}
      </View>
      {right ? <Text style={[T.body, NUM, { color: C.dim }, large && { marginTop: 2 }]}>{right}</Text> : null}
    </View>
  );
}
/* A section title: a heading for VoiceOver's heading rotor. `header={false}` for the few labels
   that are a caption on a value rather than a title. */
export const Label = ({ children, header = true, focusRef }: { children: ReactNode; header?: boolean; focusRef?: Ref<any> }) =>
  <Text ref={focusRef} accessibilityRole={header ? "header" : undefined} style={[T.label, { marginBottom: SP.sm }]}>{children}</Text>;
const s = StyleSheet.create({
  card: { backgroundColor: C.slab, borderRadius: R.card, borderWidth: 1, borderColor: C.rule, padding: SP.lg, marginHorizontal: GUTTER, marginBottom: SP.md },
  btn: { minHeight: BTN_HEIGHT, borderRadius: R.control, alignItems: "center", justifyContent: "center", paddingHorizontal: SP.xl, marginVertical: SP.sm },
  primary: { backgroundColor: C.text },
  quiet: { backgroundColor: C.card2, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line },
  danger: { backgroundColor: "transparent", borderWidth: 1, borderColor: "rgba(219,98,89,.5)" },
  btnText: { fontFamily: FONT, fontSize: FS.body, fontWeight: "600", color: C.text },
  heroRim: { padding: 2, borderRadius: R.pill },
  heroIn: { flexDirection: "row", alignItems: "center", gap: SP.lg, minHeight: 52, paddingLeft: SP.xxl, paddingRight: SP.xs, borderRadius: R.pill, backgroundColor: C.text },
  heroDisc: { width: 44, height: 44, borderRadius: R.pill, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: SP.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.rule },
});
