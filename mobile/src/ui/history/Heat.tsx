/* The web's heat grid (histHeatHTML), made luminous (redesign RB2): eighteen weeks as columns, Monday at the top.
   A trained day is a lit ice-violet cell whose light grows with its volume against the busiest day and which carries a
   soft halo; a logged rest is dim glass; a skipped session is a dashed outline; an untouched day is the faintest tile;
   days still to come are an outline; today wears a thin ring. The columns light up left to right once, when the card
   first shows (the History moment after the big count). Looks only: counts come from the state. */
import { useMemo, useState } from "react";
import { Text, View } from "react-native";
import { sessVolume, todayStr, type Session } from "@element26/core";
import { C, INK, TYPE } from "../theme";
import { CardLabel, GlassCard, PressableScale } from "../kit";
import { HEAT, HEAT_STEPS, heatLit } from "../scales";
import { Reveal } from "../reveal";
import { R, SP } from "../tokens";
import { loadBook, rbVal, type Unit } from "../records/model";
import { ACCENT } from "../theme";

const WEEKS = 18, G = 3, MAX_CELL = 18;
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

type Cell = { ds: string; kind: "on" | "rest" | "skip" | "ahead" | "none"; a: number };

/* one cell: its look comes from scales.ts, its size from the card's width */
function HeatCell({ c, size, today }: { c: Cell; size: number; today: boolean }) {
  const r = Math.min(R.sm, Math.round(size * 0.38));
  const lit = c.kind === "on" ? heatLit(c.a) : null;
  const look = lit ? { backgroundColor: lit.bg, borderColor: lit.edge, borderWidth: 1, boxShadow: lit.glow || undefined }
    : c.kind === "rest" ? { backgroundColor: HEAT.rest.bg, borderColor: HEAT.rest.edge, borderWidth: 1 }
    : c.kind === "skip" ? { backgroundColor: HEAT.missed.bg, borderColor: HEAT.missed.edge, borderWidth: 1, borderStyle: "dashed" as const }
    : c.kind === "ahead" ? { backgroundColor: HEAT.ahead.bg, borderColor: HEAT.ahead.edge, borderWidth: 1 }
    : { backgroundColor: HEAT.none.bg };
  return <View style={[{ width: size, height: size, borderRadius: r, borderCurve: "continuous" }, look,
    today && { borderWidth: 1.5, borderColor: INK.one }]} />;
}

/* eslint-disable-next-line @typescript-eslint/no-explicit-any */
export function HeatGrid({ state }: { state: any }) {
  const [w, setW] = useState(0);
  const model = useMemo(() => {
    const sessions = (state.sessions || []) as Session[];
    const byDay: Record<string, Session> = {};
    sessions.forEach((s) => { if (s && s.date) byDay[s.date] = s; });
    const rest = new Set<string>(state.restLog || []), skip = new Set<string>(state.skipLog || []);
    const today = todayStr();
    const start = new Date(today + "T12:00:00");
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - (WEEKS - 1) * 7);
    let peak = 0;
    Object.keys(byDay).forEach((d) => { peak = Math.max(peak, sessVolume(byDay[d])); });
    const cols: Cell[][] = [];
    const months: string[] = [];
    let last = "";
    for (let wk = 0; wk < WEEKS; wk++) {
      const col: Cell[] = [];
      for (let d = 0; d < 7; d++) {
        const day = new Date(start); day.setDate(day.getDate() + wk * 7 + d);
        const ds = iso(day), s = byDay[ds];
        let kind: Cell["kind"] = "none", a = 0;
        if (ds > today) kind = "ahead";
        else if (s) { kind = "on"; a = peak > 0 ? Math.min(1, sessVolume(s) / peak) : 1; }
        else if (rest.has(ds)) kind = "rest";
        else if (skip.has(ds)) kind = "skip";
        col.push({ ds, kind, a });
      }
      cols.push(col);
      const mid = new Date(start); mid.setDate(mid.getDate() + wk * 7 + 3);
      const mn = new Intl.DateTimeFormat("en-US", { month: "short" }).format(mid);
      months.push(mn !== last ? mn : ""); last = mn;
    }
    const from = iso(start);
    return { cols, months, today, trained: Object.keys(byDay).filter((d) => d >= from).length };
  }, [state.sessions, state.restLog, state.skipLog]);
  const { cols, months, today, trained } = model;
  /* the grid fills the card: cell size from the measured width */
  const size = w > 0 ? Math.max(8, Math.min(MAX_CELL, Math.floor((w - (WEEKS - 1) * G) / WEEKS))) : 13;
  const sw = (bg: string, edge: string, dashed?: boolean, glow?: string) => (
    <View style={{ width: 11, height: 11, borderRadius: 4, backgroundColor: bg, borderWidth: 1, borderColor: edge, borderStyle: dashed ? "dashed" : "solid", boxShadow: glow || undefined }} />);
  const lab = { ...TYPE.micro, color: C.faint };
  return (
    <GlassCard pad={SP.lg}>
      <View testID="history-heat" accessible accessibilityLabel={`Last ${WEEKS} weeks: ${trained} ${trained === 1 ? "session" : "sessions"}. A grid of trained, rest and missed days.`}>
        <CardLabel right={`${trained} session${trained === 1 ? "" : "s"}`}>last {WEEKS} weeks</CardLabel>
        <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden onLayout={(e) => setW(e.nativeEvent.layout.width)}>
          <View style={{ flexDirection: "row", gap: G, marginBottom: SP.xs }}>
            {months.map((m, i) => <Text key={i} numberOfLines={1} style={[lab, { width: size, overflow: "visible" }]}>{m}</Text>)}
          </View>
          <View style={{ flexDirection: "row", gap: G }}>
            {cols.map((col, i) => (
              <Reveal key={i} delay={120 + i * 22} rise={4} style={{ gap: G }}>
                {col.map((c) => <HeatCell key={c.ds} c={c} size={size} today={c.ds === today} />)}
              </Reveal>))}
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: SP.md, rowGap: SP.xs, marginTop: SP.md }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Text style={lab}>less</Text>
              {HEAT_STEPS.map((a) => { const l = heatLit(a); return <View key={a}>{sw(l.bg, l.edge, false, l.glow)}</View>; })}
              <Text style={lab}>more</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: SP.xs }}>{sw(HEAT.rest.bg, HEAT.rest.edge)}<Text style={lab}>rest</Text></View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: SP.xs }}>{sw(HEAT.missed.bg, HEAT.missed.edge, true)}<Text style={lab}>missed</Text></View>
          </View>
        </View>
      </View>
    </GlassCard>
  );
}

/* the web's .rb-teaser: the newest record, and how far the nearest one is. A way into the Record Book. */
/* eslint-disable-next-line @typescript-eslint/no-explicit-any */
export function RecordTeaser({ state, unit, onOpen }: { state: any; unit: Unit; onOpen: () => void }) {
  const t = useMemo(() => {
    try {
      const { book, reach } = loadBook(state);
      const top = book.filter((r: any) => r.lastRecAt)[0]; // eslint-disable-line @typescript-eslint/no-explicit-any
      const rec = top && top.records[0];
      const r0 = reach[0];
      return { top, rec, reach: r0, n: book.reduce((a: number, r: any) => a + r.records.length, 0) }; // eslint-disable-line @typescript-eslint/no-explicit-any
    } catch { return null; }
  }, [state]);
  if (!t || !t.rec) return null;
  const off = t.reach ? `${t.reach.gap} ${t.reach.unit} off ${t.reach.r.key === t.top.key ? "the next one" : "your " + t.reach.r.name + " record"}` : "";
  return (
    <PressableScale testID="history-teaser" accessibilityRole="button" onPress={onOpen} scale={false}
      accessibilityLabel={`New record. ${t.top.name}, ${rbVal(t.top, t.rec, unit)}. ${off}. Opens the Record Book`}>
      <GlassCard blur={false} tone="accent" pad={SP.lg}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: SP.md }}>
          <View style={{ flex: 1 }}>
            <Text style={[TYPE.caption, { color: ACCENT.ink }]}>↗  new record</Text>
            <Text numberOfLines={1} style={[TYPE.headline, { marginTop: SP.xs }]}>{t.top.name}</Text>
            <Text style={[TYPE.numeral, { fontSize: 28, lineHeight: 32, marginTop: SP.xs, color: C.text, textShadowColor: ACCENT.glow, textShadowRadius: 14 }]} maxFontSizeMultiplier={1.4}>{rbVal(t.top, t.rec, unit)}</Text>
            {off ? <Text style={[TYPE.callout, { marginTop: SP.sm }]}>{off}</Text> : null}
          </View>
          <Text style={[TYPE.title, { color: ACCENT.ink }]} importantForAccessibility="no">›</Text>
        </View>
      </GlassCard>
    </PressableScale>
  );
}
