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
      ListHeaderComponent={<View style={{ paddingTop: insets.top }}><GlassHero scene="history" word="history." height={220} />
        <Text style={[T.small, { marginHorizontal: 20, marginBottom: 12 }]}>{list.length} sessions</Text></View>}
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
