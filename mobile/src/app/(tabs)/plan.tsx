/* PLAN. The split's days and their exercises, under the original pre-rendered glass (D-020). */
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { currentSplit, todaysWorkoutId } from "@element26/core";
import { useApp } from "../../state/AppState";
import { planFor } from "../../lib/workout";
import { Hero } from "../../ui/Hero";
import { Card, Label, Row } from "../../ui/kit";
import { C, T } from "../../ui/theme";

export default function Plan() {
  const { state } = useApp();
  const insets = useSafeAreaInsets();
  const sp = currentSplit(state as any);
  const today = state.program ? todaysWorkoutId(state as any) : undefined;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={{ paddingTop: insets.top }}><Hero art="program" word="plan." height={440} /></View>
      <Card><Label>Your split</Label><Text style={T.h2}>{sp.name || "Custom"}</Text>
        {sp.tag ? <Text style={T.small}>{sp.tag}</Text> : null}</Card>
      {sp.days.map((d) => (
        <Card key={d.id}>
          <Label>{d.id === today ? "Today" : d.short}</Label>
          <Text style={T.h2}>{d.name}</Text>
          {planFor(state, d.id).map((e, i) => (
            <Row key={i} left={e.name} sub={e.note} right={[e.sets && e.sets + "×" + (e.reps || ""), e.weight != null && e.weight !== "" ? String(e.weight) : ""].filter(Boolean).join("  ")} />
          ))}
        </Card>
      ))}
    </ScrollView>
  );
}
