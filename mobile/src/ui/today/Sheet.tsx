/* A bottom sheet for Today's questions (rest, sleep, energy). One Modal, a dim backdrop, the
   content, and a close that reads as "Skip" in each caller's own words. */
import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { C } from "../theme";

import { SP } from "../tokens";
export function Sheet({ open, onClose, children, testID }: { open: boolean; onClose: () => void; children: ReactNode; testID?: string }) {
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} accessibilityViewIsModal>
      <View style={s.wrap} testID={testID}>
        <Pressable style={s.back} onPress={onClose} accessible={false} importantForAccessibility="no" />
        <View style={s.sheet}>{children}</View>
      </View>
    </Modal>
  );
}
const s = StyleSheet.create({
  wrap: { flex: 1, justifyContent: "flex-end" },
  back: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,.6)" },
  sheet: { backgroundColor: C.card, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: SP.xl, paddingBottom: 34, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line },
});
