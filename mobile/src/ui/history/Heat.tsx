/* The web's heat grid (histHeatHTML): eighteen weeks as columns, Monday at the top. A trained day is cream at a
   strength set by its volume against the busiest day, a logged rest a quiet filled square, a skipped session a
   dashed outline, an untouched day the faintest thing on the grid. Looks only: counts come from the state. */
import { Text, View } from "react-native";
import { sessVolume, todayStr, type Session } from "@element26/core";
import { C, FONT } from "../theme";
import { CardLabel, WebCard, W } from "../look2/parts";

const WEEKS = 18, CELL = 13, GAP = 3;
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/* eslint-disable-next-line @typescript-eslint/no-explicit-any */
export function HeatGrid({ state }: { state: any }) {
  const sessions = (state.sessions || []) as Session[];
  const byDay: Record<string, Session> = {};
  sessions.forEach((s) => { if (s && s.date) byDay[s.date] = s; });
  const rest = new Set<string>(state.restLog || []), skip = new Set<string>(state.skipLog || []);
  const today = todayStr();
  const start = new Date(today + "T12:00:00");
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - (WEEKS - 1) * 7);
  let peak = 0;
  Object.keys(byDay).forEach((d) => { peak = Math.max(peak, sessVolume(byDay[d])); });
  const cols: { ds: string; kind: string; a: number }[][] = [];
  const months: string[] = [];
  let last = "";
  for (let w = 0; w < WEEKS; w++) {
    const col = [];
    for (let d = 0; d < 7; d++) {
      const day = new Date(start); day.setDate(day.getDate() + w * 7 + d);
      const ds = iso(day), s = byDay[ds];
      let kind = "none", a = 0;
      if (ds > today) kind = "ahead";
      else if (s) { kind = "on"; const v = sessVolume(s); a = 0.35 + 0.65 * Math.min(1, peak > 0 ? v / peak : 1); a = 0.3 + a * 0.7; }
      else if (rest.has(ds)) kind = "rest";
      else if (skip.has(ds)) kind = "skip";
      col.push({ ds, kind, a });
    }
    cols.push(col);
    const mid = new Date(start); mid.setDate(mid.getDate() + w * 7 + 3);
    const mn = new Intl.DateTimeFormat("en-US", { month: "short" }).format(mid);
    months.push(mn !== last ? mn : ""); last = mn;
  }
  const from = iso(start);
  const trained = Object.keys(byDay).filter((d) => d >= from).length;
  const cell = (k: string, a: number, ds: string) => (
    <View key={ds} style={[{ width: CELL, height: CELL, borderRadius: 5, backgroundColor: "rgba(255,255,255,.05)" },
      k === "on" && { backgroundColor: C.text, opacity: a }, k === "rest" && { backgroundColor: "rgba(233,230,225,.22)" },
      k === "skip" && { backgroundColor: "transparent", borderWidth: 1, borderStyle: "dashed", borderColor: C.line },
      k === "ahead" && { backgroundColor: "transparent", borderWidth: 1, borderColor: "rgba(40,40,47,.55)" }]} />);
  const dot = (bg: string, extra?: object) => <View style={[{ width: 10, height: 10, borderRadius: 4 }, { backgroundColor: bg }, extra]} />;
  return (
    <WebCard style={{ paddingVertical: 12, paddingHorizontal: 13 }}>
      <View testID="history-heat" accessible accessibilityLabel={`Last ${WEEKS} weeks: ${trained} ${trained === 1 ? "session" : "sessions"}. A grid of trained, rest and missed days.`}>
        <CardLabel right={`${trained} session${trained === 1 ? "" : "s"}`}>last {WEEKS} weeks</CardLabel>
        <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <View style={{ flexDirection: "row", gap: GAP, marginBottom: 4 }}>
            {months.map((m, i) => <Text key={i} numberOfLines={1} style={{ width: CELL, fontFamily: FONT, fontSize: 11, color: W.ink3, overflow: "visible" }}>{m}</Text>)}
          </View>
          <View style={{ flexDirection: "row", gap: GAP }}>
            {cols.map((col, i) => <View key={i} style={{ gap: GAP }}>{col.map((c) => cell(c.kind, c.a, c.ds))}</View>)}
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12 }}>
            {dot(C.text, { opacity: 0.85 })}<Text style={{ fontFamily: FONT, fontSize: 12, color: W.ink3 }}>trained</Text>
            {dot("rgba(233,230,225,.22)", { marginLeft: 7 })}<Text style={{ fontFamily: FONT, fontSize: 12, color: W.ink3 }}>rest</Text>
            {dot("transparent", { marginLeft: 7, borderWidth: 1, borderStyle: "dashed", borderColor: C.line })}<Text style={{ fontFamily: FONT, fontSize: 12, color: W.ink3 }}>missed</Text>
          </View>
        </View>
      </View>
    </WebCard>
  );
}

/* the web's .rb-teaser: the newest record, and how far the nearest one is. A way into the Record Book. */
import { useMemo } from "react";
import { Pressable } from "react-native";
import { loadBook, rbVal, type Unit } from "../records/model";
export function RecordTeaser({ state, unit, onOpen }: { state: any; unit: Unit; onOpen: () => void }) { // eslint-disable-line @typescript-eslint/no-explicit-any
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
    <Pressable testID="history-teaser" accessibilityRole="button" onPress={onOpen}
      accessibilityLabel={`New record. ${t.top.name}, ${rbVal(t.top, t.rec, unit)}. ${off}. Opens the Record Book`}>
      <WebCard style={{ paddingVertical: 12, paddingHorizontal: 16 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ fontFamily: FONT, fontSize: 14, color: W.ink2 }}>↗  new record</Text>
          <Text style={{ fontSize: 18, color: W.ink2 }} importantForAccessibility="no">›</Text>
        </View>
        <Text numberOfLines={1} style={{ fontFamily: FONT, fontSize: 19, fontWeight: "700", color: C.text, marginTop: 4 }}>{t.top.name}  <Text style={{ fontWeight: "400", fontSize: 16, color: W.ink2 }}>{rbVal(t.top, t.rec, unit)}</Text></Text>
        {off ? <Text style={{ fontFamily: FONT, fontSize: 15, color: W.ink2, marginTop: 8 }}>{off}</Text> : null}
      </WebCard>
    </Pressable>
  );
}
