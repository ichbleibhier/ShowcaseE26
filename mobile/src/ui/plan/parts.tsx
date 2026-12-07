/* Small pieces the plan screens share: a labelled field, a note, a 44-point glass pill button, the back bar.
   Redesign RB2: they sit on the kit now (Field, PressableScale), so the editors share the app's glass and press feel. */
import { Text, View, type KeyboardTypeOptions } from "react-native";
import { SEM, TYPE, GLASS, INK, C } from "../theme";
import { Field as KitField, PressableScale } from "../kit";
import { useLargeText } from "../a11y";
import { GUTTER, SP } from "../tokens";

export function Field({ label, value, onChange, placeholder, keyboard, testID, hint }:
  { label: string; value: string; onChange: (v: string) => void; placeholder?: string; keyboard?: KeyboardTypeOptions; testID?: string; hint?: string }) {
  return <KitField label={label} value={value} onChangeText={onChange} placeholder={placeholder} keyboardType={keyboard} testID={testID} accessibilityHint={hint} />;
}
export function Note({ children }: { children: string }) { return <Text style={[TYPE.callout, { marginBottom: SP.md }]}>{children}</Text>; }
/* a short glass pill button, at least 44 x 44. `selected` is the cream state, `danger` the coral glow. */
export function Mini({ title, label, onPress, disabled, danger, testID, selected }:
  { title: string; label?: string; onPress: () => void; disabled?: boolean; danger?: boolean; testID?: string; selected?: boolean }) {
  const large = useLargeText();
  return (
    <PressableScale testID={testID} accessibilityRole="button" accessibilityLabel={label || title} accessibilityState={{ disabled: !!disabled, selected }}
      disabled={disabled} onPress={onPress}
      style={{ marginRight: large ? 0 : SP.sm, marginBottom: SP.sm, alignSelf: "flex-start" }}
      contentStyle={{ minHeight: 44, minWidth: 44, paddingHorizontal: SP.lg, borderRadius: 999, alignItems: "center", justifyContent: "center", borderCurve: "continuous", borderWidth: 1,
        backgroundColor: selected ? C.text : danger ? SEM.bad.fill : GLASS.thin.tint,
        borderColor: selected ? C.text : danger ? SEM.bad.line : GLASS.regular.border }}>
      <Text style={[TYPE.bodyStrong, { fontSize: 15, color: selected ? C.bg : danger ? SEM.bad.ink : C.text }]}>{title}</Text>
    </PressableScale>
  );
}
export function BackBar({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={{ paddingHorizontal: GUTTER, paddingTop: SP.sm, paddingBottom: SP.xs }}>
      <Mini title={"‹ Plan"} label="Back to the plan" onPress={onBack} testID="plan-back" />
      <Text accessibilityRole="header" style={[TYPE.title, { marginTop: SP.xs, color: INK.one }]}>{title}</Text>
    </View>
  );
}
