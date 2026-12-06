/* THE WORKOUT. One card per exercise, a row per set: load, reps, RPE, and a tick. Saved to
   the phone after every change, so a closed app or a dead battery loses nothing. Finish
   writes a session in the web app's shape (lib/workout.ts).

   Each card carries the web app's advice, worked out by the web app's code (lib/coach.ts):
   the Beat line, the warm-up ramp, a PR badge on a record set, and after a tick the rest
   window for that movement. */
import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { dayName } from "@element26/core";
import { useApp } from "../state/AppState";
import { unitsOf } from "../lib/workout";
import { Coach, clock, type CardView, type RestWindow } from "../lib/coach";
import type { Run } from "../lib/richtext";
import { Button, Card, Label } from "../ui/kit";
import { C, FONT, T } from "../ui/theme";
import { GlassHero } from "../ui/glass/GlassHero";
import { elapsed } from "../ui/glass/figure";

/* On a waved plan each set asks for its own reps (the web's frozen setReps, with "+" on
   the last set when it is as many as you can); shown as the hint in the reps box. */
function setRepsHint(e: { frozen?: Record<string, unknown> }, si: number): string | undefined {
  const r = e.frozen && Array.isArray(e.frozen.setReps) ? (e.frozen.setReps as unknown[])[si] : undefined;
  if (r == null || r === "") return undefined;
  const last = Array.isArray(e.frozen!.setReps) && si === (e.frozen!.setReps as unknown[]).length - 1;
  return String(r) + (last && e.frozen!.amrapLast ? "+" : "");
}
const cell = { fontFamily: FONT, fontSize: 17, color: C.text, backgroundColor: C.card2, borderRadius: 10, paddingVertical: 10,
  paddingHorizontal: 8, textAlign: "center", minWidth: 64, minHeight: 44 } as const;

/* The web's Beat line: its tag as a label, bold runs bold, the footnote smaller below. */
function Tip({ runs }: { runs: Run[] }) {
  if (!runs.length) return null;
  const tag = runs.find((r) => r.cls === "ins-tag");
  const main = runs.filter((r) => r.cls !== "ins-tag" && r.cls !== "po-sub");
  const sub = runs.filter((r) => r.cls === "po-sub").map((r) => r.text).join("").trim();
  return (
    <View testID="tip" style={{ backgroundColor: C.card2, borderRadius: 12, padding: 12, marginBottom: 10 }}>
      {tag ? <Text style={[T.label, { marginBottom: 4 }]}>{tag.text.trim()}</Text> : null}
      <Text style={T.body}>{main.map((r, i) => <Text key={i} style={r.bold ? { fontWeight: "700" } : null}>{r.text}</Text>)}</Text>
      {sub ? <Text style={[T.small, { marginTop: 4 }]}>{sub}</Text> : null}
    </View>
  );
}
/* The warm-up ramp: a checklist you tick down, as on the web. Done rungs stop being buttons. */
function Warm({ v, done, onTick, name, ei }: { v: CardView; done: boolean[]; onTick: (wi: number) => void; name: string; ei: number }) {
  if (!v.warm.length) return null;
  return (
    <View testID="warm" style={{ marginBottom: 10 }}>
      <Text style={[T.label, { marginBottom: 6 }]}>Warm-up{v.warmKind === "plan" ? " · from your plan" : ""}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {v.warm.map((r, wi) => {
          const on = !!done[wi];
          const face = r.label + (r.reps ? " ×" + r.reps : "");
          return on
            ? <Text key={wi} style={[T.small, { paddingVertical: 10, paddingHorizontal: 12, color: C.faint, textDecorationLine: "line-through" }]}
                accessibilityLabel={`${name} warm-up ${face}, done`}>{face}</Text>
            : <Pressable key={wi} testID={`warm-${ei}-${wi}`} onPress={() => onTick(wi)} hitSlop={4} accessibilityRole="button"
                accessibilityLabel={`${name} warm-up ${face}. Mark this rung done`}
                style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: C.line }}>
                <Text style={T.body}>{face}</Text>
              </Pressable>;
        })}
      </View>
    </View>
  );
}
/* After a tick: how long you have rested, against the window the web sets for the movement. */
/* THE WORKOUT HERO IS THE CLOCK (as on the web): this session's elapsed time, with the
   glass ring low and right over its last digit. Its own component, so the once-a-second
   tick redraws the clock and not the cards. */
function WorkoutHero({ startedAt, day, done }: { startedAt: number; day: string; done: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const t = elapsed(startedAt, now);
  const since = new Date(startedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return <GlassHero scene="workout" text={t} label={`${t} elapsed, since ${since}`}
    top={{ title: day, right: `${done} ${done === 1 ? "set" : "sets"} done` }} />;
}
function RestBar({ since, w, name }: { since: number; w: RestWindow; name: string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const sec = Math.max(0, Math.round((now - since) / 1000));
  const color = sec > w.hi ? C.warn : sec >= w.lo ? C.ok : C.text;
  return (
    <View testID="rest" accessibilityLiveRegion="polite" style={{ backgroundColor: C.card, borderTopWidth: 1, borderColor: C.line, paddingHorizontal: 20, paddingVertical: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 10 }}>
        <Text style={[T.h2, { color, fontVariant: ["tabular-nums"] }]}>{clock(sec)}</Text>
        <Text style={[T.small, { flexShrink: 1 }]} numberOfLines={1}>rest after {name}</Text>
      </View>
      {/* the web's reason, which usually names the window; the bare window when it does not */}
      <Text style={T.small}>{w.why && w.why.includes(clock(w.lo)) ? w.why : `${clock(w.lo)}–${clock(w.hi)}${w.why ? " · " + w.why : ""}`}</Text>
    </View>
  );
}

export default function Workout() {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const a = app.active;
  const coach = useRef<Coach | null>(null);
  if (!coach.current) coach.current = new Coach();
  const unitNow = unitsOf(app.state);
  const views = useMemo(() => {
    if (!a) return [];
    try { return coach.current!.view(app.state, a, unitNow); } catch { return []; }   // advice never blocks logging
  }, [app.state, a, unitNow]);
  if (!a) return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 40 }}>
      <Card><Text style={T.body}>No workout in progress.</Text><Button title="Back" onPress={() => router.back()} /></Card>
    </View>);
  const unit = unitsOf(app.state);
  const doneCount = a.entries.reduce((t, e) => t + e.sets.filter((s) => s.done).length, 0);
  /* the rest shown is for the set ticked most recently, wherever it is */
  let lastTick: { ei: number; at: number } | null = null;
  a.entries.forEach((e, ei) => e.sets.forEach((s) => { if (s.done && s.at && (!lastTick || s.at >= lastTick.at)) lastTick = { ei, at: s.at }; }));
  const restFor = lastTick && views[(lastTick as { ei: number }).ei]?.rest ? lastTick as { ei: number; at: number } : null;
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <WorkoutHero startedAt={a.startedAt} day={dayName(app.state as any, a.workoutId).toLowerCase()} done={doneCount} />
        {a.entries.map((e, ei) => (
          <Card key={ei}>
            <Label>{[e.plan.reps && e.plan.reps + " reps", e.plan.rpe && "RPE " + e.plan.rpe].filter(Boolean).join(" · ")}</Label>
            <Text style={[T.h2, { marginBottom: 8 }]}>{e.name}</Text>
            {views[ei] ? <Tip runs={views[ei].tip} /> : null}
            {views[ei] ? <Warm v={views[ei]} ei={ei} done={e.warmDone || []} name={e.name} onTick={(wi) => app.tickWarm(ei, wi)} /> : null}
            <View style={{ flexDirection: "row", gap: 8, marginBottom: 4 }}>
              <Text style={[T.label, { width: 28 }]}>#</Text>
              <Text style={[T.label, { minWidth: 64, textAlign: "center" }]}>{unit}</Text>
              <Text style={[T.label, { minWidth: 64, textAlign: "center" }]}>reps</Text>
              <Text style={[T.label, { minWidth: 64, textAlign: "center" }]}>rpe</Text>
            </View>
            {e.sets.map((s, si) => (
              <View key={si} style={{ marginBottom: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text style={[T.body, { width: 28, color: C.faint }]}>{si + 1}</Text>
                <TextInput testID={`w-${ei}-${si}`} style={cell} keyboardType="decimal-pad" value={s.weight} accessibilityLabel={`${e.name} set ${si + 1} load`}
                  onChangeText={(v) => app.setSet(ei, si, { weight: v.replace(",", ".") })} />
                <TextInput testID={`r-${ei}-${si}`} style={cell} keyboardType="number-pad" value={s.reps} accessibilityLabel={`${e.name} set ${si + 1} reps`}
                  placeholder={setRepsHint(e, si)} placeholderTextColor={C.faint}
                  onChangeText={(v) => app.setSet(ei, si, { reps: v.replace(/[^0-9]/g, "") })} />
                <TextInput testID={`p-${ei}-${si}`} style={cell} keyboardType="decimal-pad" value={s.rpe} accessibilityLabel={`${e.name} set ${si + 1} RPE`}
                  onChangeText={(v) => app.setSet(ei, si, { rpe: v.replace(",", ".") })} />
                <Pressable testID={`d-${ei}-${si}`} accessibilityRole="checkbox" accessibilityState={{ checked: s.done }} accessibilityLabel={`${e.name} set ${si + 1} done`}
                  hitSlop={8} onPress={() => { if (!s.done) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); app.setSet(ei, si, { done: !s.done }); }}
                  style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center",
                    backgroundColor: s.done ? C.ok : C.card2, borderWidth: 1, borderColor: s.done ? C.ok : C.line }}>
                  <Text style={{ color: C.text, fontSize: 18 }}>{s.done ? "✓" : ""}</Text>
                </Pressable>
              </View>
              {/* under the row, so the row keeps its columns */}
              {views[ei]?.prs[si] ? <Text testID={`pr-${ei}-${si}`} style={[T.label, { color: C.warn, marginLeft: 36, marginTop: 4 }]}>{views[ei].prs[si]}</Text> : null}
              </View>
            ))}
          </Card>
        ))}
        <View style={{ paddingHorizontal: 16 }}>
          <Button testID="finish" title="Finish workout" onPress={async () => {
            const id = await app.finish();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            /* the grade card, in place of the workout */
            if (id) router.replace({ pathname: "/finished", params: { id } }); else router.back();
          }} />
          <Button kind="quiet" title="Close (keeps your progress)" onPress={() => router.back()} />
          <Button kind="danger" title="Discard workout" onPress={() => Alert.alert("Discard this workout?", "Nothing from it is saved.", [
            { text: "Keep it", style: "cancel" }, { text: "Discard", style: "destructive", onPress: async () => { await app.discard(); router.back(); } }])} />
        </View>
      </ScrollView>
      {restFor ? <View style={{ paddingBottom: insets.bottom }}><RestBar since={restFor.at} w={views[restFor.ei].rest!} name={a.entries[restFor.ei].name} /></View> : null}
    </KeyboardAvoidingView>
  );
}
