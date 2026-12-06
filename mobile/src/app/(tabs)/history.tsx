/* HISTORY. Every session, newest first, with the web's own volume and set counts
   (core.sessVolume / sessSets, parity-tested). No art: History has no pre-rendered clip,
   and its live glass (the X-match look, D-020) is not ported yet. */
import { FlatList, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { dayName, sessSets, sessVolume, type Session } from "@element26/core";
import { useApp } from "../../state/AppState";
import { unitsOf } from "../../lib/workout";
import { GlassHero } from "../../ui/glass/GlassHero";
import { Card, Label } from "../../ui/kit";
import { C, T } from "../../ui/theme";

export default function History() {
  const { state } = useApp();
  const insets = useSafeAreaInsets();
  const unit = unitsOf(state);
  const list = [...(state.sessions || [])].reverse();
  const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
  return (
    <FlatList<Session>
      style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 40 }}
      data={list} keyExtractor={(s) => s.id}
      /* As the web: the count is the hero, the glass crossing only the corner of its last
         digit; the row above names the screen. With nothing logged, no hero. */
      ListHeaderComponent={<View style={{ paddingTop: insets.top }}>
        {list.length
          ? <GlassHero scene="history" text={String(list.length)} label={`${list.length} ${list.length === 1 ? "session" : "sessions"} logged`}
              top={{ title: "history", right: `${list.length} ${list.length === 1 ? "session" : "sessions"}` }} />
          : <Text style={[T.hero, { margin: 20 }]} accessibilityRole="header">history.</Text>}</View>}
      ListEmptyComponent={<Card><Text style={T.body}>Nothing logged yet.</Text></Card>}
      renderItem={({ item: s }) => (
        <Card>
          <Label>{s.date}{s.by === "native" ? "  ·  logged on this phone" : ""}</Label>
          <Text style={T.h2}>{s.workoutId ? dayName(state as any, s.workoutId as string) : "Workout"}</Text>
          <Text style={T.small} testID="history-figures">{sessSets(s)} sets · {fmt(sessVolume(s))} {unit} moved</Text>
        </Card>
      )}
    />
  );
}
