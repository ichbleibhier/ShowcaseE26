/* Dev builds only: Settings shows this link, which opens the style guide full screen.
   It is a modal, not a route, so release builds have no path to it. */
import { useState } from "react";
import { Modal, Text, View } from "react-native";
import { PressableScale } from "../kit";
import { C, TYPE } from "../theme";
import { SP } from "../tokens";
import StyleGuide from "./StyleGuide";

export function DevKitLink() {
  const [open, setOpen] = useState(false);
  if (!__DEV__) return null;
  return (
    <View style={{ alignItems: "center" }}>
      <PressableScale testID="open-dev-kit" accessibilityRole="button" accessibilityLabel="Style guide, dev builds only" onPress={() => setOpen(true)} style={{ paddingVertical: SP.sm }}>
        <Text style={[TYPE.caption, { color: C.faint }]}>style guide (dev only)</Text>
      </PressableScale>
      <Modal visible={open} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setOpen(false)}>
        <StyleGuide />
        <PressableScale testID="close-dev-kit" accessibilityRole="button" accessibilityLabel="Close the style guide" onPress={() => setOpen(false)}
          style={{ position: "absolute", top: 56, right: SP.lg, padding: SP.sm }}>
          <Text style={[TYPE.body, { color: C.text }]}>Close</Text>
        </PressableScale>
      </Modal>
    </View>
  );
}
