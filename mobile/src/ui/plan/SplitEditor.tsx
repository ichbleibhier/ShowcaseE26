/* YOUR TRAINING SCHEDULE (index.html openSplitEditor, buildCustomSplit, the rest-day editor):
   pick a built-in split, build one of your own, and arrange the rest days. The rules are the
   engine's (switchSplit, buildCustomSplit, setSplitLayout, clearSplitLayout) run on a copy and
   stored with replaceState. Logged workouts are never touched. */
import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { SPLITS } from "@element26/core";
import { useApp } from "../../state/AppState";
import { Button, GlassCard, PressableScale } from "../kit";
import { CardLabel as Label } from "../look2/parts";
import { ACCENT, C, GLASS, INK, TYPE } from "../theme";
import { useTabInset } from "../inset";
import { announce } from "../a11y";
import { BackBar, Field, Mini, Note } from "./parts";
import { currentSplitOf, customSplitFrom, layoutEdited, layoutNow, resetLayout, setLayout, switchSplitTo } from "./planops";

import { R, SP } from "../tokens";
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export const SPLIT_ORDER = ["full2", "full3", "ul4", "ulppl5", "ppl3", "ppl6", "bro5"];
const ask = (title: string, body: string, yes: string, no: string) =>
  new Promise<boolean>((res) => Alert.alert(title, body, [{ text: no, style: "cancel", onPress: () => res(false) }, { text: yes, onPress: () => res(true) }]));

export function SplitEditor({ onBack }: { onBack: () => void }) {
  const app = useApp();
  const tabInset = useTabInset();
  const sp = currentSplitOf(app.state);
  const cur = (app.state as Any).customSplit ? "custom" : (app.state as Any).splitId || "ul4";
  const [msg, setMsg] = useState("");
  const [mode, setMode] = useState<"pick" | "custom" | "layout">("pick");
  const say = (m: string) => { setMsg(m); announce(m, { queue: true }); };
  if (mode === "custom") return <CustomSplit onBack={() => setMode("pick")} onDone={(m) => { say(m); setMode("pick"); }} />;
  if (mode === "layout") return <LayoutEditor onBack={() => setMode("pick")} />;
  const choose = async (id: string) => {
    if (id === cur) return;
    const s = (SPLITS as Any)[id];
    if (!(await ask("Switch to " + s.name + "?", s.tag + ". Your logged workouts are kept, and days the two schedules share keep their exercises.",
      "Switch schedule", "Keep " + (((SPLITS as Any)[cur] || {}).name || "this one")))) return;
    await app.replaceState((st) => switchSplitTo(st, id, Date.now()));
    say("Schedule changed to " + s.name + ".");
  };
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: tabInset }}>
      <BackBar title="Your training schedule" onBack={onBack} />
      <GlassCard blur={false} pad={SP.lg}>
        <Text style={[TYPE.body, { marginBottom: SP.sm }]}>Currently {sp.name || "Custom"}. Changing this rebuilds which days are in your rotation. Your logged history is kept exactly as it is.</Text>
        {SPLIT_ORDER.map((id) => {
          const s = (SPLITS as Any)[id];
          const on = cur === id;
          return (
            <PressableScale key={id} testID={`split-${id}`} accessibilityRole="button" accessibilityState={{ selected: on }} scale={false} feel="select"
              accessibilityLabel={`${s.name}, ${s.tag}${on ? ", selected" : ""}`} onPress={() => choose(id)}
              style={{ marginBottom: SP.sm }}
              contentStyle={[st.pick, on && { backgroundColor: ACCENT.soft, borderColor: ACCENT.line }]}>
              <View style={{ flex: 1 }}>
                <Text style={TYPE.bodyStrong}>{s.name}</Text>
                <Text style={TYPE.callout}>{s.tag}</Text>
              </View>
              {on ? <Text style={[TYPE.bodyStrong, { color: ACCENT.ink }]} importantForAccessibility="no">✓</Text> : null}
            </PressableScale>
          );
        })}
        <Note>Switching keeps every exercise you have already set up on any day the two schedules share. Days that only exist in the new schedule start empty for you to fill in.</Note>
        <Button title={cur === "custom" ? "Build a different split" : "Build your own split"} kind="quiet" testID="split-custom" onPress={() => setMode("custom")} />
        <Button title="Arrange the rest days" kind="quiet" testID="split-layout" onPress={() => setMode("layout")} />
        {msg ? <Text style={[TYPE.callout, { marginTop: SP.sm, color: INK.one }]} accessibilityLiveRegion="polite" testID="plan-msg">{msg}</Text> : null}
      </GlassCard>
    </ScrollView>
  );
}

function CustomSplit({ onBack, onDone }: { onBack: () => void; onDone: (m: string) => void }) {
  const app = useApp();
  const tabInset = useTabInset();
  const [days, setDays] = useState(4);
  const [rests, setRests] = useState(2);
  const [names, setNames] = useState<string[]>([]);
  const nameAt = (i: number) => names[i] || "";
  const go = async () => {
    const list = Array.from({ length: days }, (_, i) => nameAt(i).trim());
    if (!(await ask("Build this split?", `${days} training days and ${rests} rest ${rests === 1 ? "day" : "days"}. Your logged workouts are kept, and days with the same name keep nothing: new days start empty.`, "Build it", "Not now"))) return;
    await app.replaceState((s) => customSplitFrom(s, days, rests, list, Date.now()));
    onDone("Schedule changed to My split.");
  };
  const step = (label: string, v: number, lo: number, hi: number, set: (n: number) => void, id: string) => (
    <View style={{ marginBottom: SP.md }}>
      <Text style={[TYPE.caption, { marginBottom: SP.sm }]}>{label}</Text>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Mini title={"−"} label={`Fewer ${label.toLowerCase()}`} disabled={v <= lo} onPress={() => set(v - 1)} testID={`${id}-less`} />
        <Text style={[TYPE.title, { minWidth: 48, textAlign: "center" }]} testID={`${id}-n`} accessibilityLabel={`${v} ${label.toLowerCase()}`}>{v}</Text>
        <Mini title="+" label={`More ${label.toLowerCase()}`} disabled={v >= hi} onPress={() => set(v + 1)} testID={`${id}-more`} />
      </View>
    </View>
  );
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: tabInset }} keyboardShouldPersistTaps="handled">
      <BackBar title="Build your own split" onBack={onBack} />
      <GlassCard blur={false} pad={SP.lg}>
        {step("Training days", days, 2, 6, (n) => setDays(n), "cs-days")}
        {step("Rest days in the cycle", rests, 0, 5, (n) => setRests(n), "cs-rests")}
        <Label>Name the days</Label>
        {Array.from({ length: days }, (_, i) => (
          <Field key={i} label={`Day ${i + 1}`} value={nameAt(i)} placeholder={`Day ${i + 1}`} testID={`cs-name-${i}`}
            onChange={(v) => setNames((x) => { const c = x.slice(); c[i] = v; return c; })} />
        ))}
        <Note>The rests are spread through the cycle. You can move them afterwards.</Note>
        <Button title="Build this split" testID="cs-go" onPress={go} />
      </GlassCard>
    </ScrollView>
  );
}

function LayoutEditor({ onBack }: { onBack: () => void }) {
  const app = useApp();
  const tabInset = useTabInset();
  const sp = currentSplitOf(app.state);
  const layout = layoutNow(app.state);
  const [msg, setMsg] = useState("");
  const say = (m: string) => { setMsg(m); announce(m, { queue: true }); };
  const nameOf = (k: string) => (k === "rest" ? "Rest day" : ((sp.days.find((d: Any) => d.id === k) || {}).name || k));
  const relayout = async (list: string[], said: string, toast: string) => {
    let ok = true;
    await app.replaceState((s) => { const r = setLayout(s, list, said, Date.now()); if (!r.ok) { ok = false; return s; } return r.state; });
    say(ok ? toast : "That would leave a training day out of the cycle.");
  };
  const add = (i: number) => { const l = layout.slice(); l.splice(i + 1, 0, "rest"); return relayout(l, "A rest day added after " + nameOf(layout[i]) + ".", "Rest day added."); };
  const del = (i: number) => { const l = layout.slice(); l.splice(i, 1); return relayout(l, "A rest day removed.", "Rest day removed."); };
  const move = (i: number, dir: number) => {
    const l = layout.slice(); const j = i + dir; if (j < 0 || j >= l.length) return;
    [l[i], l[j]] = [l[j], l[i]];
    return relayout(l, "A rest day moved " + (dir < 0 ? "earlier" : "later") + " in the cycle.", "Rest day moved.");
  };
  const reset = async () => { await app.replaceState((s) => resetLayout(s, Date.now())); say("Original schedule restored."); };
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: tabInset }}>
      <BackBar title="Rest days" onBack={onBack} />
      <GlassCard blur={false} pad={SP.lg}>
        <Note>Your cycle runs top to bottom. Add a rest after any day, or move a rest earlier or later. Every training day stays in the cycle.</Note>
        {layout.map((k, i) => (
          <View key={i} style={{ paddingVertical: SP.md, borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderTopColor: "rgba(255,255,255,.09)" }}>
            <Text style={[TYPE.bodyStrong, k === "rest" && { color: INK.two, fontWeight: "400" }]} accessibilityLabel={`Place ${i + 1}, ${nameOf(k)}`}>{i + 1}. {nameOf(k)}</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: SP.sm }}>
              {k === "rest" ? (<>
                <Mini title={"↑"} label={`Move rest ${i + 1} earlier`} disabled={i === 0} onPress={() => move(i, -1)} testID={`rl-up-${i}`} />
                <Mini title={"↓"} label={`Move rest ${i + 1} later`} disabled={i === layout.length - 1} onPress={() => move(i, 1)} testID={`rl-down-${i}`} />
                <Mini title="Remove" label={`Remove rest ${i + 1}`} danger onPress={() => del(i)} testID={`rl-del-${i}`} />
              </>) : <Mini title="Add a rest after" label={`Add a rest after ${nameOf(k)}`} onPress={() => add(i)} testID={`rl-add-${i}`} />}
            </View>
          </View>
        ))}
        {layoutEdited(app.state) ? <Button title="Restore the original schedule" kind="quiet" testID="rl-reset" onPress={reset} /> : null}
        {msg ? <Text style={[TYPE.callout, { marginTop: SP.sm, color: INK.one }]} accessibilityLiveRegion="polite" testID="plan-msg">{msg}</Text> : null}
      </GlassCard>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  pick: { flexDirection: "row", alignItems: "center", minHeight: 56, paddingVertical: SP.md, paddingHorizontal: SP.lg, borderRadius: R.inner, borderCurve: "continuous",
    backgroundColor: GLASS.thin.tint, borderWidth: 1, borderColor: GLASS.thin.border },
});
