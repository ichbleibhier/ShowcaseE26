/* A choice as a hairline row with a cream check (lane RP3): the first-run steps and the plan builder's answers. No card, no tint.
   One VoiceOver element (radio, or checkbox where several can be on). The row's own label is `title`, `sub` sits under it. */
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { PressableScale } from "../kit";
import { E, EFONT, ETYPE } from "../theme";
import { ED, SP } from "../tokens";
import { joinLabel } from "../a11y";

export function CheckDisc({ on, size = 26 }: { on: boolean; size?: number }) {
  return (
    <View importantForAccessibility="no" accessibilityElementsHidden style={[s.disc, { width: size, height: size, borderRadius: size / 2 }, on && { backgroundColor: E.ink, borderColor: E.ink }]}>
      <Text style={[s.tick, on && { color: E.bg }]}>{on ? "✓" : ""}</Text>
    </View>
  );
}
export function ChoiceRow({ title, sub, on, multi, onPress, testID, lead, spoken }: { title: string; sub?: string; on: boolean; multi?: boolean; onPress: () => void; testID?: string; lead?: ReactNode; spoken?: string }) {
  return (
    <PressableScale onPress={onPress} accessibilityRole={multi ? "checkbox" : "radio"} feel="select" scale={false}
      accessibilityState={multi ? { checked: on } : { selected: on }} accessibilityLabel={spoken ?? joinLabel([title, sub])} testID={testID}>
      <View style={s.row}>
        {lead}
        <View style={{ flex: 1 }}>
          <Text style={[ETYPE.bodyStrong, on && { color: E.ink }, !on && { color: E.ink2 }]}>{title}</Text>
          {sub ? <Text style={[ETYPE.label, { marginTop: 2 }]}>{sub}</Text> : null}
        </View>
        <CheckDisc on={on} />
      </View>
    </PressableScale>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: SP.md, minHeight: 60, paddingVertical: ED.rowPad, borderBottomWidth: ED.hair, borderBottomColor: E.hair },
  disc: { alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: E.ink3 },
  tick: { textAlign: "center", fontFamily: EFONT.body, fontSize: 14, fontWeight: "700", color: E.ink3 },
});
