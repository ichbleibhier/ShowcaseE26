/* "BEFORE YOU START" (lane A): the web's advice stack on Today, one hairline row per note, in the family of the
   quiet checks (DueRows). The row says what the note is and its one line; a tap opens the rest. Notes that ask
   something of you carry the accent bar on their opened text, the others stay plain, as the web's bar does. A day with
   nothing to say draws nothing at all. The rules are the engine's (./notes.ts). */
import { useMemo, useState } from "react";
import { Text, View } from "react-native";
import type { State } from "@element26/core";
import { HairlineRow } from "../editorial";
import { ACCENT, E, ETYPE } from "../theme";
import { ED, SP } from "../tokens";
import { todayNoteRows } from "./notes";

export function Notes({ state, wid, now }: { state: State; wid: string | undefined; now: Date }) {
  const rows = useMemo(() => todayNoteRows(state, wid, now), [state, wid, now.getMinutes()]); // eslint-disable-line react-hooks/exhaustive-deps
  const [open, setOpen] = useState<string | null>(null);
  if (!rows.length) return null;
  return (
    <View testID="today-notes" style={{ marginTop: SP.xl }}>
      <View style={{ marginHorizontal: ED.gutter, borderTopWidth: ED.hair, borderTopColor: E.hair }} />
      <Text accessibilityRole="header" style={[ETYPE.label, { marginHorizontal: ED.gutter, marginTop: SP.md }]}>Before you start</Text>
      {rows.map((r) => {
        const isOpen = open === r.key;
        const hasMore = !!r.body;
        return (
          <View key={r.key}>
            <HairlineRow testID={"note-" + r.key} label={r.label} sub={r.line} last={!isOpen}
              spoken={[r.label, r.line, hasMore ? (isOpen ? "expanded" : "collapsed") : ""].filter(Boolean).join(". ")}
              onPress={hasMore ? () => setOpen(isOpen ? null : r.key) : undefined} />
            {isOpen ? (
              <Text testID={"note-body-" + r.key} accessibilityLabel={r.body.replace(/\n+/g, " ")}
                style={[ETYPE.callout, { marginHorizontal: ED.gutter, paddingBottom: SP.lg }, r.act && { borderLeftWidth: 2, borderLeftColor: ACCENT.line, paddingLeft: SP.md }]}>
                {r.body}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
