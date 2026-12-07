/* HISTORY. Every session, newest first, with the web's own volume and set counts
   (core.sessVolume / sessSets, parity-tested). No art: History has no pre-rendered clip,
   and its live glass (the X-match look, D-020) is not ported yet. */
import { FlatList, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SP } from "../../ui/tokens";
const setsWord = (n: number) => n + (n === 1 ? " set" : " sets");
import { dayName, sessSets, sessVolume, type Session } from "@element26/core";
import { useApp } from "../../state/AppState";
import { unitsOf } from "../../lib/workout";
import { GlassHero } from "../../ui/glass/GlassHero";
import { Button, Card, Label } from "../../ui/kit";
import { C, T } from "../../ui/theme";
import { joinLabel } from "../../ui/a11y";
import { HistoryFilter, useHistoryFilter } from "../../ui/history/HistoryFilter";

export default function History() {
  const { state } = useApp();
  const insets = useSafeAreaInsets();
  const unit = unitsOf(state);
  /* newest first, narrowed by the search box / workout chips (L12, the web's viewHistoryBody) */
  const f = useHistoryFilter(state as any);
  const list = f.shown as Session[];
  const total = f.total;
  const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
  return (
    <FlatList<Session>
      style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: SP.huge }}
      data={list} keyExtractor={(s) => s.id}
      /* As the web: the count is the hero, the glass crossing only the corner of its last
         digit; the row above names the screen. With nothing logged, no hero. */
      ListHeaderComponent={<View style={{ paddingTop: insets.top }}>
        {total
          ? <GlassHero scene="history" text={String(total)} label={`${total} ${total === 1 ? "session" : "sessions"} logged`}
              top={{ title: "history", right: `${total} ${total === 1 ? "session" : "sessions"}` }} />
          : <Text style={[T.hero, { margin: SP.xl }]} accessibilityRole="header">history.</Text>}
        {/* the web's Sessions | Records switch: the Record Book is its own screen here */}
        <View style={{ paddingHorizontal: SP.lg, marginBottom: SP.xs }}>
          <Button testID="open-records" kind="quiet" title="Records" onPress={() => router.push("/records")} />
        </View>
        <HistoryFilter {...f.props} /></View>}
      ListEmptyComponent={total ? undefined : <Card><Text style={T.body}>Nothing logged yet.</Text></Card>}
      renderItem={({ item: s }) => (
        <Card>
          <Pressable testID={`history-row-${s.id}`} accessibilityRole="button" accessibilityHint="Opens the session"
            onPress={() => router.push({ pathname: "/session", params: { id: s.id } })} accessibilityLabel={joinLabel([s.date, s.workoutId ? dayName(state as any, s.workoutId as string) : "Workout",
            (s as any).quality?.grade && `graded ${(s as any).quality.grade}`, setsWord(sessSets(s)), `${fmt(sessVolume(s))} ${unit === "kg" ? "kilograms" : "pounds"} moved`])}>
          <Label header={false}>{s.date}{s.by === "native" ? "  ·  logged on this phone" : ""}</Label>
          <Text style={T.h2}>{s.workoutId ? dayName(state as any, s.workoutId as string) : "Workout"}</Text>
          {(s as any).quality?.grade ? <Text testID="history-grade" style={T.small}>Graded {(s as any).quality.grade}</Text> : null}
          <Text style={T.small} testID="history-figures">{setsWord(sessSets(s))} · {fmt(sessVolume(s))} {unit} moved</Text>
          </Pressable>
        </Card>
      )}
    />
  );
}
