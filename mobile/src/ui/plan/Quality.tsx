/* THE PLAN CHECK, DRAWN (index.html planQualityCardHTML / planVolHTML).
   A bar per muscle, the week's sets filling it and the floor marked on it; the muscles that are
   short lifted to the top, the others behind a fold; the findings that are not about weekly sets
   as their own lines, and the notes folded under a count. The reading comes from quality.ts, which
   asks the engine the same question the web asks. */
import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { PressableScale } from "../kit";
import { E, ETYPE, SEM } from "../theme";
import { SectionLabel } from "../editorial";
import { ED, SP, R } from "../tokens";
import { useLargeText } from "../a11y";
import { planCheck, r1, lm, type PlanCheck, type VolRow } from "./quality";
import { VolSheetsHost } from "./VolSheets";
import type { State } from "@element26/core";

const inkOf = (s: string) => s === "under" ? SEM.bad.ink : s === "over" ? SEM.warn.ink : s === "kept" ? E.ink3 : SEM.good.ink;
const reading = (x: VolRow) => `${r1(x.v)}${x.mev > 0 ? " of " + lm(x.mev) : ""}`;

function VolBar({ x, onPress }: { x: VolRow; onPress: (g: string) => void }) {
  const ink = inkOf(x.state);
  const large = useLargeText();
  return (
    <PressableScale testID={`vol-${x.g}`} scale={false} onPress={() => onPress(x.g)} style={[s.row, large && { flexDirection: "column", alignItems: "flex-start", gap: SP.xs }]}
      accessibilityRole="button"
      accessibilityLabel={`${x.name}, ${r1(x.v)} sets a week of at least ${lm(x.mev)}${x.kept ? ", kept on purpose" : ""}`}>
      <Text style={s.sym}>{x.sym}</Text>
      <View style={s.mid}>
        <Text style={ETYPE.meta}>{x.name}</Text>
        <View style={s.track}>
          <View style={[s.fill, { width: `${x.pct}%`, backgroundColor: ink }]} />
          {x.mev > 0 ? <View style={[s.mark, { left: `${x.mark}%` }]} /> : null}
        </View>
      </View>
      <Text style={[s.read, { color: ink }]}>{reading(x)}</Text>
    </PressableScale>
  );
}

function Fold({ title, testID, children }: { title: string; testID: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ marginTop: SP.md }}>
      <PressableScale testID={testID} accessibilityRole="button" accessibilityState={{ expanded: open }}
        accessibilityLabel={title} onPress={() => setOpen((v) => !v)} style={s.fold}>
        <Text style={ETYPE.meta}>{open ? "\u2212" : "+"}  {title}</Text>
      </PressableScale>
      {open ? <View testID={`${testID}-open`} style={{ marginTop: SP.sm }}>{children}</View> : null}
    </View>
  );
}

export function QualityCard({ state, now }: { state: State; now: number }) {
  const q: PlanCheck = useMemo(() => planCheck(state, now), [state, now]);
  const [open, setOpen] = useState<string | null>(null);
  if (q.error) return (
    <View testID="plan-quality-error" style={{ paddingHorizontal: ED.gutter, marginTop: ED.section }}>
      <SectionLabel style={{ marginHorizontal: 0, marginTop: 0 }}>A look at your plan</SectionLabel>
      <Text style={ETYPE.callout}>The check could not read this plan ({q.error}). Your plan itself is below
        and is untouched; nothing has been changed because of this.</Text>
    </View>
  );
  if (!q.under.length && !q.fails.length && !q.notes.length) return null;
  return (
    <View testID="plan-quality">
      <SectionLabel right={q.under.length && q.under[0].state === "under" ? "under target this week" : undefined}>A look at your plan</SectionLabel>
      <View style={{ paddingHorizontal: ED.gutter }}>
        {q.under.map((x) => <VolBar key={x.g} x={x} onPress={setOpen} />)}
        {q.legend ? (
          <View style={s.leg}>
            {([["under", SEM.bad.ink], ["in range", SEM.good.ink], ["over", SEM.warn.ink]] as const).map(([t, c]) => (
              <View key={t} style={s.legItem}><View style={[s.dot, { backgroundColor: c }]} /><Text style={ETYPE.label}>{t}</Text></View>
            ))}
          </View>
        ) : null}
        {q.rest.length ? (
          <Fold testID="plan-quality-more" title={`the other ${q.rest.length} muscle${q.rest.length === 1 ? "" : "s"}`}>
            {q.rest.map((x) => <VolBar key={x.g} x={x} onPress={setOpen} />)}
          </Fold>
        ) : null}
        {q.fails.map((f, i) => (
          <View key={f.k + i} testID={`plan-fail-${f.k}`} style={s.find}>
            <View style={[s.pip, { backgroundColor: SEM.bad.ink }]} />
            <Text style={ETYPE.callout}><Text style={ETYPE.bodyStrong}>{f.label}  </Text>{f.msg}</Text>
          </View>
        ))}
        {q.notes.length ? (
          <Fold testID="plan-quality-notes" title={`${q.notes.length} note${q.notes.length === 1 ? "" : "s"}`}>
            {q.notes.map((f, i) => (
              <View key={f.k + i} testID={`plan-note-${f.k}`} style={s.find}>
                <View style={[s.pip, { backgroundColor: SEM.warn.ink }]} />
                <Text style={ETYPE.callout}><Text style={ETYPE.bodyStrong}>{f.label}  </Text>{f.msg}</Text>
              </View>
            ))}
          </Fold>
        ) : null}
        <Text testID="plan-quality-say" style={[ETYPE.callout, { marginTop: SP.md, color: E.ink3 }]}>
          {q.lead}{q.rest.length ? "" : " Each bar is a week's sets; the mark on it is the least that muscle needs."}
        </Text>
        <VolSheetsHost g={open} onClose={() => setOpen(null)} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: SP.sm, paddingVertical: SP.xs },
  sym: { ...ETYPE.label, width: 26, color: E.ink3 },
  mid: { flex: 1, gap: SP.xs },
  track: { height: 6, borderRadius: 3, backgroundColor: E.hair, overflow: "hidden", position: "relative" },
  fill: { position: "absolute", left: 0, top: 0, bottom: 0, borderRadius: 3 },
  mark: { position: "absolute", top: -2, width: 2, height: 10, backgroundColor: E.ink2, opacity: 0.8 },
  read: { ...ETYPE.meta, minWidth: 62, textAlign: "right" },
  leg: { flexDirection: "row", gap: SP.md, marginTop: SP.sm },
  legItem: { flexDirection: "row", alignItems: "center", gap: SP.sm },
  dot: { width: 7, height: 7, borderRadius: 4 },
  fold: { paddingVertical: SP.sm, borderRadius: R.sm },
  find: { flexDirection: "row", gap: SP.sm, marginTop: SP.sm, alignItems: "flex-start" },
  pip: { width: 7, height: 7, borderRadius: 4, marginTop: SP.sm },
});
