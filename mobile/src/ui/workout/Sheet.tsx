/* The Workout's sheets (note, swap, why): the kit Sheet with the keyboard lift, and a choice row. */
import type { ReactNode } from "react";
import { StyleSheet, Text } from "react-native";
import { PressableScale, Sheet as KitSheet } from "../kit";
import { E, ETYPE } from "../theme";
import { HIT, R, SP } from "../tokens";

export function Sheet({ title, sub, onClose, children, testID }: { title: string; sub?: string; onClose: () => void; children: ReactNode; testID?: string }) {
  return <KitSheet keyboard visible onClose={onClose} testID={testID} title={title} sub={sub}>{children}</KitSheet>;
}
/* a choice in a sheet: a full-width glass row, 44 pt or more, that dims instead of shrinking */
export function Choice({ title, sub, onPress, testID, selected }: { title: string; sub?: string; onPress: () => void; testID?: string; selected?: boolean }) {
  return (
    <PressableScale testID={testID} accessibilityRole="button" accessibilityState={selected != null ? { selected } : undefined}
      accessibilityLabel={sub ? `${title}. ${sub}` : title} onPress={onPress} scale={false} style={{ marginBottom: SP.sm }}
      contentStyle={[s.row, selected ? { backgroundColor: E.raise, borderColor: E.ink2 } : null]}>
      <Text style={ETYPE.bodyStrong}>{title}</Text>
      {sub ? <Text style={[ETYPE.label, { marginTop: 2 }]}>{sub}</Text> : null}
    </PressableScale>
  );
}
const s = StyleSheet.create({
  row: { minHeight: HIT, paddingVertical: SP.md, paddingHorizontal: SP.lg, borderRadius: R.inner, borderCurve: "continuous", borderWidth: StyleSheet.hairlineWidth,
    borderColor: E.hair, backgroundColor: "transparent", justifyContent: "center" },
});
