/* GYM MODE (owner decision 20): the workout's only layout. One lift (or one superset, which is one unit in the engine) is in focus
   at a time; the rest sit in a strip of chips (done ones green with a check, the next one marked) that jumps with one tap, with
   Previous / Next buttons and a horizontal swipe. Pure looks and focus maths: no data, no behaviour of the session. */
import { useMemo, useRef } from "react";
import { PanResponder, ScrollView, StyleSheet, Text, View } from "react-native";
import { PressableScale } from "../../kit";
import { E, ETYPE } from "../../theme";
import { ED, HIT, SP } from "../../tokens";

export type GymUnit = { ei: number; name: string; done: boolean };

/* the first unfinished unit after `from` (wrapping), or -1 when every unit is done */
export function nextUnfinished(units: GymUnit[], from: number): number {
  const n = units.length;
  for (let k = 1; k <= n; k++) { const u = units[(from + k) % n]; if (u && !u.done && (from + k) % n !== from) return u.ei; }
  return -1;
}

/* THE STRIP: one chip per unit. The chip leads to the lift, so it carries `lift-<ei>` (and `lift-<ei>` is the unit's first entry). */
export function LiftStrip({ units, focus, next, onPick }: { units: GymUnit[]; focus: number; next: number; onPick: (ei: number) => void }) {
  return (
    <ScrollView testID="lift-strip" horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingHorizontal: ED.gutter, gap: SP.sm, paddingVertical: SP.xs }}>
      {units.map((u, i) => {
        const on = u.ei === focus, isNext = u.ei === next && !u.done;
        const state = u.done ? "done" : isNext ? "up next" : "";
        return (
          <PressableScale key={u.ei} testID={`lift-${u.ei}`} accessibilityRole="button" accessibilityState={{ selected: on }}
            accessibilityLabel={`Lift ${i + 1} of ${units.length}, ${u.name}${state ? ", " + state : ""}${on ? ", showing" : ""}`}
            accessibilityHint={on ? undefined : "Shows this lift"} onPress={() => onPick(u.ei)} feel="select"
            contentStyle={[st.chip, on && { borderColor: E.ink, backgroundColor: E.raise }, u.done && { borderColor: E.greenLine }]}>
            <Text style={[ETYPE.label, { color: u.done ? E.green : on ? E.ink : E.ink2 }]}>{u.done ? "✓ " : ""}{String(i + 1).padStart(2, "0")}</Text>
            <Text numberOfLines={1} style={[ETYPE.callout, { color: u.done ? E.green : on ? E.ink : E.ink2, maxWidth: 150 }]}>{u.name}</Text>
            {isNext && !on ? <View style={st.dot} /> : null}
          </PressableScale>);
      })}
    </ScrollView>
  );
}

/* PREVIOUS / NEXT: real buttons (VoiceOver has no swipe between lifts) */
export function LiftNav({ pos, count, prevName, nextName, onPrev, onNext }: { pos: number; count: number; prevName?: string; nextName?: string; onPrev: () => void; onNext: () => void }) {
  const hasPrev = pos > 0, hasNext = pos < count - 1;
  const btn = (id: string, title: string, label: string, on: boolean, press: () => void) => (
    <PressableScale testID={id} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !on }} disabled={!on} onPress={press} feel="tap"
      style={{ minHeight: HIT, justifyContent: "center" }} contentStyle={{ minHeight: HIT, justifyContent: "center", paddingHorizontal: SP.sm }}>
      <Text style={[ETYPE.bodyStrong, { color: on ? E.ink : E.ink3 }]}>{title}</Text>
    </PressableScale>);
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", paddingHorizontal: ED.gutter - SP.sm, marginTop: SP.md }}>
      {btn("lift-prev", "‹ Previous lift", hasPrev ? `Previous lift, ${prevName ?? ""}` : "Previous lift, none, this is the first", hasPrev, onPrev)}
      {btn("lift-next", "Next lift ›", hasNext ? `Next lift, ${nextName ?? ""}` : "Next lift, none, this is the last", hasNext, onNext)}
    </View>
  );
}

/* SWIPE between lifts: a clearly horizontal drag only, so vertical scrolling and the number wells are left alone */
export function useSwipe(onLeft: () => void, onRight: () => void) {
  const cb = useRef({ onLeft, onRight });
  cb.current = { onLeft, onRight };
  return useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
    onPanResponderRelease: (_e, g) => { if (g.dx < -60) cb.current.onLeft(); else if (g.dx > 60) cb.current.onRight(); },
  }).panHandlers, []);
}

const st = StyleSheet.create({
  chip: { minHeight: HIT, flexDirection: "row", alignItems: "center", gap: SP.sm, paddingHorizontal: SP.md, borderRadius: 999, borderWidth: 1, borderColor: E.hair },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: E.ink },
});
