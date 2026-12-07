/* SETTINGS CONTROLS (lane H): the web's sdSeg (one choice from a few, with a line under the chosen
   one) and sdTog (a switch with its explanation), as phone controls. Each choice is a 44 pt target
   read by VoiceOver as "name, selected". */
import type { ReactNode } from "react";
import * as buzz from "../../lib/haptics";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { C, FONT, T } from "../theme";

export interface Opt { v: string; t: string; d?: string }

export function Seg({ label, opts, value, onPick, testID }: { label: string; opts: Opt[]; value: string; onPick: (v: string) => void; testID?: string }) {
  const cur = opts.find((o) => o.v === value);
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} testID={testID} style={{ marginVertical: 6 }}>
      <View style={s.seg}>
        {opts.map((o) => {
          const on = o.v === value;
          return (
            <Pressable key={o.v} testID={(testID || "seg") + "-" + o.v} accessibilityRole="radio" accessibilityState={{ selected: on }}
              accessibilityLabel={o.t} onPress={buzz.withSelect(() => { if (!on) onPick(o.v); })}
              style={[s.opt, on && { backgroundColor: C.text }]}>
              <Text style={[s.optText, on && { color: C.bg }]}>{o.t}</Text>
            </Pressable>
          );
        })}
      </View>
      {cur && cur.d ? <Text style={[T.small, { marginTop: 6 }]}>{cur.d}</Text> : null}
    </View>
  );
}

export function Tog({ title, say, on, onChange, testID }: { title: string; say?: string; on: boolean; onChange: (v: boolean) => void; testID?: string }) {
  return (
    <View style={s.tog}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={T.body}>{title}</Text>
        {say ? <Text style={T.small}>{say}</Text> : null}
      </View>
      <Switch testID={testID} value={on} onValueChange={buzz.withSelect(onChange)} accessibilityLabel={title} accessibilityHint={say}
        trackColor={{ true: C.text, false: C.card2 }} />
    </View>
  );
}

/* a titled block inside a card: the web's sdItem */
export function Item({ title, children, say }: { title: string; children?: ReactNode; say?: string }) {
  return (
    <View style={{ paddingVertical: 8 }}>
      <Text accessibilityRole="header" style={[T.body, { fontWeight: "700", marginBottom: 4 }]}>{title}</Text>
      {children}
      {say ? <Text style={[T.small, { marginTop: 4 }]}>{say}</Text> : null}
    </View>
  );
}
/* a small round-cornered button, 44 pt high */
export function Chip({ title, on, onPress, label, testID, disabled }: { title: string; on?: boolean; onPress: () => void; label?: string; testID?: string; disabled?: boolean }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label || title} accessibilityState={{ selected: !!on, disabled: !!disabled }}
      disabled={disabled} onPress={buzz.withSelect(onPress)} style={[s.chip, on && { backgroundColor: C.text }, disabled && { opacity: 0.5 }]}>
      <Text style={[s.optText, on && { color: C.bg }]}>{title}</Text>
    </Pressable>
  );
}
export const ChipRow = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 6 }}>{children}</View>;

const s = StyleSheet.create({
  seg: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  opt: { minHeight: 44, borderRadius: 22, paddingHorizontal: 16, alignItems: "center", justifyContent: "center", backgroundColor: C.card2, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line },
  chip: { minHeight: 44, minWidth: 52, borderRadius: 22, paddingHorizontal: 14, alignItems: "center", justifyContent: "center", backgroundColor: C.card2, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line },
  optText: { fontFamily: FONT, fontSize: 16, fontWeight: "600", color: C.text },
  tog: { flexDirection: "row", alignItems: "center", paddingVertical: 10, minHeight: 56 },
});
