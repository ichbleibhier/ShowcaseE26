import * as buzz from "../lib/haptics";
import type { ReactNode, Ref } from "react";
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { C, FONT, T } from "./theme";
import { joinLabel, useLargeText } from "./a11y";

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}
/* haptic: what the press feels like (lib/haptics). Default: a soft tap; "danger" warns. */
export function Button({ title, onPress, kind = "primary", disabled, testID, haptic }:
  { title: string; onPress: () => void; kind?: "primary" | "quiet" | "danger"; disabled?: boolean; testID?: string;
    haptic?: "tap" | "press" | "warn" | "none" }) {
  const feel = haptic ?? (kind === "danger" ? "warn" : "tap");
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled}
      onPress={() => { if (feel === "tap") buzz.tap(); else if (feel === "press") buzz.press(); else if (feel === "warn") buzz.warn(); onPress(); }}
      style={({ pressed }) => [s.btn, kind === "primary" ? s.primary : kind === "danger" ? s.danger : s.quiet,
        (pressed || disabled) && { opacity: 0.6 }]}>
      <Text style={[s.btnText, kind === "primary" && { color: C.bg }]}>{title}</Text>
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
      {right ? <Text style={[T.body, { color: C.dim }, large && { marginTop: 2 }]}>{right}</Text> : null}
    </View>
  );
}
/* A section title: a heading for VoiceOver's heading rotor. `header={false}` for the few labels
   that are a caption on a value rather than a title. */
export const Label = ({ children, header = true, focusRef }: { children: ReactNode; header?: boolean; focusRef?: Ref<any> }) =>
  <Text ref={focusRef} accessibilityRole={header ? "header" : undefined} style={[T.label, { marginBottom: 8 }]}>{children}</Text>;
const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line, padding: 16, marginHorizontal: 16, marginBottom: 12 },
  btn: { minHeight: 50, borderRadius: 25, alignItems: "center", justifyContent: "center", paddingHorizontal: 22, marginVertical: 6 },
  primary: { backgroundColor: C.text },
  quiet: { backgroundColor: C.card2, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line },
  danger: { backgroundColor: "transparent", borderWidth: 1, borderColor: C.bad },
  btnText: { fontFamily: FONT, fontSize: 17, fontWeight: "700", color: C.text },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.rule },
});
