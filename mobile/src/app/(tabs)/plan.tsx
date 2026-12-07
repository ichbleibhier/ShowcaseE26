/* PLAN. The split's days and their exercises, under the original pre-rendered glass (D-020).
   Redesign RB2: one primary action (change the schedule) with the history a quiet second, the days as frosted
   panels (today's lit in the accent), each day's one edit action quiet. */
import { useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { currentSplit, todaysWorkoutId } from "@element26/core";
import { useApp } from "../../state/AppState";
import { planFor, unitsOf } from "../../lib/workout";
import { Hero } from "../../ui/Hero";
import { Button, Chip, GlassCard, Row } from "../../ui/kit";
import { C, INK, TYPE } from "../../ui/theme";
import { DAY_COLORS } from "../../ui/look2/parts";
import { Reveal, stagger } from "../../ui/reveal";
import { engineFor } from "../../ui/history/model";
import { DayEditor } from "../../ui/plan/DayEditor";
import { SplitEditor } from "../../ui/plan/SplitEditor";
import { PlanHistory } from "../../ui/plan/PlanHistory";
import { joinLabel, repsSpoken } from "../../ui/a11y";

import { GUTTER, SP } from "../../ui/tokens";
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
        <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: insets.top + 12, paddingHorizontal: GUTTER + SP.xs, flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
          <Text style={TYPE.headline}>plan</Text>
          <Text style={[TYPE.callout, { color: C.dim }]}>{sp.days.length} days{wk && wk.week ? ` · week ${wk.week}` : ""}</Text>
        </View>
      </View>
      <Reveal delay={60}>
        <GlassCard pad={SP.xl}>
          <Text style={TYPE.caption} accessibilityRole="header">Your split</Text>
          <Text style={[TYPE.title, { marginTop: SP.xs }]}>{sp.name || "Custom"}</Text>
          {sp.tag ? <Text style={[TYPE.callout, { marginTop: SP.xs }]}>{sp.tag}</Text> : null}
          <View style={{ marginTop: SP.md }}>
            <Button title="Change your schedule" testID="plan-split" onPress={() => setView({ k: "split" })} />
            <Button title="What changed your plan" kind="quiet" testID="plan-history" onPress={() => setView({ k: "history" })} />
          </View>
        </GlassCard>
      </Reveal>
      {sp.days.length === 0 ? <GlassCard blur={false}><Text style={TYPE.callout}>No training days in this schedule yet. Change your schedule to add some.</Text></GlassCard> : null}
      {sp.days.map((d, di) => {
        const isToday = d.id === today, list = planFor(state, d.id);
        const dot = DAY_COLORS[di % DAY_COLORS.length];
        const card = (
          <GlassCard blur={false} tone={isToday ? "accent" : "neutral"} pad={SP.lg}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: SP.sm, marginBottom: SP.sm }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot, boxShadow: `0 0 8px ${dot}` }} importantForAccessibility="no" />
              <Chip tone={isToday ? "accent" : "neutral"}>{isToday ? "Today" : d.short}</Chip>
            </View>
            {/* the day's name is the heading, and says "today" when it is */}
            <Text style={TYPE.title} accessibilityRole="header" accessibilityLabel={isToday ? `${d.name}, today` : d.name}>{d.name}</Text>
            {list.length === 0 ? <Text style={[TYPE.callout, { marginTop: SP.sm }]}>Nothing on this day yet.</Text> : null}
            {list.map((e, i) => (
              <Row key={i} left={e.name} sub={e.note} last={i === list.length - 1}
                label={joinLabel([e.name, e.sets && (repsSpoken(e.reps) ? `${e.sets} sets of ${repsSpoken(e.reps)}` : `${e.sets} sets`),
                  e.weight != null && e.weight !== "" ? (/^[\d.]+$/.test(String(e.weight)) ? `${e.weight} ${unit === "kg" ? "kilograms" : "pounds"}` : String(e.weight)) : "", e.note], ". ")}
                right={[e.sets && e.sets + "×" + (e.reps || ""), e.weight != null && e.weight !== "" ? String(e.weight) : ""].filter(Boolean).join("  ")} />
            ))}
            <Button title={`Edit ${d.name}`} kind="quiet" testID={`plan-edit-${d.id}`} onPress={() => setView({ k: "day", wid: d.id, name: d.name })} />
          </GlassCard>);
        return di < 5 ? <Reveal key={d.id} delay={120 + stagger(di)}>{card}</Reveal> : <View key={d.id}>{card}</View>;
      })}
      {finisher ? <GlassCard blur={false} pad={SP.lg}><Text style={TYPE.caption} accessibilityRole="header">Finisher</Text>
        <Button title="Edit the finisher" kind="quiet" testID="plan-edit-finisher" onPress={() => setView({ k: "day", wid: "finisher", name: "Finisher" })} /></GlassCard> : null}
    </ScrollView>
  );
}
