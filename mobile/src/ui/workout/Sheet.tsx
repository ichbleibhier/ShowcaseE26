/* A bottom sheet in the look of finished.tsx's AskSheet: tapping outside closes it, the title
   is read first. */
import { useEffect, useRef, type ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text } from "react-native";
import { C, T } from "../theme";
import { focusElement } from "../a11y";

import { R, SP } from "../tokens";
export function Sheet({ title, sub, onClose, children, testID }: { title: string; sub?: string; onClose: () => void; children: ReactNode; testID?: string }) {
  const head = useRef<any>(null);
  useEffect(() => focusElement(head.current, 250), []);
  return (
    <Modal transparent animationType="slide" visible onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Pressable testID={(testID || "sheet") + "-bg"} style={{ flex: 1, backgroundColor: "rgba(0,0,0,.55)", justifyContent: "flex-end" }} onPress={onClose}
          accessible={false} importantForAccessibility="no">
          <Pressable testID={testID} onPress={() => {}} accessibilityViewIsModal
            style={{ backgroundColor: C.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: "85%" }}>
            <ScrollView contentContainerStyle={{ padding: SP.xl, paddingBottom: 36 }} keyboardShouldPersistTaps="handled">
              <Text ref={head} style={[T.h2, { marginBottom: SP.sm }]} accessibilityRole="header">{title}</Text>
              {sub ? <Text style={[T.body, { color: C.dim, marginBottom: SP.lg }]}>{sub}</Text> : null}
              {children}
            </ScrollView>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}
/* a choice in a sheet: a full-width row, 44 pt or more */
export function Choice({ title, sub, onPress, testID, selected }: { title: string; sub?: string; onPress: () => void; testID?: string; selected?: boolean }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityState={selected != null ? { selected } : undefined}
      accessibilityLabel={sub ? `${title}. ${sub}` : title} onPress={onPress}
      style={{ minHeight: 44, paddingVertical: SP.md, paddingHorizontal: SP.lg, borderRadius: R.control, borderWidth: 1,
        borderColor: selected ? C.text : C.line, marginBottom: SP.sm, justifyContent: "center" }}>
      <Text style={[T.body, { fontWeight: "700" }]}>{title}</Text>
      {sub ? <Text style={[T.small, { marginTop: 2 }]}>{sub}</Text> : null}
    </Pressable>
  );
}
