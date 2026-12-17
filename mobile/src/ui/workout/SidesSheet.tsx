/* WHICH SIDE, AND WHAT IT TRAINS (index.html openSidesPicker and openExerciseIntro). The sides
   picker says how a movement is done: both together, one limb at a time (every set marked L or R),
   or crossover. The intro is the first-meeting sheet: which muscles the movement trains, in the
   engine's own weights, where that came from, and, when the movement has a slot in the session,
   how its sides are done with a way to change it. Both are the web's words. */
import { useState } from "react";
import { Text, View } from "react-native";
import { Button } from "../kit";
import { E, ETYPE } from "../theme";
import { ED, SP } from "../tokens";
import { Choice, Sheet } from "./Sheet";
import type { IntroFacts, SidesFacts, SidesMode } from "./barkit";

export function SidesSheet({ facts, onPick, onClose }: { facts: SidesFacts; onPick: (m: SidesMode) => void; onClose: () => void }) {
  return (
    <Sheet testID="sides-sheet" title={facts.name} onClose={onClose}
      sub="How is this one done? It decides whether every set gets marked L or R, and whether your weaker side is compared with your stronger one.">
      <Choice testID="sides-both" selected={facts.cur === ""} title="Both together" sub="One set covers both sides. A barbell squat, a bench press, a pulldown." onPress={() => onPick("")} />
      <Choice testID="sides-side" selected={facts.cur === "side"} title={`One ${facts.limb} at a time`} sub="Each set is one side, labelled L or R, alternating down the sets." onPress={() => onPick("side")} />
      <Choice testID="sides-cross" selected={facts.cur === "cross"} title="Crossover" sub="Both arms work, but one crosses over the other, like a reverse delt fly." onPress={() => onPick("cross")} />
      <Button testID="sides-cancel" kind="quiet" title="Cancel" onPress={onClose} />
    </Sheet>
  );
}

/* `sides` is present when the movement has a slot in the session: its line, and a Change that opens
   the picker (the sheet swaps to it and back, as the web does). `onEditMuscles` is offered only
   where the app has somewhere to send it. */
export function IntroSheet({ name, head, facts, sides, onPickSides, onEditMuscles, onClose }: {
  name: string; head?: string; facts: IntroFacts; sides?: SidesFacts | null; onPickSides?: (m: SidesMode) => void;
  onEditMuscles?: () => void; onClose: () => void;
}) {
  const [picking, setPicking] = useState(false);
  if (picking && sides && onPickSides) {
    return <SidesSheet facts={sides} onPick={(m) => { onPickSides(m); setPicking(false); }} onClose={() => setPicking(false)} />;
  }
  return (
    <Sheet testID="intro-sheet" title={head || name} onClose={onClose}>
      {facts.known ? <>
        <View testID="intro-mainly" accessible accessibilityLabel={`Mainly: ${facts.prime.join(", ") || "nothing placed"}`}
          style={{ flexDirection: "row", justifyContent: "space-between", gap: SP.md, paddingVertical: SP.md, borderBottomWidth: ED.hair, borderBottomColor: E.hair }}>
          <Text style={ETYPE.label}>Mainly</Text>
          <Text style={[ETYPE.bodyStrong, { flexShrink: 1, textAlign: "right" }]}>{facts.prime.join(", ") || "Nothing placed"}</Text>
        </View>
        {facts.also.length ? (
          <View testID="intro-also" accessible accessibilityLabel={`Also: ${facts.also.map((a) => `${a.name} ${a.pct} percent`).join(", ")}`}
            style={{ flexDirection: "row", justifyContent: "space-between", gap: SP.md, paddingVertical: SP.md, borderBottomWidth: ED.hair, borderBottomColor: E.hair }}>
            <Text style={ETYPE.label}>Also</Text>
            <Text style={[ETYPE.body, { flexShrink: 1, textAlign: "right" }]}>{facts.also.map((a) => `${a.name} (${a.pct}%)`).join(", ")}</Text>
          </View>
        ) : null}
        <Text testID="intro-src" style={[ETYPE.label, { marginTop: SP.md }]}>{facts.srcLine}</Text>
      </> : <Text testID="intro-unknown" style={ETYPE.callout}>{facts.srcLine}</Text>}
      {sides ? (
        <View testID="intro-sides" style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: SP.md, marginTop: SP.lg }}>
          <View style={{ flexShrink: 1 }}>
            <Text style={ETYPE.label}>Sides</Text>
            <Text style={ETYPE.body}>{sides.line}</Text>
          </View>
          {onPickSides ? <Button testID="intro-sides-change" kind="quiet" title="Change" onPress={() => setPicking(true)} /> : null}
        </View>
      ) : null}
      <View style={{ marginTop: SP.lg }}>
        <Button testID="intro-ok" title={facts.known ? "That's right" : "OK"} onPress={onClose} />
        {onEditMuscles ? <Button testID="intro-fix" kind="quiet" title={facts.known ? "Change what it trains" : "Set what it trains"} onPress={onEditMuscles} /> : null}
      </View>
    </Sheet>
  );
}
