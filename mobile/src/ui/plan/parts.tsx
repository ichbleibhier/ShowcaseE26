/* Small pieces the plan screens share: a labelled field, a note, a 44-point pill button, the back bar.
   Editorial + liquid shapes (lane RP2): flat outlines, the cream pill only for a selected state, the coral outline for danger,
   the day or editor's name as a big lowercase word. They sit on the kit (Field, PressableScale). */
import { Text, View, type KeyboardTypeOptions } from "react-native";
import { E, ETYPE } from "../theme";
import { Field as KitField, PressableScale } from "../kit";
import { useLargeText } from "../a11y";
import { ED, SP } from "../tokens";
import { displayText } from "../editorial";

export function Field({ label, value, onChange, placeholder, keyboard, testID, hint }:
  { label: string; value: string; onChange: (v: string) => void; placeholder?: string; keyboard?: KeyboardTypeOptions; testID?: string; hint?: string }) {
  return <KitField label={label} value={value} onChangeText={onChange} placeholder={placeholder} keyboardType={keyboard} testID={testID} accessibilityHint={hint} />;
}
export function Note({ children }: { children: string }) { return <Text style={[ETYPE.callout, { marginBottom: SP.md }]}>{children}</Text>; }
/* a short pill button, at least 44 x 44. `selected` is the cream state, `danger` the coral outline. */
export function Mini({ title, label, onPress, disabled, danger, testID, selected }:
  { title: string; label?: string; onPress: () => void; disabled?: boolean; danger?: boolean; testID?: string; selected?: boolean }) {
  const large = useLargeText();
  return (
    <PressableScale testID={testID} accessibilityRole="button" accessibilityLabel={label || title} accessibilityState={{ disabled: !!disabled, selected }}
      disabled={disabled} onPress={onPress}
      style={{ marginRight: large ? 0 : SP.sm, marginBottom: SP.sm, alignSelf: "flex-start" }}
      contentStyle={{ minHeight: 44, minWidth: 44, paddingHorizontal: SP.lg, borderRadius: 999, alignItems: "center", justifyContent: "center", borderCurve: "continuous", borderWidth: 1,
        backgroundColor: selected ? E.ink : "transparent", borderColor: selected ? E.ink : danger ? "rgba(255,122,110,.5)" : E.hair }}>
      <Text style={[ETYPE.bodyStrong, { fontSize: 15, color: selected ? E.bg : danger ? E.danger : E.ink }]}>{title}</Text>
    </PressableScale>
  );
}
export function BackBar({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={{ paddingHorizontal: ED.gutter, paddingTop: SP.sm, paddingBottom: SP.md }}>
      <Mini title={"‹ Plan"} label="Back to the plan" onPress={onBack} testID="plan-back" />
      <Text accessibilityRole="header" accessibilityLabel={title} maxFontSizeMultiplier={1.15} style={[title.length < 14 ? ETYPE.displayM : ETYPE.displayS, { marginTop: SP.xs, textTransform: "lowercase" }]}>{displayText(title)}</Text>
    </View>
  );
}
