/* A NOTE ON AN EXERCISE OR ONE OF ITS SETS (index.html openExNote, its "In your own words"
   box). Kept with the session as unote. The web's note chips (form, pain...) and its Body tab
   record are not on the phone yet (handoff/lanes/A.md). */
import { useState } from "react";
import { Text, View } from "react-native";
import { Button, Chip, Field } from "../kit";
import { ETYPE } from "../theme";
import { Sheet } from "./Sheet";

import { SP } from "../tokens";
export function NoteSheet({ name, sets, exNote, setNotes, start, onSave, onClose }: {
  name: string; sets: number; exNote?: string; setNotes: (string | undefined)[]; start: number | null;
  onSave: (si: number | null, text: string) => void; onClose: () => void;
}) {
  const [scope, setScope] = useState<number | null>(start);
  const now = scope == null ? exNote : setNotes[scope];
  const [text, setText] = useState(now || "");
  const pick = (s: number | null) => { setScope(s); setText((s == null ? exNote : setNotes[s]) || ""); };
  const chip = (s: number | null, face: string, label: string) => {
    const on = scope === s;
    const has = !!(s == null ? exNote : setNotes[s]);
    return <Chip key={String(s)} big on={on} testID={`ns-${s == null ? "all" : s}`} label={label + (has ? ", has a note" : "")}
      onPress={() => pick(s)}>{face}{has ? " •" : ""}</Chip>;
  };
  return (
    <Sheet testID="note-sheet" title={name} onClose={onClose}
      sub="Anything worth knowing about this one today? It's kept with the session.">
      <Text style={[ETYPE.label, { marginBottom: SP.sm }]} accessibilityRole="header">This note is about</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm, marginBottom: SP.lg }}>
        {chip(null, "Exercise", "The whole exercise")}
        {Array.from({ length: sets }, (_, i) => chip(i, String(i + 1), `Set ${i + 1}`))}
      </View>
      <Field label="In your own words" testID="note-text" value={text} onChangeText={setText} maxLength={140} placeholder="e.g. bar felt slippery, switched grips"
        accessibilityLabel={scope == null ? `Note on ${name}` : `Note on set ${scope + 1}`} />
      <Button testID="note-save" title="Save note" disabled={!text.trim()} onPress={() => { onSave(scope, text); onClose(); }} />
      {now ? <Button testID="note-remove" kind="quiet" title="Remove this note" onPress={() => { onSave(scope, ""); onClose(); }} /> : null}
      <Button kind="quiet" title="Cancel" onPress={onClose} />
    </Sheet>
  );
}
