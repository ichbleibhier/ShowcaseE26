/* LANE FW 3: TRAINING SOMEWHERE ELSE TODAY (index.html openTravel). Say what the place has, see
   what changes before anything does, then switch. Each movement the room cannot do, and that
   you have not started, becomes the library's nearest one it can (the web's travelPlan and
   applyTravel). Today only: the plan is not touched and anything logged stays as it is. */
import { useMemo, useState } from "react";
import { Text, View } from "react-native";
import { Button, Chip } from "../kit";
import { E, ETYPE } from "../theme";
import { ED, SP } from "../tokens";
import type { TravelRow } from "../../lib/workout";
import { Sheet } from "./Sheet";

export function TravelSheet({ start, kit, preview, onApply, onClose }: {
  start: string[]; kit: { gear: { k: string; t: string }[]; presets: { k: string; t: string; g: string[] }[] };
  preview: (gear: string[]) => TravelRow[]; onApply: (gear: string[]) => void; onClose: () => void;
}) {
  const [gear, setGear] = useState<string[]>(start);
  const rows = useMemo(() => preview(gear), [preview, gear]);
  const changing = rows.filter((r) => !r.keep && r.to);
  const stuck = rows.filter((r) => r.stuck);
  const same = (g: string[]) => g.length === gear.length && g.every((k) => gear.includes(k));
  const toggle = (k: string) => setGear(gear.includes(k) ? gear.filter((x) => x !== k) : [...gear, k]);
  return (
    <Sheet testID="travel-sheet" title="What has this place got?" onClose={onClose}
      sub="Today only. Your plan is not touched, and anything you have already logged stays as it is.">
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm, marginBottom: SP.lg }}>
        {kit.presets.map((p) => <Chip key={p.k} big on={same(p.g)} testID={`tv-p-${p.k}`} label={p.t} onPress={() => setGear(p.g.slice())}>{p.t}</Chip>)}
      </View>
      <Text style={[ETYPE.label, { marginBottom: SP.sm }]} accessibilityRole="header">Or pick what is there</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm, marginBottom: SP.lg }}>
        {kit.gear.map((g) => <Chip key={g.k} on={gear.includes(g.k)} testID={`tv-g-${g.k}`} label={`${g.t}${gear.includes(g.k) ? ", here" : ""}`} onPress={() => toggle(g.k)}>{g.t}</Chip>)}
      </View>
      <Text testID="tv-head" style={[ETYPE.bodyStrong, { marginBottom: SP.xs }]} accessibilityRole="header">
        {changing.length ? `Today's session, ${changing.length} ${changing.length === 1 ? "change" : "changes"}` : "Today's session: nothing to change"}</Text>
      {rows.map((r) => (
        <View key={r.i} testID={`tv-r-${r.i}`} accessible
          accessibilityLabel={r.keep ? `${r.name}, ${r.started ? "already started" : "stays"}` : r.to ? `${r.name} becomes ${r.to}` : `${r.name}, nothing here for it`}
          style={{ flexDirection: "row", justifyContent: "space-between", gap: SP.md, paddingVertical: SP.sm, borderBottomWidth: ED.hair, borderBottomColor: E.hair }}>
          <View style={{ flexShrink: 1 }}>
            <Text style={[ETYPE.body, !r.keep && r.to ? { color: E.ink3, textDecorationLine: "line-through" } : null]}>{r.name}</Text>
            {!r.keep && r.to ? <Text style={ETYPE.bodyStrong}>{r.to}</Text> : null}
          </View>
          <Text style={[ETYPE.label, { textAlign: "right" }]}>{r.keep ? (r.started ? "already started" : "stays") : r.to ? r.toGear : "nothing here for it"}</Text>
        </View>
      ))}
      {stuck.length ? <Text testID="tv-stuck" style={[ETYPE.callout, { marginTop: SP.md }]}>
        {stuck.length === 1 ? "One movement has" : `${stuck.length} movements have`} nothing in this room that trains the same thing. {stuck.length === 1 ? "It is" : "They are"} left
        as {stuck.length === 1 ? "it is" : "they are"}: do what you can, or switch {stuck.length === 1 ? "it" : "them"} by hand.</Text> : null}
      <View style={{ marginTop: SP.lg }}>
        <Button testID="tv-go" title={changing.length ? `Switch ${changing.length} for today` : "Nothing to switch"} disabled={!changing.length}
          onPress={() => { onApply(gear); onClose(); }} />
        <Button kind="quiet" title="Cancel" onPress={onClose} />
      </View>
    </Sheet>
  );
}
