/* HISTORY. Every session, newest first, with the web's own volume and set counts
   (core.sessVolume / sessSets, parity-tested). Redesign RB2: the big count is the moment (the live glass, unchanged),
   the screen's name row sits in the flow above it so nothing overlaps the figure, then the Sessions | Records switch,
   the newest record, the luminous heat grid, the filter, and the sessions as frosted rows grouped by week. */
import { memo, useMemo } from "react";
import { FlatList, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GAP, GUTTER, SP } from "../../ui/tokens";
import { useTabInset } from "../../ui/inset";
const setsWord = (n: number) => n + (n === 1 ? " set" : " sets");
import { dayName, sessSets, sessVolume, type Session } from "@element26/core";
import { useApp } from "../../state/AppState";
import { unitsOf } from "../../lib/workout";
import { GlassHero } from "../../ui/glass/GlassHero";
import { Empty, GlassCard, PressableScale, SectionLabel } from "../../ui/kit";
import { C, INK, TYPE, toneOf } from "../../ui/theme";
import { currentSplit, todayStr } from "@element26/core";
import { DAY_COLORS, Face, Seg } from "../../ui/look2/parts";
import { HeatGrid, RecordTeaser } from "../../ui/history/Heat";
import { FEEL_WORDS, fmtDate } from "../../ui/history/model";
import { joinLabel, useLargeText } from "../../ui/a11y";
import { HistoryFilter, useHistoryFilter } from "../../ui/history/HistoryFilter";
import { gradeTone } from "../../ui/scales";
import { Reveal, stagger } from "../../ui/reveal";

/* the Monday of a date's week, "YYYY-MM-DD" (the web's weekStartStr) */
function weekStart(d: string | undefined): string {
  const x = new Date(`${d}T12:00:00`); x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}
const weekWord = (wk: string) => wk === weekStart(todayStr()) ? "This week" : "Week of " + new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(`${wk}T12:00:00`));

/* One session row. Memoised and fed only primitives and the session object, so scrolling and typing in the filter re-render
   the rows that changed and none of the others (vercel-react-native: list item memo, stable callbacks). */
const HistoryRow = memo(function HistoryRow({ s, index, first, weekText, weekRight, unit, name, dot }:
  { s: Session; index: number; first: boolean; weekText: string; weekRight: string; unit: string; name: string; dot: string }) {
  const q = (s as any).quality, gt = q?.grade ? toneOf(gradeTone(q.pct)) : null;
  const feel = (s as any).feel as number | undefined;
  const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
  const row = (
          <GlassCard blur={false} pad={SP.lg} style={{ marginBottom: SP.sm }}>
            <PressableScale testID={`history-row-${s.id}`} accessibilityRole="button" accessibilityHint="Opens the session" scale={false}
              onPress={() => router.push({ pathname: "/session", params: { id: s.id } })} accessibilityLabel={joinLabel([s.date, name,
                q?.grade && `graded ${q.grade}`, setsWord(sessSets(s)), `${fmt(sessVolume(s))} ${unit === "kg" ? "kilograms" : "pounds"} moved`])}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: SP.sm }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: SP.md, flexShrink: 1 }}>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: dot, boxShadow: `0 0 10px ${dot}` }} />
                  <Text style={[TYPE.headline, { flexShrink: 1 }]} accessibilityRole="header">{name}</Text>
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: SP.sm }}>
                  {gt && q?.grade ? <View style={{ borderRadius: 999, paddingHorizontal: SP.sm + 1, paddingVertical: 2, backgroundColor: gt.fill, borderWidth: 1, borderColor: gt.line }}>
                    <Text testID="history-grade" accessibilityLabel={`Graded ${q.grade}`} style={[TYPE.caption, { color: gt.ink }]}>{q.grade} · {Math.round(q.pct * 100)}%</Text></View> : null}
                  <Text style={[TYPE.caption, { color: INK.two }]}>{fmtDate(s.date)}</Text>
                  <Text style={[TYPE.bodyStrong, { color: INK.three }]} importantForAccessibility="no">›</Text>
                </View>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: SP.xs, marginTop: SP.sm, flexWrap: "wrap" }}>
                <Text style={[TYPE.callout, { color: INK.two }]} testID="history-figures">{setsWord(sessSets(s))} · {fmt(sessVolume(s))} {unit} moved</Text>
                {feel && FEEL_WORDS[feel - 1] ? <><Text style={[TYPE.callout, { color: INK.two }]}>·</Text><Face n={feel} /><Text style={[TYPE.callout, { color: INK.two }]}>{FEEL_WORDS[feel - 1]}</Text></> : null}
              </View>
              {s.by === "native" ? <Text style={[TYPE.caption, { color: INK.three, marginTop: SP.xs }]}>logged on this phone</Text> : null}
              {(s as any).note ? <Text style={[TYPE.callout, { marginTop: SP.xs, fontStyle: "italic" }]}>“{(s as any).note}”</Text> : null}
            </PressableScale>
          </GlassCard>);
  return (<>
    {first ? <SectionLabel style={{ marginTop: GAP.group, marginBottom: SP.sm }} right={weekRight}>{weekText}</SectionLabel> : null}
    {index < 6 ? <Reveal delay={260 + stagger(index)}>{row}</Reveal> : row}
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
  /* each week's totals are over the whole filtered list, as the web's week headers are */
  const weeks = useMemo(() => {
    const w: Record<string, { n: number; vol: number }> = {};
    list.forEach((x) => { const k = weekStart(x.date); const t = w[k] || (w[k] = { n: 0, vol: 0 }); t.n++; t.vol += sessVolume(x); });
    return w;
  }, [list]);
  const days = currentSplit(state as any).days;
  const colorOf = (wid?: string) => { const i = days.findIndex((d) => d.id === wid); return i < 0 ? INK.two : DAY_COLORS[i % DAY_COLORS.length]; };
  const renderItem = ({ item: s, index }: { item: Session; index: number }) => {
    const wk = weekStart(s.date), first = index === 0 || weekStart(list[index - 1].date) !== wk, t = weeks[wk];
    return <HistoryRow s={s} index={index} first={first} weekText={weekWord(wk).toLowerCase()} weekRight={`${t.n} session${t.n === 1 ? "" : "s"} · ${fmt(t.vol)} ${unit} moved`}
      unit={unit} name={s.workoutId ? dayName(state as any, s.workoutId as string) : "Workout"} dot={colorOf(s.workoutId as string)} />;
  };
  const noun = `${total} ${total === 1 ? "session" : "sessions"}`;
  return (
    <FlatList<Session>
      style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: tabInset }}
      data={list} keyExtractor={(s) => s.id}
      /* The count is the hero, the glass crossing only the corner of its last digit. The screen's name row is real text
         in the flow above it (it used to sit over the figure). With nothing logged, no hero. */
      ListHeaderComponent={<View style={{ paddingTop: insets.top }}>
        {total ? <>
          <View style={{ paddingHorizontal: GUTTER + SP.xs, paddingTop: SP.md, flexDirection: large ? "column" : "row", justifyContent: "space-between", alignItems: large ? "flex-start" : "baseline" }}>
            <Text accessibilityRole="header" style={TYPE.headline}>history</Text>
            <Text testID="hero-top-right" style={[TYPE.callout, { color: C.dim }]}>{noun}</Text>
          </View>
          <GlassHero scene="history" text={String(total)} label={`${noun} logged`} />
        </>
          : <Text style={[TYPE.display, { margin: GUTTER, marginTop: GUTTER + SP.md }]} accessibilityRole="header">history.</Text>}
        {/* the web's Sessions | Records switch: the Record Book is its own screen here */}
        <View style={{ marginTop: SP.sm }}>
          <Seg value="sessions" items={[{ id: "sessions", label: "Sessions", onPress: () => {} },
            { id: "records", label: "Records", testID: "open-records", onPress: () => router.push("/records") }]} />
        </View>
        {total ? <><RecordTeaser state={state} unit={unit as "lb" | "kg"} onOpen={() => router.push("/records")} /><HeatGrid state={state} /></> : null}
        <HistoryFilter {...f.props} /></View>}
      ListEmptyComponent={total ? undefined
        : <Empty testID="history-empty" title="Nothing logged yet." body="Finish a workout and it lands here, with its volume, its grade and how it felt." />}
      renderItem={renderItem}
      /* a window of rows, not the whole log: 74 sessions or 740 cost the same on screen */
      initialNumToRender={8} maxToRenderPerBatch={8} windowSize={7} removeClippedSubviews
    />
  );
}
