/* SETTINGS CONTROLS (lane H): the web's sdSeg (one choice from a few, with a line under the chosen
   one) and sdTog (a switch with its explanation), as phone controls. Each choice is a 44 pt target
   read by VoiceOver as "name, selected". */
import type { ReactNode } from "react";
import * as buzz from "../../lib/haptics";
import { StyleSheet, Switch, Text, View } from "react-native";
import { ACCENT, C, ELEV, FONT, GLASS, T, TYPE } from "../theme";
import { PressableScale } from "../kit";

import { FS, HIT, R, SP } from "../tokens";
export interface Opt { v: string; t: string; d?: string }

export function Seg({ label, opts, value, onPick, testID }: { label: string; opts: Opt[]; value: string; onPick: (v: string) => void; testID?: string }) {
  const cur = opts.find((o) => o.v === value);
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} testID={testID} style={{ marginVertical: SP.sm }}>
      <View style={s.seg}>
        {opts.map((o) => {
          const on = o.v === value;
          return (
            <PressableScale key={o.v} testID={(testID || "seg") + "-" + o.v} accessibilityRole="radio" accessibilityState={{ selected: on }} feel="none"
              accessibilityLabel={o.t} onPress={buzz.withSelect(() => { if (!on) onPick(o.v); })}
              contentStyle={[s.opt, on && s.on]}>
              <Text style={[s.optText, on && { color: C.bg }]}>{o.t}</Text>
            </PressableScale>
          );
        })}
      </View>
      {cur && cur.d ? <Text style={[TYPE.callout, { marginTop: SP.sm }]}>{cur.d}</Text> : null}
    </View>
  );
}

export function Tog({ title, say, on, onChange, testID }: { title: string; say?: string; on: boolean; onChange: (v: boolean) => void; testID?: string }) {
  return (
    <View style={s.tog}>
      <View style={{ flex: 1, paddingRight: SP.md }}>
        <Text style={TYPE.bodyStrong}>{title}</Text>
        {say ? <Text style={[TYPE.callout, { marginTop: 2 }]}>{say}</Text> : null}
      </View>
      <Switch testID={testID} value={on} onValueChange={buzz.withSelect(onChange)} accessibilityLabel={title} accessibilityHint={say}
        trackColor={{ true: ACCENT.solid, false: GLASS.trackFill }} ios_backgroundColor={GLASS.trackFill} thumbColor={C.text} />
    </View>
  );
}

/* a titled block inside a card: the web's sdItem */
export function Item({ title, children, say }: { title: string; children?: ReactNode; say?: string }) {
  return (
    <View style={{ paddingVertical: SP.sm }}>
      <Text accessibilityRole="header" style={[TYPE.bodyStrong, { marginBottom: SP.xs }]}>{title}</Text>
      {children}
      {say ? <Text style={[TYPE.callout, { marginTop: SP.xs }]}>{say}</Text> : null}
    </View>
  );
}
/* a small round-cornered button, 44 pt high */
export function Chip({ title, on, onPress, label, testID, disabled }: { title: string; on?: boolean; onPress: () => void; label?: string; testID?: string; disabled?: boolean }) {
  return (
    <PressableScale testID={testID} accessibilityRole="button" accessibilityLabel={label || title} accessibilityState={{ selected: !!on, disabled: !!disabled }} feel="none"
      disabled={disabled} onPress={buzz.withSelect(onPress)} style={disabled ? { opacity: 0.5 } : undefined} contentStyle={[s.chip, on && s.on]}>
      <Text style={[s.optText, on && { color: C.bg }]}>{title}</Text>
    </PressableScale>
  );
}
export const ChipRow = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm, marginVertical: SP.sm }}>{children}</View>;

const s = StyleSheet.create({
  seg: { flexDirection: "row", flexWrap: "wrap", gap: SP.sm },
  opt: { minHeight: HIT, borderRadius: R.pill, borderCurve: "continuous", paddingHorizontal: SP.lg, alignItems: "center", justifyContent: "center", backgroundColor: GLASS.regular.tint, borderWidth: 1, borderColor: GLASS.regular.border },
  chip: { minHeight: HIT, minWidth: 52, borderRadius: R.pill, borderCurve: "continuous", paddingHorizontal: SP.lg, alignItems: "center", justifyContent: "center", backgroundColor: GLASS.regular.tint, borderWidth: 1, borderColor: GLASS.regular.border },
  on: { backgroundColor: C.text, borderColor: C.text, boxShadow: ELEV.glow("rgba(233,230,225,.22)") },
  optText: { fontFamily: FONT, fontSize: FS.body, fontWeight: "600", color: C.text },
  tog: { flexDirection: "row", alignItems: "center", paddingVertical: SP.md, minHeight: 56 },
});
