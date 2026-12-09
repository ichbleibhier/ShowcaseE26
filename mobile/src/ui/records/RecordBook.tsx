/* RECORD BOOK, as the web's History > Records: a count, "in reach next session", a search once
   there are more than four lifts, one line per lift (best in its main rep range, a dot when
   beaten in the last month), and a page per lift with the rest. Empty: "Nothing to record yet". */
import type React from "react";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../../state/AppState";
import { unitsOf } from "../../lib/workout";
import { Button, Chip, Field, PressableScale, ProgressTrack, Rise, Segmented } from "../kit";
import { E, ETYPE } from "../theme";
import { GlassHead } from "../editorial/GlassHead";
import { ED } from "../tokens";
import { announce, useFocusOnChange, useLargeText } from "../a11y";
import { isFresh, liftChart, liftHistory, loadBook, plural, rbDays, rbSince, rbVal, shortDate, trendText, type Unit } from "./model";
import Svg, { Circle, Polyline } from "react-native-svg";

import { GAP, GUTTER, HIT, R, SP } from "../tokens";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function RecordBook({ onBack }: { onBack?: () => void }) {
  const { state } = useApp();
  const insets = useSafeAreaInsets();
  const unit = unitsOf(state) as Unit;
  const { book, reach } = useMemo(() => loadBook(state), [state]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const total = book.reduce((t: number, r: Any) => t + r.records.length, 0);
  /* going into a lift, or back, moves VoiceOver to the new page's heading and says where it is */
  const head = useFocusOnChange(open);
  useEffect(() => { if (open !== null) announce(`${book.find((r: Any) => r.key === open)?.name ?? "Lift"}, record page`, { queue: true }); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = useMemo(() => book.filter((r: Any) => r.name.toLowerCase().includes(q.trim().toLowerCase())).filter((r: Any) => { const b = r.mainBand ? r.bands[r.mainBand.k] : null; return !!(b && b.best); }), [book, q]);
  /* after a pause in typing, say how many movements match */
  const firstQ = useRef(true);
  useEffect(() => {
    if (firstQ.current) { firstQ.current = false; return; }
    if (!q.trim()) return;
    const t = setTimeout(() => announce(shown.length ? `${shown.length} ${shown.length === 1 ? "movement" : "movements"}` : "No matching movements", { queue: true }), 700);
    return () => clearTimeout(t);
  }, [q, shown.length]);
  const one = open ? book.find((r: Any) => r.key === open) : null;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: E.bg }} contentContainerStyle={{ paddingTop: insets.top + SP.md, paddingBottom: insets.bottom + SP.huge }}
      keyboardShouldPersistTaps="handled" testID="records-screen">
      {one ? <Lift r={one} unit={unit} onBack={() => setOpen(null)} head={head} history={liftHistory(state, one.name)} /> : (<>
        <Rise index={0}>
          <View style={{ paddingHorizontal: ED.gutter, flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: SP.md, minHeight: HIT }}>
            <Text ref={head} style={ETYPE.title} accessibilityRole="header">Record book</Text>
            <Text style={[ETYPE.meta, { color: total ? E.green : E.ink3 }]} testID="records-count">{plural(total, "record")}</Text>
          </View>
          <View style={{ paddingTop: SP.sm, paddingBottom: SP.md }}>
            {/* the amber star head has "rec / ords." baked in, so the word is not drawn a second time */}
            <GlassHead head="records" label="Records" testID="records-head" />
          </View>
        </Rise>
        {onBack ? <Segmented value="records" items={[{ id: "sessions", label: "Sessions", onPress: onBack }, { id: "records", label: "Records", onPress: () => {} }]} /> : null}
        {!book.length ? (
          <View style={{ marginHorizontal: ED.gutter, paddingTop: SP.xl, borderTopWidth: ED.hair, borderTopColor: E.hair }}>
            <Text style={ETYPE.numXS} testID="records-empty" accessibilityRole="header">Nothing to record yet</Text>
            <Text style={[ETYPE.callout, { marginTop: SP.sm }]}>Finish a session and every lift in it starts a page here. A record is kept for each rep range you train in. The first set in a range is your baseline, and beating it is what makes a record.</Text>
          </View>
        ) : (<>
          {reach.length ? (
            <Rise index={1}>
              <View style={{ marginBottom: SP.lg }}>
                <Text accessibilityRole="header" style={[ETYPE.label, { marginHorizontal: ED.gutter, marginBottom: SP.xs }]}>in reach next session</Text>
                {reach.map((x: Any, i: number) => {
                  const close = x.best && x.last ? (String(x.unit).startsWith("rep") || !(x.best.w > 0) ? x.last.reps / Math.max(1, x.best.reps) : x.last.w / x.best.w) : 0;
                  return (
                    <View key={i} style={{ paddingVertical: ED.rowPad, marginHorizontal: ED.gutter, flexDirection: "row", gap: SP.md, alignItems: "center", borderBottomWidth: ED.hair, borderBottomColor: E.hair }} accessible
                      accessibilityLabel={`${x.r.name}, ${x.band.t} reps. ${x.gap} ${x.unit} short of your record of ${rbVal(x.r, x.best, unit)}. You did ${rbVal(x.r, x.last, unit)} on ${shortDate(x.last.date)}.`}>
                      <View style={s.gap}>
                        <Text style={ETYPE.numS}>{x.gap}</Text><Text style={ETYPE.label}>{x.unit}</Text></View>
                      <View style={{ flex: 1 }}>
                        <Text style={ETYPE.bodyStrong}>{x.r.name} · {x.band.t}</Text>
                        <Text style={ETYPE.label}>Record {rbVal(x.r, x.best, unit)} · you did {rbVal(x.r, x.last, unit)} on {shortDate(x.last.date)}</Text>
                        <View style={{ marginTop: SP.sm }}><ProgressTrack value={close} tone="accent" height={6} /></View></View>
                    </View>);
                })}
              </View>
            </Rise>) : null}
          {book.length > 4 ? (
            <View style={{ marginHorizontal: GUTTER }}>
              <Field testID="records-search" value={q} onChangeText={setQ} placeholder="Find a movement" accessibilityLabel="Find a movement" autoCorrect={false} />
            </View>) : null}
          <Text accessibilityRole="header" style={[ETYPE.label, { marginHorizontal: ED.gutter, marginTop: SP.lg, marginBottom: SP.xs }]}>your best on each lift</Text>
          {q.trim() && !shown.length ? <View style={{ marginHorizontal: ED.gutter, paddingVertical: SP.md }}><Text testID="records-no-match" style={ETYPE.body}>No matching movements</Text></View> : null}
          {shown.map((r: Any, i: number) => <LiftRow key={r.key} r={r} i={i} unit={unit} onOpen={setOpen} />)}
          <Text style={[ETYPE.label, { marginHorizontal: GUTTER, marginTop: SP.xs }]}>A dot means beaten in the last month. Tap a lift for the rest.</Text>
        </>)}
      </>)}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  gap: { width: 56, minHeight: 48, alignItems: "flex-start", justifyContent: "center" },
  liftRow: { flexDirection: "row", alignItems: "center", minHeight: HIT + SP.sm, paddingVertical: SP.xs, borderBottomWidth: ED.hair, borderBottomColor: E.hair },
  fresh: {},
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: SP.md, backgroundColor: "transparent" },
});

/* one line per lift, memoised: typing in the search box re-renders only the rows whose props changed (setOpen is stable) */
const LiftRow = memo(function LiftRow({ r, i, unit, onOpen }: { r: Any; i: number; unit: Unit; onOpen: (k: string) => void }) {
  const b = r.bands[r.mainBand.k];
  const fresh = isFresh(r), val = rbVal(r, b.best, unit);
  return (
    <Rise index={Math.min(i, 6) + 2}>
      <PressableScale testID={`records-row-${r.key}`} onPress={() => onOpen(r.key)} accessibilityRole="button" scale={false}
        accessibilityLabel={`${r.name}, best ${val}${fresh ? ", beaten in the last month" : ""}. Opens the page for this lift.`}
        style={{ marginHorizontal: ED.gutter }} contentStyle={[s.liftRow, fresh && s.fresh]}>
        <View style={[s.dot, fresh && { backgroundColor: E.green }]} />
        <Text numberOfLines={1} style={[ETYPE.bodyStrong, { flex: 1 }]}>{r.name}</Text>
        <Text style={[ETYPE.numXS, { fontSize: 18 }]}>{val}</Text>
        <Text style={[ETYPE.body, { color: E.ink3, marginLeft: SP.sm }]}>›</Text>
      </PressableScale>
    </Rise>);
});

function Lift({ r, unit, onBack, head, history = [] }: { r: Any; unit: Unit; onBack: () => void; head: React.Ref<any>; history?: Any[] }) {
  const large = useLargeText();
  const main = r.mainBand, b = main ? r.bands[main.k] : null, best = b && b.best;
  if (!best) return null;
  const t = trendText(r, unit);
  const newest = r.records.find((x: Any) => x.band.k === main.k);
  const isRec = newest && newest.at === best.at;
  const others = Object.keys(r.bands).filter((k) => k !== main.k).map((k) => r.bands[k]).filter((o: Any) => o.best);
  const rest = r.records.filter((x: Any) => !isRec || x.at !== best.at);
  return (<>
    <Rise index={0} style={{ paddingHorizontal: GUTTER, marginBottom: SP.sm }}>
      <Text ref={head} style={ETYPE.title} accessibilityRole="header" testID="lift-name">{r.name}</Text>
      <Text style={ETYPE.label}>{plural(r.records.length, "record")} · {plural(r.sessions, "session")}</Text>
    </Rise>
    <View style={{ paddingHorizontal: SP.lg }}><Button kind="quiet" title="‹ Record book" onPress={onBack} testID="lift-back" /></View>
    {/* THE MOMENT: your best, as the one big figure, lit */}
    <Rise index={1}>
      <View style={{ marginHorizontal: ED.gutter, paddingVertical: SP.xl, borderTopWidth: ED.hair, borderBottomWidth: ED.hair, borderColor: E.hair, marginBottom: SP.md }}>
        <Text style={[ETYPE.num, { fontSize: 48, lineHeight: 52, color: t.up ? E.green : E.ink }]} testID="lift-best" maxFontSizeMultiplier={1.4}
          accessibilityLabel={`Your best, ${rbVal(r, best, unit)}`}>{rbVal(r, best, unit)}</Text>
        <Text style={[ETYPE.label, { marginTop: SP.xs }]}>Your best · {r.bw ? "bodyweight" : `${main.t} reps`}</Text>
        <Text style={[ETYPE.callout, { marginTop: SP.md }]}>{isRec
          ? `${shortDate(best.date)}, beat ${rbVal(r, newest.beat, unit)}, which stood ${rbDays(newest.stood)}`
          : `Set ${shortDate(best.date)}, standing ${rbDays(rbSince(best.at))}`}</Text>
        <View style={{ alignSelf: "flex-start", marginTop: SP.md }}><Chip tone={t.up ? "good" : "plain"}><Text testID="lift-trend">{t.text}</Text></Chip></View>
      </View>
    </Rise>
    {others.length ? <Rise index={2}><View>{others.map((o: Any, i: number) => (
      <View key={o.band.k} style={{ flexDirection: large ? "column" : "row", alignItems: large ? "flex-start" : "center", paddingVertical: ED.rowPad, marginHorizontal: ED.gutter, borderBottomWidth: ED.hair, borderBottomColor: E.hair }} accessible
        accessibilityLabel={`${o.band.t} reps, best ${rbVal(r, o.best, unit)}, ${shortDate(o.best.date)}`}>
        <Text style={[ETYPE.label, large ? { marginBottom: 2 } : { minWidth: 56, marginRight: SP.sm }]}>{o.band.t}</Text>
        <Text style={[ETYPE.bodyStrong, large ? null : { flex: 1 }]}>{rbVal(r, o.best, unit)}</Text>
        <Text style={ETYPE.label}>{shortDate(o.best.date)}</Text>
      </View>))}</View></Rise> : null}
    {best.add > 0 ? <Text style={[ETYPE.label, { marginHorizontal: GUTTER, marginBottom: SP.sm }]}>Every figure here includes the {best.add} {unit} bar. A set on a different bar is kept apart, and never compared.</Text> : null}
    {rest.length ? (<>
      <Text accessibilityRole="header" style={[ETYPE.label, { marginHorizontal: GUTTER, marginBottom: SP.sm }]}>Earlier records · {rest.length}</Text>
      <View>{rest.map((x: Any, i: number) => (
        <View key={i} style={{ paddingVertical: ED.rowPad, marginHorizontal: ED.gutter, borderBottomWidth: ED.hair, borderBottomColor: E.hair }} accessible
          accessibilityLabel={`${rbVal(r, x, unit)}, ${shortDate(x.date)}. Beat ${rbVal(r, x.beat, unit)}, which stood ${rbDays(x.stood)}.`}>
          <Text style={ETYPE.body}>{rbVal(r, x, unit)} <Text style={ETYPE.label}>{shortDate(x.date)}</Text></Text>
          <Text style={ETYPE.label}>beat {rbVal(r, x.beat, unit)} · {x.band.t} reps · that one stood {rbDays(x.stood)}</Text>
        </View>))}</View>
    </>) : null}
    <LiftSessions r={r} unit={unit} list={history} />
    <Text style={[ETYPE.label, { marginHorizontal: GUTTER }]} testID="lift-totals">{r.sets} sets · {Math.round(r.reps)} reps{r.vol > 0 ? ` · ${Math.round(r.vol).toLocaleString("en-US")} ${unit} moved` : ""}</Text>
  </>);
}

/* EVERY SESSION ON THIS LIFT (lane FG; the web's liftHistoryHTML and liftChartHTML): one thin line through the top
   set of each session, no axes, the first and last values and dates under it; then the last eight sessions as
   hairline rows. Green only when the line ends higher than it started (a new best is the only other green). */
function LiftSessions({ r, unit, list }: { r: Any; unit: Unit; list: Any[] }) {
  const { width } = useWindowDimensions();
  if (!list.length) return null;
  const W = Math.max(200, Math.min(width, 520) - ED.gutter * 2), H = 92;
  const c = liftChart(list, !!r.bw, W, H);
  const say = (v: number) => (r.bw ? `${v} reps` : `${Math.round(v * 10) / 10} ${unit}`);
  const recent = list.slice().reverse(), show = recent.slice(0, 8);
  const ink = c && c.rising ? E.green : E.ink2;
  return (
    <View testID="lift-sessions" style={{ marginBottom: SP.lg }}>
      <Text accessibilityRole="header" style={[ETYPE.label, { marginHorizontal: GUTTER, marginTop: SP.lg, marginBottom: SP.sm }]}>Every session on this lift · {list.length}</Text>
      {c ? (
        <View testID="lift-chart" accessible accessibilityRole="image" style={{ marginHorizontal: ED.gutter, marginBottom: SP.md }}
          accessibilityLabel={`Top set over ${list.length} sessions, from ${say(c.pts[0].v)} on ${shortDate(c.pts[0].date)} to ${say(c.pts[c.pts.length - 1].v)} on ${shortDate(c.pts[c.pts.length - 1].date)}`}>
          <Svg width={W} height={H}>
            <Polyline points={c.pts.map((p) => p.x + "," + p.y).join(" ")} fill="none" stroke={ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            {c.pts.map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={p.last ? 3.4 : 2} fill={p.last ? ink : E.hair} />)}
          </Svg>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: SP.xs }}>
            <Text style={ETYPE.label}>{say(c.pts[0].v)} · {shortDate(c.pts[0].date)}</Text>
            <Text style={ETYPE.label}>{say(c.pts[c.pts.length - 1].v)} · {shortDate(c.pts[c.pts.length - 1].date)}</Text>
          </View>
        </View>
      ) : null}
      {show.map((x, i) => {
        const more = [x.sets + " sets", x.top.rpe ? "RPE " + x.top.rpe : "", x.from ? "for " + x.from : ""].filter(Boolean).join(" · ");
        return (
          <View key={i} testID={`lift-session-${i}`} accessible accessibilityLabel={`${shortDate(x.date)}, top set ${rbVal(r, x.top, unit)}, ${more}`}
            style={{ flexDirection: "row", alignItems: "baseline", paddingVertical: SP.md, marginHorizontal: ED.gutter, borderBottomWidth: ED.hair, borderBottomColor: E.hair }}>
            <Text style={[ETYPE.label, { width: 60 }]}>{shortDate(x.date)}</Text>
            <Text style={[ETYPE.bodyStrong, { flex: 1 }]}>{rbVal(r, x.top, unit)}</Text>
            <Text style={ETYPE.label} numberOfLines={1}>{more}</Text>
          </View>);
      })}
      {recent.length > show.length ? <Text style={[ETYPE.label, { marginHorizontal: GUTTER, marginTop: SP.sm }]}>Showing the last {show.length} of {recent.length}. The chart has all of them.</Text> : null}
    </View>
  );
}
