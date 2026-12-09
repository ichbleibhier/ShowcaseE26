/* LANE FW 3: ADD A MOVEMENT TO THIS WORKOUT (index.html openAddExercise, its session branch).
   Type it or pick it from the movements you already do (the engine's allExerciseNames). The
   web's suggestion fills in the sets, reps and effort (the same movement elsewhere in your
   plan, else the shape of this day's other work); the sets can be changed. Today only. */
import { useMemo, useState } from "react";
import { Text, View } from "react-native";
import { Button, Field, PressableScale } from "../kit";
import { E, ETYPE } from "../theme";
import { HIT, SP } from "../tokens";
import type { AddSuggestion } from "../../lib/workout";
import { Choice, Sheet } from "./Sheet";

export function AddSheet({ names, suggest, onAdd, onClose }: {
  names: (typed: string) => string[]; suggest: (name: string) => AddSuggestion | null;
  onAdd: (name: string, want: { sets: number; reps: string; rpe: string } | null) => void; onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const [sets, setSets] = useState<number | null>(null);
  const list = useMemo(() => names(q).slice(0, 8), [names, q]);
  const sug = useMemo(() => suggest(q), [suggest, q]);
  const n = sets ?? sug?.sets ?? 3;
  const pick = (name: string) => { setQ(name); setSets(null); };
  return (
    <Sheet testID="add-sheet" title="Add to this workout" onClose={onClose}
      sub="Today only. Your plan stays as it is.">
      <Field label="Movement" testID="add-name" value={q} onChangeText={(t) => { setQ(t); setSets(null); }} placeholder="e.g. Cable Lateral Raise"
        autoCorrect={false} accessibilityLabel="Movement to add" />
      {sug ? (
        <View testID="add-sug" style={{ marginBottom: SP.lg }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: SP.md }}>
            <Step label="One set fewer" face={"−"} testID="add-less" onPress={() => setSets(Math.max(1, n - 1))} />
            <Text testID="add-shape" style={[ETYPE.numXS, { flex: 1, textAlign: "center" }]} accessibilityLabel={`${n} sets of ${sug.reps}${sug.rpe ? ", RPE " + sug.rpe : ""}`}>
              {n} × {sug.reps}{sug.rpe ? ` @ ${sug.rpe}` : ""}</Text>
            <Step label="One set more" face="+" testID="add-more" onPress={() => setSets(Math.min(12, n + 1))} />
          </View>
          {sug.why ? <Text style={[ETYPE.label, { marginTop: SP.sm }]}>{sug.why}</Text> : null}
        </View>
      ) : null}
      <Button testID="add-go" title="Add it" disabled={!q.trim()}
        onPress={() => { onAdd(q.trim(), sug ? { sets: n, reps: sug.reps, rpe: sug.rpe } : null); onClose(); }} />
      {list.length ? <Text style={[ETYPE.label, { marginTop: SP.lg, marginBottom: SP.sm }]} accessibilityRole="header">
        {q.trim() ? "From your movements" : "Movements you already do"}</Text> : null}
      {list.map((name) => <Choice key={name} testID={`add-pick-${name}`} title={name} selected={name === q} onPress={() => pick(name)} />)}
      <Button kind="quiet" title="Cancel" onPress={onClose} />
    </Sheet>
  );
}
function Step({ face, label, onPress, testID }: { face: string; label: string; onPress: () => void; testID: string }) {
  return (
    <PressableScale testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      contentStyle={{ minWidth: HIT, minHeight: HIT, borderRadius: HIT / 2, borderWidth: 1, borderColor: E.hair, alignItems: "center", justifyContent: "center" }}>
      <Text style={ETYPE.bodyStrong}>{face}</Text>
    </PressableScale>
  );
}
