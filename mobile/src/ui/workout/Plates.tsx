/* LANE FW 2: PLATE MATHS IN THE WORKOUT. One quiet line under the set you are on, worked out by
   the web's own code (lib/workout.ts Facts, index.html plateLineHTML): what goes on each side
   of the bar for the load in the box, from your plates. Tap it for the whole breakdown. When the
   app cannot count yet, the line says what it still needs (the web's plateGapSay); when that is
   the plates, the sheet takes the answer on the spot, as the web's chips do. */
import { Text, View } from "react-native";
import { router } from "expo-router";
import type { PlateView } from "../../lib/workout";
import { Button, Chip, PressableScale } from "../kit";
import { E, ETYPE } from "../theme";
import { ED, HIT, SP } from "../tokens";
import { Sheet } from "./Sheet";

export function PlateLine({ ei, v, onOpen }: { ei: number; v: PlateView; onOpen: () => void }) {
  if (v.kind === "none" || !v.line) return null;
  if (v.kind === "bw") return (
    <Text testID={`plate-${ei}`} style={[ETYPE.label, { marginTop: SP.xs, marginBottom: SP.xs }]}>{v.line}</Text>
  );
  const gap = v.kind === "gap";
  return (
    <PressableScale testID={`plate-${ei}`} accessibilityRole="button" onPress={onOpen} scale={false} feel="tap"
      accessibilityLabel={v.line} accessibilityHint={gap ? "Opens what the app still needs to count the plates" : "Opens the plates for each side"}
      style={{ alignSelf: "stretch" }} contentStyle={{ minHeight: HIT, justifyContent: "center", paddingVertical: SP.xs }}>
      <Text style={ETYPE.label}>
        {v.line}<Text style={{ color: E.ink, textDecorationLine: "underline" }}>{gap ? " Set it up" : " Plates"}</Text>
      </Text>
    </PressableScale>
  );
}

/* the plates on one side, drawn flat: a block per plate, its height by its weight, heaviest
   nearest the bar. No colours, no shine: the numbers under them are the point. */
function Sleeve({ v }: { v: PlateView }) {
  const side = v.say ? v.say.side : [];
  const top = Math.max(1, ...side.map((r) => r.w));
  const blocks = side.flatMap((r) => Array.from({ length: r.n }, () => r.w));
  return (
    <View testID="plate-art" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={{ flexDirection: "row", alignItems: "center", height: 96, marginBottom: SP.lg }}>
      <View style={{ width: 36, height: 8, backgroundColor: E.ink3, borderRadius: 2 }} />
      {blocks.map((w, i) => (
        <View key={i} style={{ width: 14, marginRight: 3, height: Math.max(28, Math.round(96 * Math.sqrt(w / top))), borderRadius: 3,
          borderWidth: ED.hair, borderColor: E.ink2, backgroundColor: E.raise }} />
      ))}
      <View style={{ flex: 1, height: 8, backgroundColor: E.ink3, borderRadius: 2, marginLeft: blocks.length ? 0 : SP.xs }} />
    </View>
  );
}

export function PlateSheet({ v, name, unit, where, onClose, onPlateStep }: {
  v: PlateView; name: string; unit: "lb" | "kg"; where: string; onClose: () => void; onPlateStep: (step: number) => void;
}) {
  if (v.kind === "gap") {
    const steps = unit === "kg" ? [0.5, 1.25, 2.5, 5] : [1.25, 2.5, 5, 10];
    return (
      <Sheet testID="plate-sheet" title="Counting the plates" sub={v.line} onClose={onClose}>
        {v.needPlates ? <>
          <Text style={[ETYPE.label, { marginBottom: SP.sm }]} accessibilityRole="header">Smallest plate you can put on each side</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm, marginBottom: SP.lg }}>
            {steps.map((s) => <Chip key={s} big testID={`plate-step-${s}`} label={`${s} ${unit}`} onPress={() => { onPlateStep(s); onClose(); }}>{String(s)}</Chip>)}
          </View>
        </> : null}
        <Button testID="plate-settings" kind="quiet" title="Gyms and equipment in Settings" onPress={() => { onClose(); router.push("/settings"); }} />
        <Button kind="quiet" title="Close" onPress={onClose} />
      </Sheet>
    );
  }
  const s = v.say;
  if (!s) return null;
  const perSide = s.side.map((r) => (r.n > 1 ? `${r.n} × ${r.face}` : r.face));
  return (
    <Sheet testID="plate-sheet" title={s.total}
      sub={`${name}, from the plates ${where ? "at " + where : "you have"}.`} onClose={onClose}>
      <Sleeve v={v} />
      {s.bar ? <Row k="Bar" v={s.bar} testID="plate-bar" /> : <Row k="Bar" v="not counted: the box holds the plates" testID="plate-bar" />}
      <Row k="Each side" v={perSide.length ? perSide.join(" + ") : "nothing, the bar on its own"} testID="plate-side" strong />
      {s.short ? <Text testID="plate-short" style={[ETYPE.callout, { marginTop: SP.md }]}>
        Your plates cannot make it exactly: that is {s.short} a side short. Load what is listed, or change the box.</Text> : null}
      <Button kind="quiet" title="Close" onPress={onClose} />
    </Sheet>
  );
}
function Row({ k, v, strong, testID }: { k: string; v: string; strong?: boolean; testID?: string }) {
  return (
    <View testID={testID} accessible accessibilityLabel={`${k}: ${v}`}
      style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: SP.md, paddingVertical: SP.md, borderBottomWidth: ED.hair, borderBottomColor: E.hair }}>
      <Text style={ETYPE.label}>{k}</Text>
      <Text style={[strong ? ETYPE.bodyStrong : ETYPE.body, { flexShrink: 1, textAlign: "right" }]}>{v}</Text>
    </View>
  );
}
