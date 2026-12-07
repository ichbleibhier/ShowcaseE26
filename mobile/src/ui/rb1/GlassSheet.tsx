/* THE ONE SHEET for Today's check-ins and the Workout's note and swap sheets: the kit's glass Sheet (springs up, flick down
   to close) plus what the kit's does not do: the keyboard lifts the content (inputs in a sheet must never sit under it),
   long content scrolls, and the title is read first when it opens (VoiceOver). */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Keyboard, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { Sheet } from "../kit";
import { C, TYPE } from "../theme";
import { SP } from "../tokens";
import { focusElement } from "../a11y";

function useKeyboard(): number {
  const [h, setH] = useState(0);
  useEffect(() => {
    try {
      const a = Keyboard.addListener("keyboardWillShow", (e) => setH(e.endCoordinates?.height ?? 0));
      const b = Keyboard.addListener("keyboardDidShow", (e) => setH(e.endCoordinates?.height ?? 0));
      const c = Keyboard.addListener("keyboardWillHide", () => setH(0));
      const d = Keyboard.addListener("keyboardDidHide", () => setH(0));
      return () => { a.remove(); b.remove(); c.remove(); d.remove(); };
    } catch { return undefined; }
  }, []);
  return h;
}

export function GlassSheet({ open, onClose, testID, title, sub, children }:
  { open: boolean; onClose: () => void; testID?: string; title?: string; sub?: string; children?: ReactNode }) {
  const kb = useKeyboard();
  /* mounted closed, then opened, so a sheet that is created already open still springs up */
  const [vis, setVis] = useState(false);
  useEffect(() => { setVis(open); }, [open]);
  const { height } = useWindowDimensions();
  const head = useRef<any>(null);
  useEffect(() => (open && title ? focusElement(head.current, 250) : undefined), [open, title]);
  return (
    <Sheet visible={vis} onClose={onClose} testID={testID}>
      <View style={{ paddingBottom: kb }}>
        <ScrollView style={{ maxHeight: Math.max(240, (height - kb) * 0.72) }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {title ? <Text ref={head} accessibilityRole="header" style={[TYPE.headline, { marginBottom: sub ? SP.xs : SP.md }]}>{title}</Text> : null}
          {sub ? <Text style={[TYPE.callout, { color: C.dim, marginBottom: SP.lg }]}>{sub}</Text> : null}
          {children}
        </ScrollView>
      </View>
    </Sheet>
  );
}
