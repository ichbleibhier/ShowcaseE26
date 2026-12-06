/* Small pieces the plan screens share: a labelled field, and a 44-point icon-sized button. */
import { Pressable, Text, TextInput, View, type KeyboardTypeOptions } from "react-native";
import { C, FONT, T } from "../theme";
import { useLargeText } from "../a11y";

export function Field({ label, value, onChange, placeholder, keyboard, testID, hint }:
  { label: string; value: string; onChange: (v: string) => void; placeholder?: string; keyboard?: KeyboardTypeOptions; testID?: string; hint?: string }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={[T.label, { marginBottom: 6 }]}>{label}</Text>
      <TextInput testID={testID} accessibilityLabel={label} accessibilityHint={hint} value={value} onChangeText={onChange}
        placeholder={placeholder} placeholderTextColor={C.faint} keyboardType={keyboard}
        style={{ minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card2, color: C.text, fontFamily: FONT, fontSize: 17, paddingHorizontal: 12 }} />
    </View>
  );
}
export function Note({ children }: { children: string }) { return <Text style={[T.small, { marginBottom: 12 }]}>{children}</Text>; }
/* a short text button, at least 44 x 44 */
export function Mini({ title, label, onPress, disabled, danger, testID, selected }:
  { title: string; label?: string; onPress: () => void; disabled?: boolean; danger?: boolean; testID?: string; selected?: boolean }) {
  const large = useLargeText();
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label || title} accessibilityState={{ disabled: !!disabled, selected }}
      disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({ minHeight: 44, minWidth: 44, paddingHorizontal: 12, borderRadius: 22, alignItems: "center", justifyContent: "center",
        borderWidth: 1, borderColor: danger ? C.bad : selected ? C.text : C.line, backgroundColor: C.card2, opacity: disabled ? 0.4 : pressed ? 0.6 : 1, marginRight: large ? 0 : 6, marginBottom: 6 })}>
      <Text style={[T.body, { fontSize: 15, color: danger ? C.bad : C.text }]}>{title}</Text>
    </Pressable>
  );
}
export function BackBar({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 }}>
      <Mini title={"‹ Plan"} label="Back to the plan" onPress={onBack} testID="plan-back" />
      <Text accessibilityRole="header" style={[T.h2, { marginTop: 6 }]}>{title}</Text>
    </View>
  );
}
