/* RECORD BOOK, as the web's History > Records: a count, "in reach next session", a search once
   there are more than four lifts, one line per lift (best in its main rep range, a dot when
   beaten in the last month), and a page per lift with the rest. Empty: "Nothing to record yet". */
import type React from "react";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../../state/AppState";
import { unitsOf } from "../../lib/workout";
import { Button, Chip, Field, GlassCard, PressableScale, ProgressTrack, Rise, Segmented } from "../kit";
import { ACCENT, C, ELEV, GLASS, SEM, TYPE } from "../theme";
import { announce, useFocusOnChange, useLargeText } from "../a11y";
import { isFresh, loadBook, plural, rbDays, rbSince, rbVal, shortDate, trendText, type Unit } from "./model";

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
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingTop: insets.top + SP.md, paddingBottom: insets.bottom + SP.huge }}
      keyboardShouldPersistTaps="handled" testID="records-screen">
      {one ? <Lift r={one} unit={unit} onBack={() => setOpen(null)} head={head} /> : (<>
        <Rise index={0}>
          <View style={{ paddingHorizontal: GUTTER, marginBottom: SP.md, flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: SP.md }}>
            <Text ref={head} style={TYPE.title} accessibilityRole="header">Record book</Text>
            <Text style={[TYPE.callout, s.count, { color: total ? ACCENT.ink : C.dim }]} testID="records-count">{plural(total, "record")}</Text>
          </View>
        </Rise>
        {onBack ? <Segmented value="records" items={[{ id: "sessions", label: "Sessions", onPress: onBack }, { id: "records", label: "Records", onPress: () => {} }]} /> : null}
        {!book.length ? (
          <GlassCard blur={false} pad={SP.xxl}>
            <Text style={TYPE.headline} testID="records-empty" accessibilityRole="header">Nothing to record yet</Text>
            <Text style={[TYPE.callout, { marginTop: SP.sm }]}>Finish a session and every lift in it starts a page here. A record is kept for each rep range you train in. The first set in a range is your baseline, and beating it is what makes a record.</Text>
          </GlassCard>
        ) : (<>
          {reach.length ? (
            <Rise index={1}>
              <GlassCard blur={false} tone="accent">
                <Text accessibilityRole="header" style={[TYPE.caption, { marginBottom: SP.sm }]}>in reach next session</Text>
                {reach.map((x: Any, i: number) => {
                  const close = x.best && x.last ? (String(x.unit).startsWith("rep") || !(x.best.w > 0) ? x.last.reps / Math.max(1, x.best.reps) : x.last.w / x.best.w) : 0;
                  return (
                    <View key={i} style={{ paddingVertical: SP.sm, flexDirection: "row", gap: SP.md, alignItems: "center", borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderTopColor: GLASS.regular.border }} accessible
                      accessibilityLabel={`${x.r.name}, ${x.band.t} reps. ${x.gap} ${x.unit} short of your record of ${rbVal(x.r, x.best, unit)}. You did ${rbVal(x.r, x.last, unit)} on ${shortDate(x.last.date)}.`}>
                      <View style={s.gap}>
                        <Text style={[TYPE.headline, { color: ACCENT.ink }]}>{x.gap}</Text><Text style={TYPE.micro}>{x.unit}</Text></View>
                      <View style={{ flex: 1 }}>
                        <Text style={TYPE.bodyStrong}>{x.r.name} · {x.band.t}</Text>
                        <Text style={TYPE.caption}>Record {rbVal(x.r, x.best, unit)} · you did {rbVal(x.r, x.last, unit)} on {shortDate(x.last.date)}</Text>
                        <View style={{ marginTop: SP.sm }}><ProgressTrack value={close} tone="accent" height={6} /></View></View>
                    </View>);
                })}
              </GlassCard>
            </Rise>) : null}
          {book.length > 4 ? (
            <View style={{ marginHorizontal: GUTTER }}>
              <Field testID="records-search" value={q} onChangeText={setQ} placeholder="Find a movement" accessibilityLabel="Find a movement" autoCorrect={false} />
            </View>) : null}
          <Text accessibilityRole="header" style={[TYPE.caption, { marginHorizontal: GUTTER, marginTop: SP.sm, marginBottom: SP.sm }]}>your best on each lift</Text>
          {q.trim() && !shown.length ? <GlassCard blur={false}><Text testID="records-no-match" style={TYPE.body}>No matching movements</Text></GlassCard> : null}
          {shown.map((r: Any, i: number) => <LiftRow key={r.key} r={r} i={i} unit={unit} onOpen={setOpen} />)}
          <Text style={[TYPE.caption, { marginHorizontal: GUTTER, marginTop: SP.xs }]}>A dot means beaten in the last month. Tap a lift for the rest.</Text>
        </>)}
      </>)}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  count: { paddingHorizontal: SP.md, paddingVertical: SP.xs, borderRadius: R.pill, borderCurve: "continuous", borderWidth: StyleSheet.hairlineWidth, borderColor: GLASS.regular.border, backgroundColor: GLASS.thin.tint },
  gap: { width: 48, minHeight: 48, borderRadius: R.control, borderCurve: "continuous", alignItems: "center", justifyContent: "center", backgroundColor: ACCENT.soft, borderWidth: StyleSheet.hairlineWidth, borderColor: ACCENT.line },
  liftRow: { flexDirection: "row", alignItems: "center", minHeight: HIT + SP.sm, paddingHorizontal: SP.lg, borderRadius: R.glass, borderCurve: "continuous", borderWidth: StyleSheet.hairlineWidth,
    borderColor: GLASS.regular.border, backgroundColor: GLASS.regular.tint },
  fresh: { borderColor: ACCENT.line },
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
        style={{ marginHorizontal: GUTTER, marginBottom: SP.sm }} contentStyle={[s.liftRow, fresh && s.fresh]}>
        <View style={[s.dot, fresh && { backgroundColor: ACCENT.ink, boxShadow: ELEV.glow(ACCENT.glow) }]} />
        <Text numberOfLines={1} style={[TYPE.bodyStrong, { flex: 1 }]}>{r.name}</Text>
        <Text style={[TYPE.body, { color: C.dim }]}>{val}</Text>
        <Text style={[TYPE.body, { color: C.faint, marginLeft: SP.sm }]}>›</Text>
      </PressableScale>
    </Rise>);
});

function Lift({ r, unit, onBack, head }: { r: Any; unit: Unit; onBack: () => void; head: React.Ref<any> }) {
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
      <Text ref={head} style={TYPE.title} accessibilityRole="header" testID="lift-name">{r.name}</Text>
      <Text style={TYPE.caption}>{plural(r.records.length, "record")} · {plural(r.sessions, "session")}</Text>
    </Rise>
    <View style={{ paddingHorizontal: SP.lg }}><Button kind="quiet" title="‹ Record book" onPress={onBack} testID="lift-back" /></View>
    {/* THE MOMENT: your best, as the one big figure, lit */}
    <Rise index={1}>
      <GlassCard blur={false} tone={t.up ? "good" : "accent"} pad={SP.xxl}>
        <Text style={[TYPE.display, { fontSize: 48, lineHeight: 52, textShadowColor: ACCENT.glow, textShadowRadius: 26 }]} testID="lift-best" maxFontSizeMultiplier={1.4}
          accessibilityLabel={`Your best, ${rbVal(r, best, unit)}`}>{rbVal(r, best, unit)}</Text>
        <Text style={[TYPE.caption, { marginTop: SP.xs }]}>Your best · {r.bw ? "bodyweight" : `${main.t} reps`}</Text>
        <Text style={[TYPE.callout, { marginTop: SP.md }]}>{isRec
          ? `${shortDate(best.date)}, beat ${rbVal(r, newest.beat, unit)}, which stood ${rbDays(newest.stood)}`
          : `Set ${shortDate(best.date)}, standing ${rbDays(rbSince(best.at))}`}</Text>
        <View style={{ alignSelf: "flex-start", marginTop: SP.md }}><Chip tone={t.up ? "good" : "plain"}><Text testID="lift-trend">{t.text}</Text></Chip></View>
      </GlassCard>
    </Rise>
    {others.length ? <Rise index={2}><GlassCard blur={false}>{others.map((o: Any, i: number) => (
      <View key={o.band.k} style={{ flexDirection: large ? "column" : "row", alignItems: large ? "flex-start" : "center", paddingVertical: SP.sm, borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderTopColor: GLASS.regular.border }} accessible
        accessibilityLabel={`${o.band.t} reps, best ${rbVal(r, o.best, unit)}, ${shortDate(o.best.date)}`}>
        <Text style={[TYPE.caption, large ? { marginBottom: 2 } : { minWidth: 56, marginRight: SP.sm }]}>{o.band.t}</Text>
        <Text style={[TYPE.bodyStrong, large ? null : { flex: 1 }]}>{rbVal(r, o.best, unit)}</Text>
        <Text style={TYPE.caption}>{shortDate(o.best.date)}</Text>
      </View>))}</GlassCard></Rise> : null}
    {best.add > 0 ? <Text style={[TYPE.caption, { marginHorizontal: GUTTER, marginBottom: SP.sm }]}>Every figure here includes the {best.add} {unit} bar. A set on a different bar is kept apart, and never compared.</Text> : null}
    {rest.length ? (<>
      <Text accessibilityRole="header" style={[TYPE.caption, { marginHorizontal: GUTTER, marginBottom: SP.sm }]}>Earlier records · {rest.length}</Text>
      <GlassCard blur={false}>{rest.map((x: Any, i: number) => (
        <View key={i} style={{ paddingVertical: SP.sm, borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderTopColor: GLASS.regular.border }} accessible
          accessibilityLabel={`${rbVal(r, x, unit)}, ${shortDate(x.date)}. Beat ${rbVal(r, x.beat, unit)}, which stood ${rbDays(x.stood)}.`}>
          <Text style={TYPE.body}>{rbVal(r, x, unit)} <Text style={TYPE.caption}>{shortDate(x.date)}</Text></Text>
          <Text style={TYPE.caption}>beat {rbVal(r, x.beat, unit)} · {x.band.t} reps · that one stood {rbDays(x.stood)}</Text>
        </View>))}</GlassCard>
    </>) : null}
    <Text style={[TYPE.caption, { marginHorizontal: GUTTER }]} testID="lift-totals">{r.sets} sets · {Math.round(r.reps)} reps{r.vol > 0 ? ` · ${Math.round(r.vol).toLocaleString("en-US")} ${unit} moved` : ""}</Text>
  </>);
}
