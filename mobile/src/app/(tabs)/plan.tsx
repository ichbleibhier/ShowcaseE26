/* PLAN. The split's days and their exercises, under the original pre-rendered glass (D-020). */
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { currentSplit, todaysWorkoutId } from "@element26/core";
import { useApp } from "../../state/AppState";
import { planFor, unitsOf } from "../../lib/workout";
import { Hero } from "../../ui/Hero";
import { Card, Label, Row } from "../../ui/kit";
import { C, T } from "../../ui/theme";
import { Button } from "../../ui/kit";
import { DayEditor } from "../../ui/plan/DayEditor";
import { SplitEditor } from "../../ui/plan/SplitEditor";
import { PlanHistory } from "../../ui/plan/PlanHistory";
import { joinLabel, repsSpoken } from "../../ui/a11y";

import { SP } from "../../ui/tokens";
export default function Plan() {
  const { state } = useApp();
  const insets = useSafeAreaInsets();
  const unit = unitsOf(state);
  const sp = currentSplit(state as any);
  const today = state.program ? todaysWorkoutId(state as any) : undefined;
  /* plan editing lives inside this tab: no extra routes (lane C) */
  const [view, setView] = useState<{ k: "main" } | { k: "day"; wid: string; name: string } | { k: "split" } | { k: "history" }>({ k: "main" });
  const home = () => setView({ k: "main" });
  if (view.k === "day") return <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top }}><DayEditor wid={view.wid} dayName={view.name} onBack={home} /></View>;
  if (view.k === "split") return <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top }}><SplitEditor onBack={home} /></View>;
  if (view.k === "history") return <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top }}><PlanHistory onBack={home} /></View>;
  const finisher = state.program && Array.isArray((state.program as any).finisher) && (state.program as any).finisher.length;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: SP.huge }}>
      <View style={{ paddingTop: insets.top }}><Hero art="program" word="plan." height={440} /></View>
      <Card><Label>Your split</Label><Text style={T.h2}>{sp.name || "Custom"}</Text>
        {sp.tag ? <Text style={T.small}>{sp.tag}</Text> : null}
        <Button title="Change your schedule" kind="quiet" testID="plan-split" onPress={() => setView({ k: "split" })} />
        <Button title="What changed your plan" kind="quiet" testID="plan-history" onPress={() => setView({ k: "history" })} /></Card>
      {sp.days.map((d) => (
        <Card key={d.id}>
          <Label header={false}>{d.id === today ? "Today" : d.short}</Label>
          {/* the day's name is the heading, and says "today" when it is */}
          <Text style={T.h2} accessibilityRole="header" accessibilityLabel={d.id === today ? `${d.name}, today` : d.name}>{d.name}</Text>
          {planFor(state, d.id).map((e, i) => (
            <Row key={i} left={e.name} sub={e.note}
              label={joinLabel([e.name, e.sets && (repsSpoken(e.reps) ? `${e.sets} sets of ${repsSpoken(e.reps)}` : `${e.sets} sets`),
                e.weight != null && e.weight !== "" ? (/^[\d.]+$/.test(String(e.weight)) ? `${e.weight} ${unit === "kg" ? "kilograms" : "pounds"}` : String(e.weight)) : "", e.note], ". ")}
              right={[e.sets && e.sets + "×" + (e.reps || ""), e.weight != null && e.weight !== "" ? String(e.weight) : ""].filter(Boolean).join("  ")} />
          ))}
          <Button title={`Edit ${d.name}`} kind="quiet" testID={`plan-edit-${d.id}`} onPress={() => setView({ k: "day", wid: d.id, name: d.name })} />
        </Card>
      ))}
      {finisher ? <Card><Label>Finisher</Label>
        <Button title="Edit the finisher" kind="quiet" testID="plan-edit-finisher" onPress={() => setView({ k: "day", wid: "finisher", name: "Finisher" })} /></Card> : null}
    </ScrollView>
  );
}
