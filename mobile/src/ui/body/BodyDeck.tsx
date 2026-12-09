/* THE BODY DECK (owner, decision 28: "swipable cards ... put the liquid shapes on that page").
   The summary the page opens on: five cards you swipe, one topic each (today, recovery, load, weak points, body weight), each with one
   number, one sentence and a small live glass shape (the drop, the capsule, the star, the ring). The next card peeks in; the
   deck snaps; the shape turns a little as you swipe. A card opens a sheet: one chart, a few hairline rows, plain words, and a row
   that scrolls to the full section it came from. Every figure is the engine's, the same ones the sections below use. Cream and
   grey; green only when the verdict is good. The web's deck is bodyDeckHTML in index.html. */
import { useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { Button, PressableScale } from "../kit";
import { GlassShape, useDeckScroll } from "../glass/GlassShape";
import { E, ETYPE } from "../theme";
import { ED, SP } from "../tokens";
import { joinLabel, useLargeText } from "../a11y";
import { BodySheet } from "./BodySheets";
import { fmtW, gName, plain, r1, type BodyView } from "./model";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const GAP = 12;

interface Card { id: string; k: string; shape: string | null; big: string; unit: string; line: string; list?: [string, string][];
  sheet: { big: string; title: string; line: string; chart: ReactChart | null; cap: string; sub: string; rows: [string, string, string][]; hint: string; go: [string, string][] } }
type ReactChart = { kind: "line" | "bars"; vals: number[]; a: string; b: string };

function Chart({ c }: { c: ReactChart }) {
  const W = 320, H = 96, pad = 8, v = c.vals, real = v.filter((x) => x != null);
  if (real.length < 2) return null;
  const lo = Math.min(...real), hi = Math.max(...real), span = hi - lo || 1, n = v.length;
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ marginTop: SP.sm }}>
      <Svg width="100%" height={H + 18} viewBox={`0 0 ${W} ${H + 18}`}>
        <Path d={`M0 ${H - pad}H${W}M0 ${H / 2}H${W}`} stroke="rgba(235,230,220,.13)" fill="none" />
        {c.kind === "line" ? (() => {
          const pts = v.map((x, i) => [pad + (W - pad * 2) * i / Math.max(1, n - 1), H - pad - (H - pad * 2) * (x - lo) / span]);
          const last = pts[pts.length - 1];
          return <><Path d={"M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L")} stroke={E.ink} strokeWidth={2.2} fill="none" strokeLinejoin="round" strokeLinecap="round" /><Circle cx={last[0]} cy={last[1]} r={4.5} fill={E.ink} /></>;
        })() : (() => {
          const gap = 8, bw = (W - gap * (n - 1)) / n, top = Math.max(1, ...v);
          return <>{v.map((x, i) => { const h = Math.max(x ? 3 : 1, H * x / top); return <Rect key={i} x={i * (bw + gap)} y={H - h} width={bw} height={h} rx={3} fill={i === n - 1 ? E.ink : "rgba(235,230,220,.3)"} />; })}</>;
        })()}
      </Svg>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: -6 }}><Text style={ETYPE.label}>{c.a}</Text><Text style={ETYPE.label}>{c.b}</Text></View>
    </View>
  );
}

export function deckModel(view: BodyView): Card[] {
  const { A, status: st, recTiles: rt, tiles, e, unit, list } = view;
  const t = A.totals, win = A.win;
  const rec = rt[0], fat = rt[1], load = rt[2], sleep = rt[3];
  const hard = tiles[0].val, none = plain(tiles[1].val).trim() === "," || tiles[1].val === "\u2014", avg = none ? "-" : tiles[1].val;
  const tr: Any[] = e.bodyTrends();
  const fatW = e.trendWord(tr.map((d: Any) => d.fat), true), setsW = e.trendWord(tr.map((d: Any) => d.sets), false);
  const day0 = new Date(tr[0].at).toLocaleDateString(undefined, { weekday: "short" });
  const weak: Any[] = view.hasHistory ? A.weak || [] : [];
  const wt = list.filter((x: Any) => x.w > 0);
  const wtr: Any = e.weightTrend();
  const signed = (n: number) => (n > 0 ? "+" : "") + r1(n);
  const fatChart: ReactChart = { kind: "line", vals: tr.map((d: Any) => d.fat), a: day0, b: "today" };
  const noSleep = sleep.val === "Not logged";
  const recLine = plain(rec.note).replace(/\.$/, "") + (fatW.word === "Rising" ? ", though tiredness crept up this week." : fatW.word === "Falling" ? ", and tiredness is easing." : ".");
  const cards: Card[] = [];
  cards.push({ id: "today", k: "today", shape: null, big: st.title, unit: "", line: plain(st.line),
    sheet: { big: "", title: st.title, line: plain(st.advice), chart: fatChart, cap: `tiredness, last 7 days, ${String(fatW.word).toLowerCase()}`, sub: "what this is read from",
      rows: [["Recovery", `${t.rec}%`, plain(rec.note)], ["Tiredness", String(fat.val).toLowerCase(), `${plain(fat.note)} "Rising" means higher than a week ago, not that it is high.`],
        ["Training load", String(load.val).toLowerCase(), plain(load.note)], ["Sleep", noSleep ? "not logged" : String(sleep.val).toLowerCase(), plain(sleep.note)]], hint: "",
      go: [["cycle", "Where you are in the cycle"], ["trend", "How the last week went"]] } });
  cards.push({ id: "recovery", k: "recovery", shape: "rbox", big: `${t.rec}%`, unit: "", line: recLine,
    sheet: { big: `${t.rec}%`, title: "Recovery", line: recLine, chart: fatChart, cap: `tiredness, last 7 days, ${String(fatW.word).toLowerCase()}`, sub: "what it is made of",
      rows: [["Tiredness", String(fat.val).toLowerCase(), `${plain(fat.sub)}. ${plain(fat.note)}`], ["Training load", String(load.val).toLowerCase(), plain(load.note)],
        ...(noSleep ? [] : [["Sleep", String(sleep.val).toLowerCase(), plain(sleep.note)] as [string, string, string]])], hint: noSleep ? plain(sleep.note) : "", go: [["trend", "Last 7 days in full"]] } });
  cards.push({ id: "load", k: "load", shape: "capsule", big: String(t.setsWk), unit: "sets", line: `Every working set ${win.short}. ${hard} of them this calendar week were hard sets.`,
    sheet: { big: `${t.setsWk} sets`, title: "Load", line: `That counts every working set ${win.short}. The ${hard} hard sets are only this calendar week, and only sets that took at least half effort credit.`,
      chart: { kind: "bars", vals: tr.map((d: Any) => d.sets), a: day0, b: "today" }, cap: `sets per day, last 7 days, ${String(setsW.word).toLowerCase()}`, sub: "why these differ",
      rows: [["Training load", String(load.val).toLowerCase(), `Compares ${win.short} with your usual. ${plain(load.note)}`], [`Sets ${win.short}`, String(t.setsWk), "Every working set in the cycle."],
        ["Hard sets this week", String(hard), "This calendar week, at least half effort credit."], ["Last 7 days", String(setsW.word).toLowerCase(), "The bars above, a shorter window than the cycle."]],
      hint: "", go: [["load", "Load by muscle"]] } });
  const top3 = weak.slice(0, 3);
  cards.push({ id: "weak", k: "weak points", shape: "star", big: String(view.hasHistory ? weak.length : 0), unit: "to look at",
    list: top3.map((w: Any): [string, string] => [gName(w.muscle), plain(w.act)]),
    line: !view.hasHistory ? "Train a few more times and this will start pointing out gaps." : weak.length ? "" : "Nothing needs fixing right now.",
    sheet: { big: view.hasHistory ? String(weak.length) : "", title: "Weak points", chart: null, cap: "", sub: "",
      line: !view.hasHistory ? "It needs about a week of sessions before it can tell a real gap from a workout that has not come round yet." : weak.length ? "Where you are doing too little or too much work, most urgent first." : "Every muscle is getting a sensible amount of work.",
      rows: weak.map((w: Any): [string, string, string] => [gName(w.muscle), w.sev >= 3 ? "soon" : w.sev === 2 ? "worth doing" : "minor", plain(w.act)]), hint: "", go: [["weak", "Open weak points to act on them"]] } });
  cards.push({ id: "weight", k: "body weight", shape: "torus", big: avg, unit: avg === "—" ? "" : unit,
    line: avg === "—" ? "No weigh-in in the last 7 days. Log one and the trend starts here." : wtr ? `7-day average. ${signed(wtr.delta)} ${unit} across weekly readings.` : "7-day average.",
    sheet: { big: avg === "—" ? "" : `${avg} ${unit}`, title: "Body weight", line: avg === "—" ? "Nothing logged in the last 7 days." : "The average of this week's weigh-ins.",
      chart: wt.length >= 2 ? { kind: "line", vals: wt.slice(0, 10).reverse().map((x: Any) => Number(x.w)), a: wt.slice(0, 10).reverse()[0].d.slice(5), b: "latest" } : null,
      cap: "", sub: wt.length ? "readings" : "",
      rows: wt.length ? [["Latest", fmtW(wt[0].w, unit), wt[0].d], ...(wtr ? [["Across weekly readings", `${signed(wtr.delta)} ${unit}`, ""] as [string, string, string]] : [])] : [],
      hint: wt.length ? (wt.length === 1 ? "One weigh-in so far. Two more and a line appears." : "") : "A weigh-in takes five seconds and starts the trend.", go: [["you", wt.length ? "All weigh-ins, and log one" : "Log a weigh-in"]] } });
  return cards;
}

export function BodyDeck({ view, verdict, onGo }: { view: BodyView; verdict: { title: string; line: string; tone: string }; onGo: (section: string) => void }) {
  const win = useWindowDimensions().width;
  const large = useLargeText();
  const cards = useMemo(() => deckModel(view), [view]);
  const [idx, setIdx] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const scrollX = useDeckScroll();
  const cw = Math.min(340, win - ED.gutter - 44);       // the card, with the next one peeking at the right
  const step = cw + GAP;
  const held = useRef<Card | null>(null);
  const card = cards.find((c) => c.id === open) || held.current;
  if (card && open) held.current = card;
  const green = verdict.tone === "good";
  return (
    <View testID="body-deck">
      <View style={{ flexDirection: "row", justifyContent: "space-between", paddingHorizontal: ED.gutter, paddingBottom: SP.sm }}>
        <Text style={ETYPE.meta}>your body</Text>
        <Text testID="body-deck-count" accessibilityLiveRegion="polite" style={ETYPE.meta}>{`${idx + 1} of ${cards.length}`}</Text>
      </View>
      <ScrollView horizontal decelerationRate="fast" snapToInterval={step} snapToAlignment="start" showsHorizontalScrollIndicator={false} testID="body-deck-track"
        scrollEventThrottle={16} contentContainerStyle={{ paddingHorizontal: ED.gutter, gap: GAP }}
        onScroll={(e) => { const x = e.nativeEvent.contentOffset.x; scrollX.value = x; const i = Math.max(0, Math.min(cards.length - 1, Math.round(x / step))); if (i !== idx) setIdx(i); }}>
        {cards.map((c, i) => (
          <PressableScale key={c.id} testID={`deck-${c.id}`} accessibilityRole="button" scale={false} onPress={() => setOpen(c.id)}
            accessibilityLabel={joinLabel([c.k, c.id === "today" ? c.big : `${c.big} ${c.unit}`.trim(), c.line], ". ")} accessibilityHint={`Card ${i + 1} of ${cards.length}. Opens the detail`}
            style={{ width: cw, opacity: i === idx ? 1 : .62 }} contentStyle={[s.card, { width: cw, minHeight: large ? 0 : 232 }]}>
            {c.shape ? <View style={s.shape}><GlassShape type={c.shape} active={Math.abs(i - idx) <= 1} scrollX={scrollX} /></View> : null}
            <Text style={ETYPE.label}>{c.k}</Text>
            {c.id === "today"
              ? <View testID="body-verdict" accessible accessibilityLabel={joinLabel([`Your body: ${verdict.title}`, plain(verdict.line)], ". ")}>
                  <Text style={[ETYPE.displayS, { marginTop: SP.xs, color: green ? E.green : E.ink, textTransform: "lowercase" }]} maxFontSizeMultiplier={1.4}>{verdict.title}</Text>
                  <Text style={[ETYPE.body, { marginTop: SP.sm, color: E.ink2 }]}>{plain(verdict.line)}</Text>
                </View>
              : <View style={{ flexDirection: "row", alignItems: "baseline", gap: SP.sm, marginTop: SP.xs }}>
                  <Text style={ETYPE.num} maxFontSizeMultiplier={1.3} numberOfLines={1} adjustsFontSizeToFit>{c.big}</Text>
                  {c.unit ? <Text style={ETYPE.callout}>{c.unit}</Text> : null}
                </View>}
            {c.list && c.list.length ? <View style={{ marginTop: SP.sm }}>{c.list.map(([a, b]) => (
              <View key={a} style={s.li}><Text style={ETYPE.bodyStrong}>{a}</Text><Text style={ETYPE.callout} numberOfLines={2}>{b}</Text></View>))}</View> : null}
            {c.id !== "today" && c.line ? <Text style={[ETYPE.callout, { marginTop: SP.sm }]}>{c.line}</Text> : null}
            <View style={{ marginTop: "auto", paddingTop: SP.md }}>
              {c.id === "today" ? <Button testID="deck-today-why" title="Why this" onPress={() => setOpen("today")} /> : <Text style={[ETYPE.callout, { color: E.ink2 }]}>{c.id === "weak" ? "show all" : "details"}  ›</Text>}
            </View>
          </PressableScale>))}
      </ScrollView>
      <View style={s.dots} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {cards.map((c, i) => <View key={c.id} style={[s.dot, i === idx && s.dotOn]} />)}
      </View>
      <BodySheet open={!!open} onClose={() => setOpen(null)} title={card ? card.k : ""} testID="body-deck-sheet">
        {card ? (
          <View testID={`deck-sheet-${card.id}`}>
            {card.sheet.big ? <Text style={ETYPE.num} maxFontSizeMultiplier={1.3}>{card.sheet.big}</Text> : <Text style={ETYPE.title} accessibilityRole="header">{card.sheet.title}</Text>}
            <Text style={[ETYPE.body, { marginTop: SP.sm, color: E.ink2 }]}>{card.sheet.line}</Text>
            {card.sheet.chart ? <><Chart c={card.sheet.chart} />{card.sheet.cap ? <Text style={[ETYPE.label, { marginTop: SP.xs }]}>{card.sheet.cap}</Text> : null}</> : null}
            {card.sheet.sub ? <Text style={[ETYPE.label, { marginTop: SP.lg, marginBottom: SP.xs }]}>{card.sheet.sub}</Text> : null}
            {card.sheet.rows.map(([a, b, c], i) => (
              <View key={`${a}${i}`} accessible accessibilityLabel={joinLabel([a, b, c], ". ")} style={s.row}>
                <View style={{ flex: 1 }}><Text style={ETYPE.bodyStrong}>{a}</Text>{c ? <Text style={[ETYPE.callout, { marginTop: 2 }]}>{c}</Text> : null}</View>
                <Text style={ETYPE.body}>{b}</Text>
              </View>))}
            {card.sheet.hint ? <Text style={[ETYPE.callout, { marginVertical: SP.md }]}>{card.sheet.hint}</Text> : null}
            <View style={{ marginTop: SP.md }}>{card.sheet.go.map(([sec, label]) => (
              <PressableScale key={sec} testID={`deck-go-${sec}`} accessibilityRole="button" scale={false} accessibilityHint="Scrolls to it"
                onPress={() => { setOpen(null); setTimeout(() => onGo(sec), 350); }} contentStyle={s.go}>
                <Text style={ETYPE.bodyStrong}>{label}</Text><Text style={[ETYPE.bodyStrong, { color: E.ink3 }]}>›</Text>
              </PressableScale>))}</View>
          </View>) : null}
      </BodySheet>
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: 24, padding: 18, backgroundColor: E.raise, borderWidth: 1, borderColor: "rgba(235,230,220,.13)" },
  shape: { position: "absolute", right: 0, top: -4 },
  li: { paddingVertical: 9, borderTopWidth: ED.hair, borderTopColor: E.hair },
  dots: { flexDirection: "row", justifyContent: "center", gap: 7, paddingTop: SP.md },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "rgba(235,230,220,.22)" },
  dotOn: { width: 20, backgroundColor: E.ink },
  row: { flexDirection: "row", gap: SP.md, paddingVertical: 13, borderTopWidth: ED.hair, borderTopColor: E.hair },
  go: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 48, borderTopWidth: ED.hair, borderTopColor: E.hair },
});
