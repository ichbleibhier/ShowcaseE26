/* The cycle strip on Today: one plate per slot of the split's layout (P1 B1 L1 rest …), the
   one you are on ringed, finished ones ticked, and a line under it saying how far through
   the cycle you are. Read only, as the web's strip is for a scheduled plan. */
import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { State } from "@element26/core";
import { cycleOf, plateLabel } from "./cycle";
import { Card, Label } from "../kit";
import { C, FONT, T } from "../theme";

import { FS, R, SP } from "../tokens";
export function CycleStrip({ state, now }: { state: State; now?: Date }) {
  const c = cycleOf(state, now);
  if (!c) return null;
  return (
    <Card>
      <Label>Your cycle</Label>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} testID="cycle-strip" accessibilityLabel="The training cycle">
        <View style={{ flexDirection: "row", gap: SP.sm }}>
          {c.plates.map((p) => (
            <View key={p.slot} testID={"plate-" + p.slot} accessible accessibilityLabel={plateLabel(p)}
              style={[s.plate, p.kind === "rest" && s.rest, p.current && s.cur, p.past && s.past]}>
              <Text style={[s.name, p.kind === "rest" && { color: C.dim }, p.past && s.pastName]}>{p.kind === "rest" ? "Rest" : p.short}{p.done ? " ✓" : ""}</Text>
              <Text style={[s.wd, p.past && s.pastWd]}>{p.weekday}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
      <Text style={[T.small, { marginTop: SP.md }]} testID="cycle-line">{c.line}</Text>
    </Card>
  );
}
const s = StyleSheet.create({
  plate: { minWidth: 56, paddingVertical: SP.md, paddingHorizontal: SP.md, borderRadius: R.control, alignItems: "center", backgroundColor: C.card2, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line },
  rest: { backgroundColor: "transparent", borderStyle: "dashed" },
  /* "already passed" without whole-plate opacity (it dropped the weekday to 2.24:1): the plate is
     flatter (no card2 fill) and its text keeps a solid colour that clears 4.5:1; the tick and the
     spoken label carry the state */
  past: { backgroundColor: "transparent" },
  pastName: { color: C.dim },
  pastWd: { color: C.dim },
  cur: { borderWidth: 2, borderColor: C.text },
  name: { fontFamily: FONT, fontSize: FS.body, fontWeight: "700", color: C.text },
  wd: { fontFamily: FONT, fontSize: 11, color: C.faint, marginTop: 2 },
});
