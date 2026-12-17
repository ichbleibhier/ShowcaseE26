/* PLAN, Editorial + liquid shapes (lane RP2). A top line (plan / week 3 of 6), the split's name as the big lowercase word with a slot
   for the glass shape, today's workout as a display line with a one-line summary and the ONE cream Start workout, then the week as
   hairline rows (day, name, lifts · sets). The split and its history are quiet text buttons. No card per day, no glow.
   The day, split and history editors live inside this tab (lane C): no extra routes. */
import { useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { currentSplit, todaysWorkoutId } from "@element26/core";
import { useApp } from "../../state/AppState";
import { planFor, unitsOf } from "../../lib/workout";
import { Button, Rise } from "../../ui/kit";
import { E, ETYPE } from "../../ui/theme";
import { DisplayWord, HairlineRow, PrimaryButton, ScreenHead, SectionLabel } from "../../ui/editorial";
import { eDelay } from "../../ui/anim";
import { engineFor } from "../../ui/history/model";
import { DayEditor } from "../../ui/plan/DayEditor";
import { SplitEditor } from "../../ui/plan/SplitEditor";
import { PlanHistory } from "../../ui/plan/PlanHistory";
import { BuildPlanSheet } from "../../ui/plan/build";
import { QualityCard } from "../../ui/plan/Quality";
import { TestWeeksCard } from "../../ui/plan/TestWeeks";
import { SpecFlow } from "../../ui/spec/SpecFlow";
import { running as specRunning } from "../../ui/spec/model";
import { ImportPlanSheet } from "../../ui/plan/import";
import { planDocFile } from "../../ui/plan/planDoc";
import { shareFile } from "../../ui/data/files";
import { announce, joinLabel, repsSpoken, useLargeText } from "../../ui/a11y";
import { ED, SP } from "../../ui/tokens";
import { useTabInset } from "../../ui/inset";

/* the big word: a short split name as it is, a long one as its initials ("Push / Pull / Legs" -> "ppl") */
const splitWord = (name?: string) => { const n = (name || "").trim(); if (!n) return "custom"; if (n.length <= 8) return n;
  const w = n.split(/[\s/&+-]+/).filter((x) => x.length > 1); return w.length > 1 ? w.map((x) => x[0]).join("") : n.slice(0, 8); };
const lifts = (n: number) => `${n} ${n === 1 ? "lift" : "lifts"}`;
export default function Plan() {
  const tabInset = useTabInset();
  const { state, active, begin, meta: who } = useApp();
  const [doc, setDoc] = useState("");
  const insets = useSafeAreaInsets();
  const large = useLargeText();
  const unit = unitsOf(state);
  const sp = currentSplit(state as any);
  const today = state.program ? todaysWorkoutId(state as any) : undefined;
  const [building, setBuilding] = useState(false);
  const [importing, setImporting] = useState(false);
  const [view, setView] = useState<{ k: "main" } | { k: "day"; wid: string; name: string } | { k: "split" } | { k: "history" } | { k: "spec" }>({ k: "main" });
  /* a priority block that is already running, for the row's own words (index.html specActive) */
  const spec = useMemo(() => { try { return specRunning(state, Date.now()); } catch { return null; } }, [state]);
  const home = () => setView({ k: "main" });
  /* the top row's "week 3 of 6" */
  const wk = useMemo(() => { try { return (engineFor(state as any) as any).planWeekNow() as { week?: number; of?: number }; } catch { return null; } }, [state]);
  if (view.k === "day") return <View style={{ flex: 1, backgroundColor: E.bg, paddingTop: insets.top }}><DayEditor wid={view.wid} dayName={view.name} onBack={home} /></View>;
  if (view.k === "split") return <View style={{ flex: 1, backgroundColor: E.bg, paddingTop: insets.top }}><SplitEditor onBack={home} /></View>;
  if (view.k === "history") return <View style={{ flex: 1, backgroundColor: E.bg, paddingTop: insets.top }}><PlanHistory onBack={home} /></View>;
  if (view.k === "spec") return <View style={{ flex: 1, backgroundColor: E.bg, paddingTop: insets.top }}><SpecFlow onBack={home} /></View>;
  const finisher = state.program && Array.isArray((state.program as any).finisher) && (state.program as any).finisher.length;
  const meta = wk && wk.week ? `week ${wk.week}${wk.of ? ` of ${wk.of}` : ""}` : `${sp.days.length} days`;
  const todayDay = sp.days.find((d) => d.id === today);
  const todayList = todayDay ? planFor(state, todayDay.id) : [];
  const todaySets = todayList.reduce((a, e) => a + (Number(e.sets) || 0), 0);
  const go = async () => { if (!active && today) await begin(today); router.push("/workout"); };
  return (
    <ScrollView style={{ flex: 1, backgroundColor: E.bg }} contentContainerStyle={{ paddingBottom: tabInset }}>
      <View style={{ paddingTop: insets.top + SP.sm }}>
        <View style={{ flexDirection: large ? "column" : "row", justifyContent: "space-between", alignItems: large ? "flex-start" : "baseline", paddingHorizontal: ED.gutter, minHeight: 44 }}>
          <Text accessibilityRole="header" style={ETYPE.title}>plan</Text>
          <Text testID="plan-meta" style={ETYPE.meta}>{meta}</Text>
        </View>
      </View>
      {/* GLASS SLOT: the shapes lane's render for Plan goes in `glass` (behind the split word) */}
      <ScreenHead word={splitWord(sp.name)} size="xl" height={190} />
      <Rise delay={eDelay(2)}>
        <View style={{ paddingHorizontal: ED.gutter }}>
          {sp.tag ? <Text style={ETYPE.callout}>{sp.tag}</Text> : null}
          {todayDay ? <>
            <Text style={[ETYPE.label, { marginTop: SP.xl }]}>Today</Text>
            <DisplayWord word={todayDay.name} size="m" label={`${todayDay.name}, today`} style={{ marginTop: SP.xs }} />
            <Text style={[ETYPE.callout, { marginTop: SP.md }]}>{todayList.length ? `${lifts(todayList.length)}, ${todaySets} sets.` : "Nothing on this day yet."}</Text>
            <View style={{ marginTop: SP.lg }}><PrimaryButton title={active ? "Carry on" : "Start workout"} arrow block testID="plan-start" onPress={go} /></View>
          </> : null}
        </View>
      </Rise>
      <SectionLabel>The week</SectionLabel>
      {sp.days.length === 0 ? <Text style={[ETYPE.callout, { marginHorizontal: ED.gutter }]}>No training days in this schedule yet. Change your schedule to add some.</Text> : null}
      {sp.days.map((d, di) => {
        const isToday = d.id === today, list = planFor(state, d.id);
        const sets = list.reduce((a, e) => a + (Number(e.sets) || 0), 0);
        const detail = list.length ? `${lifts(list.length)} · ${sets} sets` : "nothing yet";
        const loads = list.map((e) => joinLabel([e.name, e.sets && (repsSpoken(e.reps) ? `${e.sets} sets of ${repsSpoken(e.reps)}` : `${e.sets} sets`),
          e.weight != null && e.weight !== "" ? (/^[\d.]+$/.test(String(e.weight)) ? `${e.weight} ${unit === "kg" ? "kilograms" : "pounds"}` : String(e.weight)) : ""], " "));
        return (
          <HairlineRow key={d.id} index={di < 6 ? di + 3 : undefined} testID={`plan-edit-${d.id}`} onPress={() => setView({ k: "day", wid: d.id, name: d.name })}
            label={`${isToday ? "Today · " : ""}${d.name}`} value={detail}
            spoken={joinLabel([isToday ? `${d.name}, today` : d.name, detail, ...loads.slice(0, 8)], ". ") + ". Opens the day to edit it"} />
        );
      })}
      {finisher ? <HairlineRow testID="plan-edit-finisher" label="Finisher" right={`${lifts(finisher)}`} onPress={() => setView({ k: "day", wid: "finisher", name: "Finisher" })} spoken="Finisher. Edit the finisher" /> : null}
      <QualityCard state={state} now={Date.now()} />
      {/* TESTING WEEKS ARE YOURS THE MOMENT YOU TOUCH THEM (index.html openTestWeekEditor). A plan that
          never mentioned testing could not have one added, and a test that slipped a week could not be
          moved: the list was the document's and nobody else's. */}
      <TestWeeksCard />
      <View style={{ marginTop: SP.xl, paddingHorizontal: ED.gutter, flexDirection: "row", flexWrap: "wrap", gap: SP.sm }}>
        <Button title="Change your schedule" kind="secondary" testID="plan-split" onPress={() => setView({ k: "split" })} />
        <Button title="What changed your plan" kind="quiet" testID="plan-history" onPress={() => setView({ k: "history" })} />
        {/* A BLOCK OF WEEKS SPENT PUSHING ONE THING (index.html openSpecPage). A deliberate trip, so
            it takes over the screen rather than opening as a sheet off a tap. */}
        <Button title={spec ? `Priority block: ${spec.names.join(" and ")}` : "Push one muscle for a while"} kind="quiet" testID="plan-spec" onPress={() => setView({ k: "spec" })} />
        <Button title="Build a plan by hand" kind="quiet" testID="plan-build" onPress={() => setBuilding(true)} />
        <Button title="Import a plan" kind="quiet" testID="plan-import" onPress={() => setImporting(true)} />
        {/* lane FG: the web's "Save as .doc", through the share sheet (Files, Mail, AirDrop, Print) */}
        <Button title="Share the plan as a document" kind="quiet" testID="plan-doc" onPress={async () => {
          try {
            const r = await shareFile(planDocFile(state, who && who.name, Date.now()));
            setDoc(r === "shared" ? "" : "Sharing is not available on this device.");
          } catch { setDoc("Couldn't make the document. Try again."); }
        }} />
        {doc ? <Text testID="plan-doc-msg" accessibilityLiveRegion="polite" style={[ETYPE.callout, { marginTop: SP.xs }]}>{doc}</Text> : null}
      </View>
      <BuildPlanSheet visible={building} onClose={() => setBuilding(false)} />
      <ImportPlanSheet visible={importing} onClose={() => setImporting(false)} onAdopted={(name: string) => announce("Plan added: " + name, { queue: true })} />
    </ScrollView>
  );
}
