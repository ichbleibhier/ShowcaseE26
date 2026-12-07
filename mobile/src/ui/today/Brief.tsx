/* TODAY'S FIRST SCREEN, as the web draws it (index.html dgBriefFor, readinessLineFor, the plate strip):
   a row of day pills with the current one named under it, then two columns ("start now and you're
   done by ..." dim, "N lifts, about M minutes. The opener ... first, and K more." bright). Every
   figure comes from the engine and the stored plan; nothing is invented. Looks only. */
import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { createEngine, type State } from "@element26/core";
import { cycleOf } from "./cycle";
import { C, FONT, GLASS, TYPE, T } from "../theme";
import { GlassCard } from "../kit";
import { Rise } from "../rb1/motion";
import { FS, GAP, R, SP } from "../tokens";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export const clock12 = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/* the two lines under the art, or nulls where the engine cannot say */
export function briefOf(state: State, wid: string, plan: Any[], now: Date): { left: string | null; right: string | null } {
  let mins = 0, end = 0, fmt: (v: number | null) => string = (v) => String(v);
  try {
    const E = createEngine({});
    const doc = JSON.parse(JSON.stringify(state || {}));
    if (!Array.isArray(doc.sessions)) doc.sessions = [];
    doc.active = null;
    E.setState(doc);
    const p = E.sleepProjection(wid, now.getTime());
    mins = Number(p && p.dur) || 0;
    end = Number(p && p.end) || 0;
    fmt = (v) => E.fmtLoad(v);
  } catch { /* the engine could not say: the words below degrade */ }
  const list = plan.filter((e) => e && !e.isFinisher);
  let right: string | null = null;
  if (list.length) {
    const first = list[0];
    const w = parseFloat(first.weight);
    let out = `${list.length} ${list.length === 1 ? "lift" : "lifts"}`;
    if (mins) out += `, about ${mins} minutes`;
    out += `. ${first.name}${isFinite(w) ? " " + fmt(w) : ""}${first.reps ? " × " + first.reps : ""} first`;
    out += list.length > 1 ? `, and ${list.length - 1} more.` : ".";
    right = out;
  }
  return { left: end ? `Start now and you're done by ${clock12(end)}.` : null, right };
}

/* "day 1 of 6" for the header: where today sits in the cycle (web: the header's "· day N of M") */
export function dayOf(state: State, now: Date): string | null {
  const c = cycleOf(state, now);
  if (!c) return null;
  const cur = c.plates.find((p) => p.current && p.kind === "day");
  return cur && cur.index != null ? `day ${cur.index + 1} of ${c.total}` : null;
}

/* the pills: a capsule per slot of the cycle, today's lit and named under it, finished ones ticked */
export function PillStrip({ state, now }: { state: State; now: Date }) {
  const c = useMemo(() => cycleOf(state, now), [state, now.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!c) return null;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none"
      style={{ flexDirection: "row", gap: SP.sm, paddingHorizontal: SP.xl, alignItems: "flex-start" }}>
      {c.plates.map((p) => (
        <View key={p.slot} style={{ flex: p.current ? 1.4 : 1, alignItems: "center" }}>
          <View style={{ height: 22, alignSelf: "stretch", borderRadius: R.pill, alignItems: "center", justifyContent: "center",
            backgroundColor: p.current ? C.text : C.card, borderWidth: 1.5, borderColor: p.current ? C.text : C.line }}>
            {p.done ? <Text style={{ color: p.current ? C.bg : C.text, fontSize: 11, lineHeight: 13 }}>✓</Text> : null}
          </View>
          {p.current ? <Text numberOfLines={1} style={{ fontFamily: FONT, fontSize: FS.small, color: C.text, marginTop: SP.xs, textTransform: "lowercase" }}>{p.kind === "rest" ? "rest" : p.name}</Text> : null}
        </View>
      ))}
    </View>
  );
}

/* the two lines under the art, as one glass panel: what today is first, when you will be done after it */
export function BriefColumns({ left, right }: { left: string | null; right: string | null }) {
  if (!left && !right) return null;
  return (
    <Rise index={0}>
      <GlassCard blur={false} pad={SP.xl} style={{ marginTop: GAP.group }}>
        {right ? <Text style={TYPE.headline}>{right}</Text> : null}
        {right && left ? <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: GLASS.regular.border, marginVertical: SP.md }} /> : null}
        {left ? <Text style={TYPE.callout}>{left}</Text> : null}
      </GlassCard>
    </Rise>
  );
}
