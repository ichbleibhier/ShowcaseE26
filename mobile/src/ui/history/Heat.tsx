/* The web's heat grid (histHeatHTML), made luminous (redesign RB2): eighteen weeks as columns, Monday at the top.
   A trained day is a lit ice-violet cell whose light grows with its volume against the busiest day and which carries a
   soft halo; a logged rest is dim glass; a skipped session is a dashed outline; an untouched day is the faintest tile;
   days still to come are an outline; today wears a thin ring. The columns light up left to right once, when the card
   first shows (the History moment after the big count). Looks only: counts come from the state. */
import { useMemo, useState } from "react";
import { Text, View } from "react-native";
import { sessVolume, todayStr, type Session } from "@element26/core";
import { E, ETYPE } from "../theme";
import { PressableScale, Rise } from "../kit";
import { eDelay } from "../anim";
import { ED, SP } from "../tokens";
import { loadBook, rbVal, type Unit } from "../records/model";

const WEEKS = 18, G = 3, MAX_CELL = 18;
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

type Cell = { ds: string; kind: "on" | "rest" | "skip" | "ahead" | "none"; a: number };

/* editorial cells: cream that brightens with volume, a hairline for a rest day, a dashed outline for a skipped one. No glow. */
const STEPS = [0.2, 0.45, 0.72, 1] as const;
const lit = (a: number) => `rgba(235,230,220,${Math.round((0.22 + 0.78 * Math.max(0, Math.min(1, a))) * 100) / 100})`;
function HeatCell({ c, size, today }: { c: Cell; size: number; today: boolean }) {
  const look = c.kind === "on" ? { backgroundColor: lit(c.a) }
    : c.kind === "rest" ? { backgroundColor: E.hair, borderColor: E.ink3, borderWidth: 1 }
    : c.kind === "skip" ? { borderColor: E.ink3, borderWidth: 1, borderStyle: "dashed" as const }
    : c.kind === "ahead" ? { borderColor: E.hair, borderWidth: 1 }
    : { backgroundColor: "#151413" };
  return <View style={[{ width: size, height: size, borderRadius: Math.round(size * 0.3), borderCurve: "continuous" }, look,
    today && { borderWidth: 1.5, borderColor: E.ink }]} />;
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
  const sw = (bg: string, edge: string, dashed?: boolean) => (
    <View style={{ width: 11, height: 11, borderRadius: 4, backgroundColor: bg, borderWidth: edge === "transparent" ? 0 : 1, borderColor: edge, borderStyle: dashed ? "dashed" : "solid" }} />);
  const lab = { ...ETYPE.label, fontSize: 11 };
  return (
    <View style={{ marginHorizontal: ED.gutter, marginTop: SP.xl, paddingBottom: SP.lg, borderBottomWidth: ED.hair, borderBottomColor: E.hair }}>
      <View testID="history-heat" accessible accessibilityLabel={`Last ${WEEKS} weeks: ${trained} ${trained === 1 ? "session" : "sessions"}. A grid of trained, rest and missed days.`}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: SP.md }}><Text accessibilityRole="header" style={ETYPE.bodyStrong}>Last {WEEKS} weeks</Text><Text style={ETYPE.meta}>{`${trained} session${trained === 1 ? "" : "s"}`}</Text></View>
        <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden onLayout={(e) => setW(e.nativeEvent.layout.width)}>
          <View style={{ flexDirection: "row", gap: G, marginBottom: SP.xs }}>
            {months.map((m, i) => <Text key={i} numberOfLines={1} style={[lab, { width: size, overflow: "visible" }]}>{m}</Text>)}
          </View>
          <View style={{ flexDirection: "row", gap: G }}>
            {cols.map((col, i) => (
              <Rise key={i} delay={eDelay(5) + i * 22} style={{ gap: G }}>
                {col.map((c) => <HeatCell key={c.ds} c={c} size={size} today={c.ds === today} />)}
              </Rise>))}
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: SP.md, rowGap: SP.xs, marginTop: SP.md }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Text style={lab}>less</Text>
              {STEPS.map((a) => <View key={a}>{sw(lit(a), "transparent")}</View>)}
              <Text style={lab}>more</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: SP.xs }}>{sw(E.hair, E.ink3)}<Text style={lab}>rest</Text></View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: SP.xs }}>{sw("transparent", E.ink3, true)}<Text style={lab}>missed</Text></View>
          </View>
        </View>
      </View>
    </View>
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
      <View style={{ marginHorizontal: ED.gutter, marginTop: SP.xl, paddingVertical: SP.lg, borderTopWidth: ED.hair, borderBottomWidth: ED.hair, borderColor: E.hair, flexDirection: "row", alignItems: "center", gap: SP.md }}>
        <View style={{ flex: 1 }}>
          <Text style={[ETYPE.label, { color: E.green }]}>New record</Text>
          <Text numberOfLines={1} style={[ETYPE.bodyStrong, { marginTop: 2 }]}>{t.top.name}</Text>
          {off ? <Text style={[ETYPE.label, { marginTop: 2 }]}>{off}</Text> : null}
        </View>
        <Text style={[ETYPE.numS, { color: E.green }]} maxFontSizeMultiplier={1.2}>{rbVal(t.top, t.rec, unit)}</Text>
        <Text style={ETYPE.title} importantForAccessibility="no">›</Text>
      </View>
    </PressableScale>
  );
}
