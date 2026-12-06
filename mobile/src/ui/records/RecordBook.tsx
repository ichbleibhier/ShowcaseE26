/* RECORD BOOK, as the web's History > Records: a count, "in reach next session", a search once
   there are more than four lifts, one line per lift (best in its main rep range, a dot when
   beaten in the last month), and a page per lift with the rest. Empty: "Nothing to record yet". */
import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../../state/AppState";
import { unitsOf } from "../../lib/workout";
import { Button, Card, Label } from "../kit";
import { C, T } from "../theme";
import { announce, useFocusOnChange, useLargeText } from "../a11y";
import { isFresh, loadBook, plural, rbDays, rbSince, rbVal, shortDate, trendText, type Unit } from "./model";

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
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled" testID="records-screen">
      {one ? <Lift r={one} unit={unit} onBack={() => setOpen(null)} head={head} /> : (<>
        <View style={{ paddingHorizontal: 20, marginBottom: 12, flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between" }}>
          <Text ref={head} style={[T.h2, { marginRight: 12 }]} accessibilityRole="header">Record book</Text>
          <Text style={T.small} testID="records-count">{plural(total, "record")}</Text>
        </View>
        {onBack ? <View style={{ paddingHorizontal: 16 }}><Button kind="quiet" title="‹ History" onPress={onBack} /></View> : null}
        {!book.length ? (
          <Card><Text style={T.h2} testID="records-empty">Nothing to record yet</Text>
            <Text style={[T.small, { marginTop: 8 }]}>Finish a session and every lift in it starts a page here. A record is kept for each rep range you train in. The first set in a range is your baseline, and beating it is what makes a record.</Text></Card>
        ) : (<>
          {reach.length ? (
            <Card>
              <Label>In reach next session</Label>
              {reach.map((x: Any, i: number) => (
                <View key={i} style={{ paddingVertical: 8 }} accessible
                  accessibilityLabel={`${x.r.name}, ${x.band.t} reps. ${x.gap} ${x.unit} short of your record of ${rbVal(x.r, x.best, unit)}. You did ${rbVal(x.r, x.last, unit)} on ${shortDate(x.last.date)}.`}>
                  <Text style={T.body}>{x.gap} {x.unit} · {x.r.name} · {x.band.t}</Text>
                  <Text style={T.small}>Record {rbVal(x.r, x.best, unit)} · you did {rbVal(x.r, x.last, unit)} on {shortDate(x.last.date)}</Text>
                </View>))}
            </Card>) : null}
          {book.length > 4 ? (
            <TextInput testID="records-search" value={q} onChangeText={setQ} placeholder="Find a movement" placeholderTextColor={C.faint}
              accessibilityLabel="Find a movement" autoCorrect={false}
              style={{ marginHorizontal: 16, marginBottom: 12, padding: 12, borderRadius: 12, backgroundColor: C.card2, color: C.text, fontSize: 16 }} />) : null}
          <View style={{ paddingHorizontal: 20 }}><Label>Your best on each lift</Label></View>
          <Card style={{ paddingVertical: 6 }}>
            {q.trim() && !shown.length ? <Text testID="records-no-match" style={[T.body, { paddingVertical: 14, paddingHorizontal: 4 }]}>No matching movements</Text> : null}
            {shown.map((r: Any) => {
              const b = r.bands[r.mainBand.k];
              const fresh = isFresh(r), val = rbVal(r, b.best, unit);
              return (
                <Pressable key={r.key} testID={`records-row-${r.key}`} onPress={() => setOpen(r.key)} accessibilityRole="button"
                  accessibilityLabel={`${r.name}, best ${val}${fresh ? ", beaten in the last month" : ""}. Opens the page for this lift.`}
                  style={{ flexDirection: "row", alignItems: "center", minHeight: 48, borderBottomWidth: 0.5, borderBottomColor: C.rule }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, marginRight: 12, backgroundColor: fresh ? C.ok : "transparent" }} />
                  <Text style={[T.body, { flex: 1 }]}>{r.name}</Text>
                  <Text style={[T.body, { color: C.dim }]}>{val}</Text>
                  <Text style={[T.body, { color: C.faint, marginLeft: 8 }]}>›</Text>
                </Pressable>);
            })}
          </Card>
          <Text style={[T.small, { marginHorizontal: 20 }]}>A dot means beaten in the last month. Tap a lift for the rest.</Text>
        </>)}
      </>)}
    </ScrollView>
  );
}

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
    <View style={{ paddingHorizontal: 20, marginBottom: 8 }}>
      <Text ref={head} style={T.h2} accessibilityRole="header" testID="lift-name">{r.name}</Text>
      <Text style={T.small}>{plural(r.records.length, "record")} · {plural(r.sessions, "session")}</Text>
    </View>
    <View style={{ paddingHorizontal: 16 }}><Button kind="quiet" title="‹ Record book" onPress={onBack} testID="lift-back" /></View>
    <Card>
      <Text style={[T.hero, { fontSize: 44, lineHeight: 46, letterSpacing: -2 }]} testID="lift-best"
        accessibilityLabel={`Your best, ${rbVal(r, best, unit)}`}>{rbVal(r, best, unit)}</Text>
      <Text style={T.label}>Your best · {r.bw ? "bodyweight" : `${main.t} reps`}</Text>
      <Text style={[T.small, { marginTop: 6 }]}>{isRec
        ? `${shortDate(best.date)}, beat ${rbVal(r, newest.beat, unit)}, which stood ${rbDays(newest.stood)}`
        : `Set ${shortDate(best.date)}, standing ${rbDays(rbSince(best.at))}`}</Text>
      <Text style={[T.small, { marginTop: 6, color: t.up ? C.ok : C.dim }]} testID="lift-trend">{t.text}</Text>
    </Card>
    {others.length ? <Card>{others.map((o: Any) => (
      <View key={o.band.k} style={{ flexDirection: large ? "column" : "row", paddingVertical: 6 }} accessible
        accessibilityLabel={`${o.band.t} reps, best ${rbVal(r, o.best, unit)}, ${shortDate(o.best.date)}`}>
        <Text style={[T.small, large ? { marginBottom: 2 } : { minWidth: 56, marginRight: 8 }]}>{o.band.t}</Text>
        <Text style={[T.body, large ? null : { flex: 1 }]}>{rbVal(r, o.best, unit)}</Text>
        <Text style={T.small}>{shortDate(o.best.date)}</Text>
      </View>))}</Card> : null}
    {best.add > 0 ? <Text style={[T.small, { marginHorizontal: 20, marginBottom: 8 }]}>Every figure here includes the {best.add} {unit} bar. A set on a different bar is kept apart, and never compared.</Text> : null}
    {rest.length ? (<>
      <View style={{ paddingHorizontal: 20 }}><Label>Earlier records · {rest.length}</Label></View>
      <Card>{rest.map((x: Any, i: number) => (
        <View key={i} style={{ paddingVertical: 8 }} accessible
          accessibilityLabel={`${rbVal(r, x, unit)}, ${shortDate(x.date)}. Beat ${rbVal(r, x.beat, unit)}, which stood ${rbDays(x.stood)}.`}>
          <Text style={T.body}>{rbVal(r, x, unit)} <Text style={T.small}>{shortDate(x.date)}</Text></Text>
          <Text style={T.small}>beat {rbVal(r, x.beat, unit)} · {x.band.t} reps · that one stood {rbDays(x.stood)}</Text>
        </View>))}</Card>
    </>) : null}
    <Text style={[T.small, { marginHorizontal: 20 }]} testID="lift-totals">{r.sets} sets · {Math.round(r.reps)} reps{r.vol > 0 ? ` · ${Math.round(r.vol).toLocaleString("en-US")} ${unit} moved` : ""}</Text>
  </>);
}
