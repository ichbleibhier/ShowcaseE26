/* THE SHEET BEHIND "ADD A SET" (index.html openAddSetSheet). The web asks this as a dropdown off
   the button and keeps a sheet for callers with no button to hang one on; a phone has no dropdown,
   so the sheet is the one place the question is asked, in the web's words. */
import { Text, View } from "react-native";
import { Button } from "../kit";
import { ETYPE } from "../theme";
import { SP } from "../tokens";
import { Choice, Sheet } from "./Sheet";
import type { SetKind } from "./addset";

export function AddSetSheet({ name, kinds, onPick, onClose }: {
  name: string; kinds: SetKind[]; onPick: (k: string) => void; onClose: () => void;
}) {
  return (
    <Sheet testID="addset-sheet" title={`Add a set to ${name}`} onClose={onClose}
      sub="It goes on the end, empty, with nothing filled in. The load is usually the one that just ran out and the app should not pretend to know that.">
      {kinds.map((o) => (
        <Choice key={o.k || "normal"} testID={`addset-${o.k || "normal"}`} title={o.t} sub={o.d}
          onPress={() => { onPick(o.k); onClose(); }} />
      ))}
      {kinds.length === 0 ? <Text style={[ETYPE.callout, { marginBottom: SP.md }]}>Nothing to add a set to.</Text> : null}
      <View style={{ marginTop: SP.sm }}>
        <Button testID="addset-close" kind="quiet" title="Never mind" onPress={onClose} />
      </View>
    </Sheet>
  );
}
