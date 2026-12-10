/* BODY, T3 (owner, decision 28: "T3 is good"). The page opens on one answer: how recovered you are, as a ring with the glass knot
   beside the number; one button; one display sentence about what is ready; a line drawing of the front and back where the ready
   muscles are solid cream; three hairline numbers; what today's workout is and how rested its muscles are; the last seven days as
   capsules; tiredness and weight as a big number over a plain line. Flat, cream and grey; green only for ready.
   Every figure is the engine's bodyT3Model (the web draws the same page from the same function; index.html bodyT3HTML). */
import { type ReactNode } from "react";
import { Image, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Svg, { Circle, G, Line, Path } from "react-native-svg";
import { router } from "expo-router";
import { Button } from "../kit";
import { E, ETYPE, EFONT } from "../theme";
import { ED, SP } from "../tokens";
import { joinLabel, useLargeText } from "../a11y";
import { plain } from "./model";
import { FIGURE } from "./figure.generated";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const INK = E.ink, HAIR = E.hair, GOOD = E.green;
const READY_CUT = 80;   // the muscle sheet's own cut for "ready to train" (index.html word(A.rec[g],[50,80],...)); the engine's T3_READY

function Ring({ pct }: { pct: number }) {
  const D = 168, c = D / 2, R = c - 2, k = R / 148, on = Math.round(pct / 100 * 60);
  return (
    <View testID="t3-ring" style={{ width: D, height: D }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Svg width={D} height={D}>
        {Array.from({ length: 60 }, (_, i) => {
          const a = i / 60 * 2 * Math.PI - Math.PI / 2, maj = i % 5 === 0, r1 = (maj ? 132 : 136) * k, r2 = 148 * k;
          return <Line key={i} x1={c + r1 * Math.cos(a)} y1={c + r1 * Math.sin(a)} x2={c + r2 * Math.cos(a)} y2={c + r2 * Math.sin(a)}
            stroke={i < on ? INK : "#2A2825"} strokeWidth={2.2} strokeLinecap="round" />;
        })}
      </Svg>
      <Image source={require("../../../assets/shapes/g06-knot.png")} style={{ position: "absolute", left: 33, top: 33, width: 101, height: 101 }} resizeMode="contain" />
    </View>
  );
}

function Figure({ view, ready }: { view: "front" | "back"; ready: string[] }) {
  const f = FIGURE[view];
  return (
    <Svg width={190} height={335} viewBox={f.viewBox}>
      <G fill="none" stroke="#3A3733" strokeWidth={2.4} strokeLinejoin="round">{f.all.map((d, i) => <Path key={i} d={d} />)}</G>
      {Object.keys(f.groups).filter((g) => ready.indexOf(g) > -1).map((g) => (
        <G key={g} fill={INK} stroke={E.bg} strokeWidth={3} strokeLinejoin="round">{f.groups[g].map((d, i) => <Path key={i} d={d} />)}</G>))}
    </Svg>
  );
}

function Line7({ vals, lo, hi, w }: { vals: number[]; lo: number; hi: number; w: number }) {
  const real = vals.filter((v) => v != null && isFinite(v));
  if (real.length < 2) return null;
  const H = 150, L = ED.gutter, R = w - ED.gutter, T = 16, B = H - 16;
  const X = (i: number) => L + i * (R - L) / (vals.length - 1), Y = (v: number) => B - (v - lo) / ((hi - lo) || 1) * (B - T);
  const pts = vals.map((v, i) => [X(i), Y(v)]);
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], m = (a[0] + b[0]) / 2; d += ` C${m} ${a[1]} ${m} ${b[1]} ${b[0]} ${b[1]}`; }
  const p = pts[pts.length - 1];
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ marginTop: SP.sm, marginHorizontal: -ED.gutter }}>
      <Svg width={w} height={H}>
        <Line x1={0} x2={w} y1={B} y2={B} stroke={HAIR} strokeWidth={1} />
        <Path d={d} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <Circle cx={p[0]} cy={p[1]} r={6} fill={INK} />
      </Svg>
    </View>
  );
}

const Row = ({ k, v, of, good, testID }: { k: string; v: ReactNode; of?: string; good?: boolean; testID?: string }) => (
  <View testID={testID} accessible accessibilityLabel={joinLabel([k, String(v), of], ", ")} style={s.row}>
    <Text style={s.rowK}>{k}</Text>
    <Text style={[s.rowV, good && { color: GOOD }]}>{v}{of ? <Text style={s.of}>{`  ${of}`}</Text> : null}</Text>
  </View>
);

export function BodyT3({ model: m, verdict, start }: { model: Any; verdict: { title: string; line: string; level: string }; start?: () => void }) {
  const win = useWindowDimensions().width;
  const large = useLargeText();
  const [wkA, wkB] = String(m.workouts).split(" of ");
  const wl = m.weight;
  const hi = Math.max(1, ...m.week.days.map((d: Any) => d.sets));
  const easier = verdict.level === "caution";
  return (
    <View testID="body-t3" style={{ paddingHorizontal: ED.gutter }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
        <Text style={ETYPE.title} accessibilityRole="header">your body</Text>
        {m.nextName ? <Text testID="t3-next" style={s.meta}>{`${m.nextName} next`}</Text> : null}
      </View>
      <View style={{ flexDirection: large ? "column" : "row", alignItems: "center", gap: 16, marginTop: 24, marginLeft: large ? 0 : -6 }}>
        <Ring pct={m.rec} />
        <View style={{ flexShrink: 1 }}>
          <Text testID="t3-rec" style={s.big} maxFontSizeMultiplier={1.2} adjustsFontSizeToFit numberOfLines={1}>{`${m.rec}%`}</Text>
          <Text style={s.call}>recovered</Text>
          <View testID="body-verdict" accessible accessibilityLabel={joinLabel([`Your body: ${verdict.title}`, plain(verdict.line)], ". ")}>
            <Text style={[s.call, { marginTop: 0, color: verdict.level === "good" ? GOOD : E.ink2, textTransform: "lowercase" }]}>{verdict.title}</Text>
          </View>
        </View>
      </View>
      <View style={{ marginTop: 28 }}>
        <Button testID="t3-cta" title={easier ? "plan an easier workout" : "see today's workout"} hero block onPress={() => (start ? start() : router.push("/"))} />
      </View>

      <View style={s.sec}>
        <Text testID="t3-sentence" accessibilityRole="header" style={s.ds} maxFontSizeMultiplier={1.3}>{`${m.sentence.l1}\n${m.sentence.l2}`}</Text>
        <Text style={s.sub}>{m.sub.join("\n")}</Text>
      </View>

      <View testID="t3-figs" style={{ flexDirection: "row", justifyContent: "center", gap: 4, marginTop: 32, marginHorizontal: -ED.gutter }}
        accessible accessibilityLabel={joinLabel(["Front and back of the body", `${m.readyN} muscles ready, drawn solid`], ". ")}>
        {(["front", "back"] as const).map((v) => (
          <View key={v} style={{ alignItems: "center" }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <Figure view={v} ready={m.ready} /><Text style={[s.meta, { color: E.ink3, marginTop: 8 }]}>{v}</Text>
          </View>))}
      </View>

      <View style={[s.sec, { borderBottomWidth: ED.hair, borderBottomColor: HAIR }]} testID="t3-rows">
        <Row testID="t3-fat" k="tiredness" v={m.fat} />
        <Row testID="t3-ready" k="muscles ready" v={m.readyN} of={`of ${m.total}`} good />
        <Row testID="t3-wk" k="workouts this week" v={wkA} of={wkB ? `of ${wkB}` : undefined} />
      </View>

      {m.next ? (
        <View style={s.sec} testID="t3-train">
          <Text style={s.lab}>today, if you train</Text>
          <Text style={s.dm} maxFontSizeMultiplier={1.2} adjustsFontSizeToFit numberOfLines={1}>{`${m.next.name}.`}</Text>
          <Text style={s.body}>{m.next.line}</Text>
          <View style={{ marginTop: 24, borderBottomWidth: ED.hair, borderBottomColor: HAIR }}>
            {m.next.rows.map((r: Any) => (
              <View key={r.g} accessible accessibilityLabel={`${r.name}, ${r.pct}%`} style={s.row}>
                <Text style={s.rowK}>{r.name}</Text><Text style={[s.meta, r.pct >= READY_CUT && { color: GOOD }]}>{`${r.pct}%`}</Text>
              </View>))}
          </View>
        </View>) : null}

      <View style={s.sec} testID="t3-week">
        <View style={s.rh}><Text style={s.t}>last 7 days</Text><Text style={s.meta}>{`${m.week.sets} sets · ${m.week.workouts} ${m.week.workouts === 1 ? "workout" : "workouts"}`}</Text></View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 16 }}>
          {m.week.days.map((d: Any, i: number) => (
            <View key={i} accessible accessibilityLabel={`${d.label}, ${d.sets} sets`} style={{ width: 40, alignItems: "center" }}>
              <View style={{ width: 40, height: 160, borderRadius: 20, backgroundColor: "#1C1B19", overflow: "hidden", justifyContent: "flex-end" }}>
                <View style={{ height: `${Math.round(d.sets / hi * 100)}%`, backgroundColor: d.on ? INK : "#56524C" }} />
              </View>
              <Text style={[s.meta, { color: E.ink3, marginTop: 8 }]}>{d.label}</Text>
            </View>))}
        </View>
      </View>

      <View style={s.sec} testID="t3-trend">
        <View style={s.rh}><Text style={s.t}>tiredness</Text><Text style={s.meta}>7 days</Text></View>
        <View style={s.bn}><Text style={s.bigN}>{m.fat}</Text><Text style={s.call}>{`of 100 · ${m.fatWord}`}</Text></View>
        <Line7 vals={m.fatSeries} lo={0} hi={Math.max(20, ...m.fatSeries)} w={win} />
      </View>

      <View style={s.sec} testID="t3-weight">
        <View style={s.rh}><Text style={s.t}>weight</Text><Text style={s.meta}>{wl ? `since ${wl.since}` : ""}</Text></View>
        {wl ? <>
          <View style={s.bn}><Text style={s.bigN}>{wl.latest}</Text><Text style={s.call}>{`${wl.unit}${wl.delta ? ` · ${wl.delta > 0 ? "up" : "down"} ${Math.abs(wl.delta)}` : ""}`}</Text></View>
          <Line7 vals={wl.series} lo={Math.min(...wl.series) - 1} hi={Math.max(...wl.series) + 1} w={win} />
        </> : <Text style={s.body}>Log a weigh-in and the line starts here. It takes five seconds.</Text>}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  meta: { ...ETYPE.meta, fontSize: 15, lineHeight: 20 },
  big: { fontFamily: EFONT.display, fontSize: 78, lineHeight: 72, letterSpacing: -4.7, color: INK },
  bigN: { fontFamily: EFONT.number, fontSize: 72, lineHeight: 72, letterSpacing: -3, color: INK },
  call: { ...ETYPE.callout, fontSize: 17, lineHeight: 24, marginTop: 8 },
  sec: { marginTop: 56 },
  ds: { fontFamily: EFONT.display, fontSize: 46, lineHeight: 44, letterSpacing: -2.8, color: INK },
  sub: { ...ETYPE.callout, fontSize: 17, lineHeight: 24, marginTop: 16 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 20, borderTopWidth: ED.hair, borderTopColor: HAIR },
  rowK: { ...ETYPE.body, fontSize: 18, lineHeight: 26 },
  rowV: { fontFamily: EFONT.number, fontSize: 44, lineHeight: 46, letterSpacing: -1.8, color: INK },
  of: { ...ETYPE.callout, fontSize: 17, fontFamily: undefined },
  lab: { ...ETYPE.label, fontSize: 15, lineHeight: 20 },
  dm: { fontFamily: EFONT.display, fontSize: 76, lineHeight: 68, letterSpacing: -4.9, color: INK, marginTop: 8 },
  body: { ...ETYPE.body, fontSize: 18, lineHeight: 26, marginTop: 16 },
  rh: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  t: { ...ETYPE.title, fontSize: 20, lineHeight: 26 },
  bn: { flexDirection: "row", alignItems: "baseline", gap: 8, marginTop: 8 },
});
