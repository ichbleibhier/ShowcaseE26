/* PLAN. The split's days and their exercises, under the original pre-rendered glass (D-020). */
import { useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { currentSplit, todaysWorkoutId } from "@element26/core";
import { useApp } from "../../state/AppState";
import { planFor, unitsOf } from "../../lib/workout";
import { Hero } from "../../ui/Hero";
import { Row } from "../../ui/kit";
import { C, FONT, T } from "../../ui/theme";
import { CardLabel as Label, PillButton, WebCard as Card, W } from "../../ui/look2/parts";
import { engineFor } from "../../ui/history/model";
import { DayEditor } from "../../ui/plan/DayEditor";
import { SplitEditor } from "../../ui/plan/SplitEditor";
import { PlanHistory } from "../../ui/plan/PlanHistory";
import { joinLabel, repsSpoken } from "../../ui/a11y";

import { SP } from "../../ui/tokens";
import { useTabInset } from "../../ui/inset";
export default function Plan() {
  const tabInset = useTabInset();
  const { state } = useApp();
  const insets = useSafeAreaInsets();
  const unit = unitsOf(state);
  const sp = currentSplit(state as any);
  const today = state.program ? todaysWorkoutId(state as any) : undefined;
  /* plan editing lives inside this tab: no extra routes (lane C) */
  const [view, setView] = useState<{ k: "main" } | { k: "day"; wid: string; name: string } | { k: "split" } | { k: "history" }>({ k: "main" });
  const home = () => setView({ k: "main" });
  /* the web's top row over the hero: "plan" and "6 days · week 18" */
  const wk = useMemo(() => { try { return (engineFor(state as any) as any).planWeekNow() as { week?: number }; } catch { return null; } }, [state]);
  if (view.k === "day") return <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top }}><DayEditor wid={view.wid} dayName={view.name} onBack={home} /></View>;
  if (view.k === "split") return <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top }}><SplitEditor onBack={home} /></View>;
  if (view.k === "history") return <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top }}><PlanHistory onBack={home} /></View>;
  const finisher = state.program && Array.isArray((state.program as any).finisher) && (state.program as any).finisher.length;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: tabInset }}>
      <View style={{ paddingTop: insets.top }}>
        <Hero art="program" word="plan." height={440} />
        <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: insets.top + 12, paddingHorizontal: 20, flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
          <Text style={{ fontFamily: FONT, fontSize: 17, fontWeight: "600", color: C.text }}>plan</Text>
          <Text style={{ fontFamily: FONT, fontSize: 14, color: C.dim }}>{sp.days.length} days{wk && wk.week ? ` · week ${wk.week}` : ""}</Text>
        </View>
      </View>
      <Card><Label>Your split</Label><Text style={T.h2}>{sp.name || "Custom"}</Text>
        {sp.tag ? <Text style={T.small}>{sp.tag}</Text> : null}
        <View style={{ gap: 8, marginTop: 8 }}>
        <PillButton title="Change your schedule" testID="plan-split" onPress={() => setView({ k: "split" })} />
        <PillButton title="What changed your plan" testID="plan-history" onPress={() => setView({ k: "history" })} /></View></Card>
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
          <PillButton title={`Edit ${d.name}`} testID={`plan-edit-${d.id}`} onPress={() => setView({ k: "day", wid: d.id, name: d.name })} style={{ marginTop: 12 }} />
        </Card>
      ))}
      {finisher ? <Card><Label>Finisher</Label>
        <PillButton title="Edit the finisher" testID="plan-edit-finisher" onPress={() => setView({ k: "day", wid: "finisher", name: "Finisher" })} /></Card> : null}
    </ScrollView>
  );
}
