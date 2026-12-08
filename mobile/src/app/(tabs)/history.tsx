/* HISTORY, Editorial + liquid shapes (lane RP2). A top line (history / 74 sessions), the session count as the big number with
   a slot for the glass shape, three big stats, this week's line, then the sessions as hairline rows: name, date · minutes · note,
   the grade big on the right. No card per item, no glow, green only for a good grade. */
import { memo, useMemo } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ED, SP } from "../../ui/tokens";
import { useTabInset } from "../../ui/inset";
import { dayName, sessSets, sessVolume, todayStr, type Session } from "@element26/core";
import { useApp } from "../../state/AppState";
import { unitsOf } from "../../lib/workout";
import { Empty, PressableScale, Rise, Segmented } from "../../ui/kit";
import { E, ETYPE } from "../../ui/theme";
import { ScreenHead, StatTriplet } from "../../ui/editorial";
import { GlassHead } from "../../ui/editorial/GlassHead";
import { eDelay } from "../../ui/anim";
import { HeatGrid, RecordTeaser } from "../../ui/history/Heat";
import { FEEL_WORDS, fmtDate } from "../../ui/history/model";
import { loadBook } from "../../ui/records/model";
import { joinLabel, useLargeText } from "../../ui/a11y";
import { HistoryFilter, useHistoryFilter } from "../../ui/history/HistoryFilter";
import { gradeTone } from "../../ui/scales";

const setsWord = (n: number) => n + (n === 1 ? " set" : " sets");

/* the Monday of a date's week, "YYYY-MM-DD" (the web's weekStartStr) */
function weekStart(d: string | undefined): string {
  const x = new Date(`${d}T12:00:00`); x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}
const weekWord = (wk: string, thisWk: string) => wk === thisWk ? "This week" : "Week of " + new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(`${wk}T12:00:00`));
const mins = (s: Session) => { const a = s as any; return a.startedAt && a.finishedAt ? Math.round((a.finishedAt - a.startedAt) / 60000) : 0; };
const hm = (m: number) => m >= 60 ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m` : `${m}m`;

/* One session row: hairline underneath, the grade big on the right. Memoised and fed only primitives and the session. */
const HistoryRow = memo(function HistoryRow({ s, index, first, weekText, weekRight, unit, name }:
  { s: Session; index: number; first: boolean; weekText: string; weekRight: string; unit: string; name: string }) {
  const q = (s as any).quality;
  const feel = (s as any).feel as number | undefined;
  const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
  const m = mins(s);
  const good = q?.grade && gradeTone(q.pct) === "good";
  const meta = [fmtDate(s.date), m ? `${m} min` : "", s.by === "native" ? "logged on this phone" : "", feel && FEEL_WORDS[feel - 1] ? FEEL_WORDS[feel - 1].toLowerCase() : ""].filter(Boolean).join(" · ");
  const row = (
    <PressableScale testID={`history-row-${s.id}`} accessibilityRole="button" accessibilityHint="Opens the session" scale={false}
      onPress={() => router.push({ pathname: "/session", params: { id: s.id } })} accessibilityLabel={joinLabel([s.date, name,
        q?.grade && `graded ${q.grade}`, setsWord(sessSets(s)), `${fmt(sessVolume(s))} ${unit === "kg" ? "kilograms" : "pounds"} moved`])}>
      <View style={st.row}>
        <View style={{ flex: 1 }}>
          <Text style={ETYPE.bodyStrong} accessibilityRole="header" numberOfLines={1}>{name}</Text>
          <Text style={[ETYPE.label, { marginTop: 2 }]}>{meta}</Text>
          <Text style={[ETYPE.label, { color: E.ink2 }]} testID="history-figures">{setsWord(sessSets(s))} · {fmt(sessVolume(s))} {unit} moved</Text>
          {(s as any).note ? <Text style={[ETYPE.callout, { marginTop: SP.xs, fontStyle: "italic" }]} numberOfLines={2}>“{(s as any).note}”</Text> : null}
        </View>
        {q?.grade ? <Text testID="history-grade" accessibilityLabel={`Graded ${q.grade}`} maxFontSizeMultiplier={1.2}
          style={[ETYPE.numS, { marginLeft: SP.lg }, good && { color: E.green }]}>{q.grade}</Text> : null}
      </View>
    </PressableScale>);
  return (<>
    {first ? <View style={st.week}><Text accessibilityRole="header" style={[ETYPE.bodyStrong]}>{weekText}</Text><Text style={ETYPE.meta}>{weekRight}</Text></View> : null}
    {index < 6 ? <Rise delay={eDelay(index + 4)}>{row}</Rise> : row}
  </>);
});

export default function History() {
  const tabInset = useTabInset();
  const { state } = useApp();
  const insets = useSafeAreaInsets();
  const large = useLargeText();
  const unit = unitsOf(state);
  /* newest first, narrowed by the search box / workout chips (L12, the web's viewHistoryBody) */
  const f = useHistoryFilter(state as any);
  const list = f.shown as Session[];
  const total = f.total;
  const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
  const thisWk = weekStart(todayStr());
  /* each week's totals are over the whole filtered list, as the web's week headers are */
  const weeks = useMemo(() => {
    const w: Record<string, { n: number; vol: number; m: number }> = {};
    list.forEach((x) => { const k = weekStart(x.date); const t = w[k] || (w[k] = { n: 0, vol: 0, m: 0 }); t.n++; t.vol += sessVolume(x); t.m += mins(x); });
    return w;
  }, [list]);
  /* the three big stats: time trained, sessions a week, records set */
  const stats = useMemo(() => {
    const all = (state.sessions || []) as Session[];
    const totalMin = all.reduce((a, x) => a + mins(x), 0);
    const dates = all.map((x) => x.date).filter(Boolean).sort();
    const span = dates.length ? Math.max(1, (new Date(dates[dates.length - 1] + "T12:00:00").getTime() - new Date(dates[0] + "T12:00:00").getTime()) / 6048e5) : 1;
    let recs = 0; try { recs = loadBook(state as any).book.reduce((a: number, r: any) => a + r.records.length, 0); } catch { recs = 0; }
    return { hours: Math.round(totalMin / 6) / 10, perWeek: Math.round((all.length / Math.max(1, span)) * 10) / 10, recs };
  }, [state]);
  const thisWeekLine = weeks[thisWk] ? `${weeks[thisWk].n} session${weeks[thisWk].n === 1 ? "" : "s"}${weeks[thisWk].m ? ` · ${hm(weeks[thisWk].m)}` : ""}` : "";
  const renderItem = ({ item: s, index }: { item: Session; index: number }) => {
    const wk = weekStart(s.date), first = index === 0 || weekStart(list[index - 1].date) !== wk, t = weeks[wk];
    return <HistoryRow s={s} index={index} first={first} weekText={weekWord(wk, thisWk)}
      weekRight={`${t.n} session${t.n === 1 ? "" : "s"}${t.m ? ` · ${hm(t.m)}` : ""} · ${fmt(t.vol)} ${unit}`}
      unit={unit} name={s.workoutId ? dayName(state as any, s.workoutId as string) : "Workout"} />;
  };
  const noun = `${total} ${total === 1 ? "session" : "sessions"}`;
  return (
    <FlatList<Session>
      style={{ flex: 1, backgroundColor: E.bg }} contentContainerStyle={{ paddingBottom: tabInset }}
      data={list} keyExtractor={(s) => s.id}
      ListHeaderComponent={<View style={{ paddingTop: insets.top }}>
        {total ? <>
          <View style={[st.top, large && { flexDirection: "column", alignItems: "flex-start" }]}>
            <Text accessibilityRole="header" style={ETYPE.title}>history</Text>
            <Text testID="hero-top-right" style={ETYPE.meta}>{noun}</Text>
          </View>
          {/* GLASS SLOT: the shapes lane's render for History goes in `glass`; nothing until the lead sends the file */}
          <ScreenHead number={total} size="xl" height={210} />
          <StatTriplet testID="history-stats" items={[
            { value: stats.hours, unit: "h", caption: "trained" },
            { value: stats.perWeek, caption: "a week" },
            { value: stats.recs, caption: "records" }]} />
          {thisWeekLine ? <Text testID="history-thisweek" style={[ETYPE.meta, { marginHorizontal: ED.gutter, marginTop: SP.lg }]}>This week · {thisWeekLine}</Text> : null}
        </>
          /* empty state: the jack head, "day / one." baked in (History itself keeps the shipped capsule) */
          : <GlassHead head="historyEmpty" label="History, day one" testID="history-empty-head" style={{ marginTop: SP.md }} />}
        {/* the web's Sessions | Records switch: the Record Book is its own screen here */}
        <View style={{ marginTop: SP.xl, marginHorizontal: ED.gutter }}>
          <Segmented value="sessions" items={[{ id: "sessions", label: "Sessions", onPress: () => {} },
            { id: "records", label: "Records", testID: "open-records", onPress: () => router.push("/records") }]} />
        </View>
        {total ? <><RecordTeaser state={state} unit={unit as "lb" | "kg"} onOpen={() => router.push("/records")} /><HeatGrid state={state} /></> : null}
        <HistoryFilter {...f.props} /></View>}
      ListEmptyComponent={total ? undefined
        : <View style={{ marginHorizontal: ED.gutter }}><Empty testID="history-empty" title="Nothing logged yet." body="Finish a workout and it lands here, with its volume, its grade and how it felt." /></View>}
      renderItem={renderItem}
      /* a window of rows, not the whole log: 74 sessions or 740 cost the same on screen */
      initialNumToRender={8} maxToRenderPerBatch={8} windowSize={7} removeClippedSubviews
    />
  );
}

const st = StyleSheet.create({
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", paddingHorizontal: ED.gutter, paddingTop: SP.md, minHeight: 44 },
  week: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginHorizontal: ED.gutter, marginTop: SP.xl, paddingBottom: SP.sm, borderBottomWidth: ED.hair, borderBottomColor: E.hair },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: ED.rowPad, marginHorizontal: ED.gutter, borderBottomWidth: ED.hair, borderBottomColor: E.hair },
});
