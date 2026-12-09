/* THE FIRST-RUN TOUR (lane FG): five plain cards, one at a time, full screen. Next and Skip, nothing else to
   learn; a fade between cards and no other motion. Rules and words: ./tour.ts. */
import { useState } from "react";
import { Modal, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as buzz from "../../lib/haptics";
import { Button } from "../kit";
import { DisplayWord, PrimaryButton } from "../editorial";
import { E, ETYPE } from "../theme";
import { ED, SP } from "../tokens";
import { TOUR_STEPS } from "./tour";

export function Tour({ visible, onDone }: { visible: boolean; onDone: (finished: boolean) => void }) {
  const insets = useSafeAreaInsets();
  const [i, setI] = useState(0);
  if (!visible) return null;
  const step = TOUR_STEPS[i];
  const last = i === TOUR_STEPS.length - 1;
  const end = (finished: boolean) => { setI(0); onDone(finished); };
  return (
    <Modal visible animationType="fade" presentationStyle="fullScreen" onRequestClose={() => end(false)}>
      <View testID="tour" style={{ flex: 1, backgroundColor: E.bg, paddingTop: insets.top + SP.lg, paddingBottom: insets.bottom + SP.xl, paddingHorizontal: ED.gutter }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={ETYPE.meta} testID="tour-count" accessibilityLabel={`Step ${i + 1} of ${TOUR_STEPS.length}`}>{i + 1} of {TOUR_STEPS.length}</Text>
          {!last ? <Button testID="tour-skip" kind="quiet" title="Skip" onPress={() => end(false)} /> : null}
        </View>
        <View key={step.key} style={{ flex: 1, justifyContent: "center" }} testID={"tour-step-" + step.key}>
          <DisplayWord word={step.word} size="xl" label={step.title} />
          <Text style={[ETYPE.title, { marginTop: SP.xl, fontSize: 22, lineHeight: 28 }]}>{step.title}</Text>
          <Text style={[ETYPE.body, { marginTop: SP.md, color: E.ink2 }]}>{step.text}</Text>
        </View>
        {/* where you are: one short line per card, the current one in cream */}
        <View style={{ flexDirection: "row", gap: SP.xs, marginBottom: SP.lg }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {TOUR_STEPS.map((s, k) => <View key={s.key} style={{ flex: 1, height: 2, borderRadius: 1, backgroundColor: k <= i ? E.ink : E.hair }} />)}
        </View>
        <PrimaryButton testID="tour-next" title={last ? "Start training" : "Next"} block
          onPress={() => { buzz.tap(); if (last) end(true); else setI(i + 1); }} />
        {i > 0 ? <View style={{ alignSelf: "center", marginTop: SP.sm }}><Button testID="tour-back" kind="quiet" title="Back" onPress={() => setI(i - 1)} /></View> : null}
      </View>
    </Modal>
  );
}
