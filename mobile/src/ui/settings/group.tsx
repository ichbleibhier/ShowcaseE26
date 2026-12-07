/* A settings group on a sub-page (lane RP3): a sentence-case label over a hairline, then its content at the editorial gutter.
   No surface, no card. `Card` and `Label` keep their old names so each page reads as it did. */
import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { E, ETYPE } from "../theme";
import { ED, SP } from "../tokens";

export function Card({ children }: { children: ReactNode }) {
  return <View style={{ marginTop: SP.xl, marginHorizontal: ED.gutter, paddingTop: SP.md, borderTopWidth: ED.hair, borderTopColor: E.hair }}>{children}</View>;
}
export function Label({ children }: { children: ReactNode }) {
  return <Text accessibilityRole="header" style={[ETYPE.label, { marginBottom: SP.sm }]}>{children}</Text>;
}
