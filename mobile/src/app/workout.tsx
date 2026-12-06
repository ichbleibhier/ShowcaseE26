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
import { announce, joinLabel, useLargeText } from "../ui/a11y";
import { GlassHero } from "../ui/glass/GlassHero";
import { elapsed } from "../ui/glass/figure";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/* On a waved plan each set asks for its own reps (the web's frozen setReps, with "+" on
   the last set when it is as many as you can); shown as the hint in the reps box. */
function setRepsHint(e: { frozen?: Record<string, unknown> }, si: number): string | undefined {
  const r = e.frozen && Array.isArray(e.frozen.setReps) ? (e.frozen.setReps as unknown[])[si] : undefined;
  if (r == null || r === "") return undefined;
  const last = Array.isArray(e.frozen!.setReps) && si === (e.frozen!.setReps as unknown[]).length - 1;
  return String(r) + (last && e.frozen!.amrapLast ? "+" : "");
}
/* A set row's input. flex + a 44-pt floor, never a fixed 64: the row has to fit a 320-pt screen
   (card inner width 256) with index, three inputs and the tick, and stack at large text. */
const cell = { fontFamily: FONT, fontSize: 17, color: C.text, backgroundColor: C.card2, borderRadius: 10, paddingVertical: 10,
  paddingHorizontal: 4, textAlign: "center", minWidth: 44, minHeight: 44, flex: 1 } as const;
const cellStacked = { ...cell, flex: 0, alignSelf: "stretch", textAlign: "left", paddingHorizontal: 12 } as const;
export const SET_GAP = 6, SET_INDEX_W = 24, SET_TICK = 44;
const spokenSecs = (sec: number) => {
  const m = Math.floor(sec / 60), r = sec % 60;
  return joinLabel([m ? `${m} ${m === 1 ? "minute" : "minutes"}` : "", r || !m ? `${r} ${r === 1 ? "second" : "seconds"}` : ""], " ");
};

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
      <Text accessibilityRole="header" style={[T.label, { marginBottom: 6 }]}>Warm-up{v.warmKind === "plan" ? " · from your plan" : ""}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {v.warm.map((r, wi) => {
          const on = !!done[wi];
          const face = r.label + (r.reps ? " ×" + r.reps : "");
          /* a done rung stays a 44-pt checkbox (checked) instead of struck-through text; the state has
             no "un-tick" yet (AppState.tickWarm only sets), so pressing a done rung does nothing */
          return <Pressable key={wi} testID={on ? `warmdone-${ei}-${wi}` : `warm-${ei}-${wi}`} onPress={() => { if (!on) onTick(wi); }} hitSlop={4}
              accessibilityRole="checkbox" accessibilityState={{ checked: on }}
              accessibilityLabel={`${name} warm-up ${face}${on ? ", done" : ""}`} accessibilityHint={on ? undefined : "Marks this warm-up step done"}
              style={{ minHeight: 44, minWidth: 44, justifyContent: "center", paddingHorizontal: 12, borderRadius: 10, borderWidth: 1,
                borderColor: on ? C.ok : C.line, backgroundColor: on ? C.card2 : "transparent", flexDirection: "row", alignItems: "center", gap: 6 }}>
              {on ? <Text style={[T.small, { color: C.ok }]}>✓</Text> : null}
              <Text style={[T.body, on && { color: C.dim }]}>{face}</Text>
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
export function RestBar({ since, w, name }: { since: number; w: RestWindow; name: string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const sec = Math.max(0, Math.round((now - since) / 1000));
  const phase = sec > w.hi ? "over" : sec >= w.lo ? "in" : "resting";
  const color = phase === "over" ? C.warn : phase === "in" ? C.ok : C.text;
  /* VoiceOver hears the thresholds only (rest window reached, over target), never the seconds */
  const seen = useRef<{ since: number; phase: string }>({ since, phase });
  useEffect(() => {
    if (seen.current.since !== since) { seen.current = { since, phase }; return; }
    if (seen.current.phase === phase) return;
    seen.current.phase = phase;
    if (phase === "in") announce(`Rest window reached for ${name}`, { queue: true });
    else if (phase === "over") announce(`Rest is over the target for ${name}`, { queue: true });
  }, [phase, since, name]);
  const why = w.why && w.why.includes(clock(w.lo)) ? w.why : `${clock(w.lo)}–${clock(w.hi)}${w.why ? " · " + w.why : ""}`;
  const state = phase === "over" ? "Over the target" : phase === "in" ? "In the rest window" : "Still resting";
  return (
    <View testID="rest" accessible accessibilityLabel={joinLabel([`Rest after ${name}`, spokenSecs(sec), state, `Target ${spokenSecs(w.lo)} to ${spokenSecs(w.hi)}`], ". ")}
      style={{ backgroundColor: C.card, borderTopWidth: 1, borderColor: C.line, paddingHorizontal: 20, paddingVertical: 12 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 10 }}>
        <Text style={[T.h2, { color, fontVariant: ["tabular-nums"] }]}>{clock(sec)}</Text>
        <Text style={[T.small, { flexShrink: 1 }]}>rest after {name}</Text>
      </View>
      {/* the web's reason, which usually names the window; the bare window when it does not */}
      <Text style={T.small}>{why}</Text>
    </View>
  );
}

/* One set: index, load, reps, RPE and the tick. Normal text: one row of flexible inputs (min 44 wide, so
   it fits a 320-pt screen). Large text: the row stacks, the tick beside "Set n", every input full width
   with its caption above, so nothing is squeezed or pushed off screen. */
function SetRow({ e, ei, s, si, unit, hint, pr, onSet }: { e: Any; ei: number; s: Any; si: number; unit: string; hint?: string; pr?: string;
  onSet: (patch: Record<string, unknown>) => void }) {
  const large = useLargeText();
  const n = si + 1, unitWord = unit === "kg" ? "kilograms" : "pounds";
  const load = <TextInput testID={`w-${ei}-${si}`} style={large ? cellStacked : cell} keyboardType="decimal-pad" value={s.weight}
    accessibilityLabel={`${e.name} set ${n} load in ${unitWord}`} onChangeText={(v) => onSet({ weight: v.replace(",", ".") })} />;
  const reps = <TextInput testID={`r-${ei}-${si}`} style={large ? cellStacked : cell} keyboardType="number-pad" value={s.reps}
    accessibilityLabel={`${e.name} set ${n} reps`} accessibilityHint={hint ? `Target ${hint}` : undefined}
    placeholder={hint} placeholderTextColor={C.faint} onChangeText={(v) => onSet({ reps: v.replace(/[^0-9]/g, "") })} />;
  const rpe = <TextInput testID={`p-${ei}-${si}`} style={large ? cellStacked : cell} keyboardType="decimal-pad" value={s.rpe}
    accessibilityLabel={`${e.name} set ${n} effort, RPE`} accessibilityHint="Rate of perceived exertion: 1 is very easy, 10 is nothing left in the tank."
    onChangeText={(v) => onSet({ rpe: v.replace(",", ".") })} />;
  const tick = (
    <Pressable testID={`d-${ei}-${si}`} accessibilityRole="checkbox" accessibilityState={{ checked: s.done }} accessibilityLabel={`${e.name} set ${n} done`}
      hitSlop={8} onPress={() => { if (!s.done) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onSet({ done: !s.done }); }}
      style={{ width: SET_TICK, height: SET_TICK, borderRadius: 22, alignItems: "center", justifyContent: "center",
        backgroundColor: s.done ? C.ok : C.card2, borderWidth: 1, borderColor: s.done ? C.ok : C.line }}>
      <Text style={{ color: C.text, fontSize: 18 }}>{s.done ? "✓" : ""}</Text>
    </Pressable>);
  const caption = (t: string) => <Text accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[T.label, { marginBottom: 2, marginTop: 6 }]}>{t}</Text>;
  return (
    <View testID={`set-${ei}-${si}`} style={{ marginBottom: 8 }}>
      {large ? (
        <View testID={`set-stacked-${ei}-${si}`}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={[T.body, { color: C.faint }]}>Set {n}</Text>{tick}
          </View>
          {caption(unit)}{load}{caption("reps")}{reps}{caption("RPE")}{rpe}
        </View>
      ) : (
        <View testID={`set-row-${ei}-${si}`} style={{ flexDirection: "row", alignItems: "center", gap: SET_GAP }}>
          <Text style={[T.body, { width: SET_INDEX_W, color: C.faint }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{n}</Text>
          {load}{reps}{rpe}{tick}
        </View>
      )}
      {/* under the row, so the row keeps its columns */}
      {pr ? <Text testID={`pr-${ei}-${si}`} style={[T.label, { color: C.warn, marginLeft: large ? 0 : 30, marginTop: 4 }]}>{pr}</Text> : null}
    </View>
  );
}

export default function Workout() {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const a = app.active;
  const large = useLargeText();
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
            <Label header={false}>{[e.plan.reps && e.plan.reps + " reps", e.plan.rpe && "RPE " + e.plan.rpe].filter(Boolean).join(" · ")}</Label>
            <Text style={[T.h2, { marginBottom: 8 }]} accessibilityRole="header">{e.name}</Text>
            {views[ei] ? <Tip runs={views[ei].tip} /> : null}
            {views[ei] ? <Warm v={views[ei]} ei={ei} done={e.warmDone || []} name={e.name} onTick={(wi) => app.tickWarm(ei, wi)} /> : null}
            {!large ? (
              /* the column captions of the row below; each input already has its full name */
              <View style={{ flexDirection: "row", gap: SET_GAP, marginBottom: 4 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <Text style={[T.label, { width: SET_INDEX_W }]}>#</Text>
                <Text style={[T.label, { flex: 1, minWidth: 44, textAlign: "center" }]}>{unit}</Text>
                <Text style={[T.label, { flex: 1, minWidth: 44, textAlign: "center" }]}>reps</Text>
                <Text style={[T.label, { flex: 1, minWidth: 44, textAlign: "center" }]}>rpe</Text>
                <View style={{ width: SET_TICK }} />
              </View>) : null}
            {e.sets.map((s, si) => (
              <SetRow key={si} e={e} ei={ei} s={s} si={si} unit={unit} hint={setRepsHint(e, si)} pr={views[ei]?.prs[si] || undefined}
                onSet={(patch) => app.setSet(ei, si, patch as any)} />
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
