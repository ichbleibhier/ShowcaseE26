/* A NOTE ON AN EXERCISE OR ONE OF ITS SETS (index.html openExNote, its "In your own words"
   box). Kept with the session as unote. The web's note chips (form, pain...) and its Body tab
   record are not on the phone yet (handoff/lanes/A.md). */
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Button } from "../kit";
import { C, FONT, T } from "../theme";
import { Sheet } from "./Sheet";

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
    return <Pressable key={String(s)} testID={`ns-${s == null ? "all" : s}`} accessibilityRole="button" accessibilityState={{ selected: on }}
      accessibilityLabel={label + (has ? ", has a note" : "")} onPress={() => pick(s)}
      style={{ minHeight: 44, minWidth: 44, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: on ? C.text : C.line,
        alignItems: "center", justifyContent: "center", backgroundColor: on ? C.card2 : "transparent" }}>
      <Text style={T.body}>{face}{has ? " •" : ""}</Text>
    </Pressable>;
  };
  return (
    <Sheet testID="note-sheet" title={name} onClose={onClose}
      sub="Anything worth knowing about this one today? It's kept with the session.">
      <Text style={[T.label, { marginBottom: 6 }]} accessibilityRole="header">This note is about</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
        {chip(null, "Exercise", "The whole exercise")}
        {Array.from({ length: sets }, (_, i) => chip(i, String(i + 1), `Set ${i + 1}`))}
      </View>
      <Text style={[T.label, { marginBottom: 6 }]}>In your own words</Text>
      <TextInput testID="note-text" value={text} onChangeText={setText} maxLength={140} placeholder="e.g. bar felt slippery, switched grips"
        placeholderTextColor={C.faint} accessibilityLabel={scope == null ? `Note on ${name}` : `Note on set ${scope + 1}`}
        style={{ fontFamily: FONT, fontSize: 17, color: C.text, backgroundColor: C.card2, borderRadius: 10, padding: 12, minHeight: 44, marginBottom: 12 }} />
      <Button testID="note-save" title="Save note" disabled={!text.trim()} onPress={() => { onSave(scope, text); onClose(); }} />
      {now ? <Button testID="note-remove" kind="quiet" title="Remove this note" onPress={() => { onSave(scope, ""); onClose(); }} /> : null}
      <Button kind="quiet" title="Cancel" onPress={onClose} />
    </Sheet>
  );
}
