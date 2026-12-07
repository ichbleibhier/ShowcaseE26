/* HISTORY. Every session, newest first, with the web's own volume and set counts
   (core.sessVolume / sessSets, parity-tested). No art: History has no pre-rendered clip,
   and its live glass (the X-match look, D-020) is not ported yet. */
import { FlatList, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SP } from "../../ui/tokens";
import { useTabInset } from "../../ui/inset";
const setsWord = (n: number) => n + (n === 1 ? " set" : " sets");
import { dayName, sessSets, sessVolume, type Session } from "@element26/core";
import { useApp } from "../../state/AppState";
import { unitsOf } from "../../lib/workout";
import { GlassHero } from "../../ui/glass/GlassHero";
import { Card } from "../../ui/kit";
import { C, FONT, T } from "../../ui/theme";
import { currentSplit, todayStr } from "@element26/core";
import { DAY_COLORS, Face, PageLabel, Seg, WebCard, W, gradeInk } from "../../ui/look2/parts";
import { HeatGrid, RecordTeaser } from "../../ui/history/Heat";
import { FEEL_WORDS, fmtDate } from "../../ui/history/model";
import { joinLabel } from "../../ui/a11y";
import { HistoryFilter, useHistoryFilter } from "../../ui/history/HistoryFilter";

/* the Monday of a date's week, "YYYY-MM-DD" (the web's weekStartStr) */
function weekStart(d: string | undefined): string {
  const x = new Date(`${d}T12:00:00`); x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}
const weekWord = (wk: string) => wk === weekStart(todayStr()) ? "This week" : "Week of " + new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(`${wk}T12:00:00`));

export default function History() {
  const tabInset = useTabInset();
  const { state } = useApp();
  const insets = useSafeAreaInsets();
  const unit = unitsOf(state);
  /* newest first, narrowed by the search box / workout chips (L12, the web's viewHistoryBody) */
  const f = useHistoryFilter(state as any);
  const list = f.shown as Session[];
  const total = f.total;
  const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
  /* each week's totals are over the whole filtered list, as the web's week headers are */
  const weeks: Record<string, { n: number; vol: number }> = {};
  list.forEach((x) => { const k = weekStart(x.date); const t = weeks[k] || (weeks[k] = { n: 0, vol: 0 }); t.n++; t.vol += sessVolume(x); });
  const days = currentSplit(state as any).days;
  const colorOf = (wid?: string) => { const i = days.findIndex((d) => d.id === wid); return i < 0 ? C.dim : DAY_COLORS[i % DAY_COLORS.length]; };
  return (
    <FlatList<Session>
      style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: tabInset }}
      data={list} keyExtractor={(s) => s.id}
      /* As the web: the count is the hero, the glass crossing only the corner of its last
         digit; the row above names the screen. With nothing logged, no hero. */
      ListHeaderComponent={<View style={{ paddingTop: insets.top }}>
        {total
          ? <GlassHero scene="history" text={String(total)} label={`${total} ${total === 1 ? "session" : "sessions"} logged`}
              top={{ title: "history", right: `${total} ${total === 1 ? "session" : "sessions"}` }} />
          : <Text style={[T.hero, { margin: SP.xl }]} accessibilityRole="header">history.</Text>}
        {/* the web's Sessions | Records switch: the Record Book is its own screen here */}
        <View style={{ marginTop: SP.sm }}>
          <Seg value="sessions" items={[{ id: "sessions", label: "Sessions", onPress: () => {} },
            { id: "records", label: "Records", testID: "open-records", onPress: () => router.push("/records") }]} />
        </View>
        {total ? <><RecordTeaser state={state} unit={unit as "lb" | "kg"} onOpen={() => router.push("/records")} /><HeatGrid state={state} /></> : null}
        <HistoryFilter {...f.props} /></View>}
      ListEmptyComponent={total ? undefined : <Card><Text style={T.body}>Nothing logged yet.</Text></Card>}
      renderItem={({ item: s, index }) => {
        const wk = weekStart(s.date), first = index === 0 || weekStart(list[index - 1].date) !== wk;
        const q = (s as any).quality, ink = q?.grade ? gradeInk(q.pct) : C.dim, t = weeks[wk];
        const name = s.workoutId ? dayName(state as any, s.workoutId as string) : "Workout";
        const feel = (s as any).feel as number | undefined;
        return (<>
          {first ? <PageLabel style={{ marginTop: 16, marginBottom: 8 }} right={`${t.n} session${t.n === 1 ? "" : "s"} · ${fmt(t.vol)} ${unit} moved`}>{weekWord(wk).toLowerCase()}</PageLabel> : null}
          <WebCard style={{ paddingTop: 16, paddingBottom: 15, paddingHorizontal: 16 }}>
          <Pressable testID={`history-row-${s.id}`} accessibilityRole="button" accessibilityHint="Opens the session"
            onPress={() => router.push({ pathname: "/session", params: { id: s.id } })} accessibilityLabel={joinLabel([s.date, name,
            q?.grade && `graded ${q.grade}`, setsWord(sessSets(s)), `${fmt(sessVolume(s))} ${unit === "kg" ? "kilograms" : "pounds"} moved`])}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 9, flexShrink: 1 }}>
              <View style={{ width: 15, height: 15, borderRadius: 8, backgroundColor: colorOf(s.workoutId as string), borderWidth: 3, borderColor: "rgba(0,0,0,.3)" }} />
              <Text style={[T.body, { fontSize: 19, fontWeight: "700", flexShrink: 1 }]} accessibilityRole="header">{name}</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              {q?.grade ? <View style={{ borderRadius: 28, paddingHorizontal: 9, paddingVertical: 3, backgroundColor: ink + "22" }}>
                <Text testID="history-grade" accessibilityLabel={`Graded ${q.grade}`} style={{ fontFamily: FONT, fontSize: 12, color: ink, fontVariant: ["tabular-nums"] }}>{q.grade} · {Math.round(q.pct * 100)}%</Text></View> : null}
              <Text style={[T.small, { color: W.ink2 }]}>{fmtDate(s.date)}</Text>
              <Text style={{ color: W.ink3, fontSize: 18 }} importantForAccessibility="no">›</Text>
            </View>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 8, flexWrap: "wrap" }}>
            <Text style={[T.small, { fontSize: 15, color: W.ink2 }]} testID="history-figures">{setsWord(sessSets(s))} · {fmt(sessVolume(s))} {unit} moved</Text>
            {feel && FEEL_WORDS[feel - 1] ? <><Text style={[T.small, { color: W.ink2 }]}>·</Text><Face n={feel} /><Text style={[T.small, { color: W.ink2 }]}>{FEEL_WORDS[feel - 1]}</Text></> : null}
          </View>
          {s.by === "native" ? <Text style={[T.small, { color: W.ink3, marginTop: 3 }]}>logged on this phone</Text> : null}
          {(s as any).note ? <Text style={[T.small, { marginTop: 4, fontStyle: "italic", color: W.ink2 }]}>“{(s as any).note}”</Text> : null}
          </Pressable>
        </WebCard></>);
      }}
    />
  );
}
