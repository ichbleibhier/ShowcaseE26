/* ONE DAY OF THE PLAN, edited (index.html viewDayEdit and openExEditor): reorder, add, remove,
   and the prescription of each exercise. Every change is written through the plan log with a
   photograph taken before it, so History > "What changed your plan" can put it back. */
import { useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import type { State } from "@element26/core";
import { useApp } from "../../state/AppState";
import { Button } from "../kit";
import { CardLabel as Label } from "../look2/parts";
import { GlassCard } from "../kit";
import { C, INK, SEM, TYPE } from "../theme";
import { useTabInset } from "../inset";
import { announce, joinLabel } from "../a11y";
import { BackBar, Field, Mini, Note } from "./parts";
import { formFor, moveExercise, removeExercise, saveExercise, unitName, type ExForm, type ExResult } from "./planops";

import { SP } from "../tokens";
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const sayLine = (e: Any, unit: string) => joinLabel([
  e.sets + " × " + (e.reps || "?"),
  Array.isArray(e.rpes) && e.rpes.length ? "RPE " + e.rpes.join(" · ") : e.rpe ? "RPE " + e.rpe : "",
  Array.isArray(e.rest) ? e.rest[0] + "-" + e.rest[1] + " seconds rest" : "",
  typeof e.pct === "number" ? Math.round(e.pct * 100) + "%" + (e.pctOf === "tm" ? " TM" : "") : e.weight != null && e.weight !== "" ? e.weight + " " + unit : "",
], " · ");

const WORDS: Record<string, string> = { name: "Name it first.", dupe: "That exercise is already on this day.", gone: "That exercise is not in the plan any more." };

export function DayEditor({ wid, dayName, onBack }: { wid: string; dayName: string; onBack: () => void }) {
  const app = useApp();
  const tabInset = useTabInset();
  const unit = unitName(app.state);
  const list: Any[] = ((app.state.program as Any) || {})[wid] || [];
  const [edit, setEdit] = useState<number | null>(null); // -1 = a new one
  const [msg, setMsg] = useState("");
  const say = (m: string) => { setMsg(m); announce(m, { queue: true }); };
  const apply = async (fn: (s: State) => ExResult, done: string) => {
    let res: ExResult | null = null;
    await app.replaceState((s) => { res = fn(s); return res.ok ? res.state : s; });
    const r = res as ExResult | null;
    if (r && !r.ok) { say(WORDS[r.why] || "Nothing changed."); return false; }
    say(done);
    return true;
  };
  if (edit !== null) {
    return <ExerciseForm wid={wid} dayName={dayName} idx={edit} list={list} unit={unit}
      onCancel={() => setEdit(null)}
      onSave={async (f) => { const ok = await apply((s) => saveExercise(s, wid, edit, f, Date.now()), edit < 0 ? "Added." : "Saved."); if (ok) setEdit(null); return ok; }}
      onRemove={async () => new Promise<void>((resolve) => Alert.alert("Remove this exercise from your plan?", "Past workouts keep it in their history.", [
        { text: "Keep it", style: "cancel", onPress: () => resolve() },
        { text: "Remove from plan", style: "destructive", onPress: async () => { await apply((s) => removeExercise(s, wid, edit, Date.now()), "Removed."); setEdit(null); resolve(); } },
      ]))} />;
  }
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: tabInset }} keyboardShouldPersistTaps="handled">
      <BackBar title={dayName} onBack={onBack} />
      <GlassCard blur={false} pad={SP.lg}>
        <Note>Every change is saved as you make it and written to the plan history, where you can put it back.</Note>
        {list.length === 0 ? <Text style={TYPE.callout}>Nothing on this day yet.</Text> : null}
        {list.map((e, i) => (
          <View key={i} style={{ paddingVertical: SP.md, borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderTopColor: "rgba(255,255,255,.09)" }}>
            <Text style={TYPE.bodyStrong} accessibilityLabel={joinLabel([e.name, sayLine(e, unit)], ". ")}>{e.name}</Text>
            <Text style={TYPE.callout}>{sayLine(e, unit)}</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: SP.sm }}>
              <Mini title="Edit" label={`Edit ${e.name}`} onPress={() => setEdit(i)} testID={`ex-edit-${i}`} />
              <Mini title={"↑"} label={`Move ${e.name} up`} disabled={i === 0} testID={`ex-up-${i}`}
                onPress={() => apply((s) => moveExercise(s, wid, i, -1, Date.now()), `${e.name} moved up.`)} />
              <Mini title={"↓"} label={`Move ${e.name} down`} disabled={i === list.length - 1} testID={`ex-down-${i}`}
                onPress={() => apply((s) => moveExercise(s, wid, i, 1, Date.now()), `${e.name} moved down.`)} />
            </View>
          </View>
        ))}
        <Button title="Add an exercise" testID="ex-add" onPress={() => setEdit(-1)} />
        {msg ? <Text style={[TYPE.callout, { marginTop: SP.sm, color: INK.one }]} accessibilityLiveRegion="polite" testID="plan-msg">{msg}</Text> : null}
      </GlassCard>
    </ScrollView>
  );
}

function ExerciseForm({ wid, dayName, idx, list, unit, onCancel, onSave, onRemove }:
  { wid: string; dayName: string; idx: number; list: Any[]; unit: string; onCancel: () => void; onSave: (f: ExForm) => Promise<boolean>; onRemove: () => Promise<void> }) {
  const app = useApp();
  const tabInset = useTabInset();
  const isNew = idx < 0;
  const [f, setF] = useState<ExForm>(() => formFor(isNew ? null : list[idx]));
  const [err, setErr] = useState("");
  const set = (k: keyof ExForm) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  /* names already in the plan or the log, offered as you type */
  const known = useMemo(() => {
    const out = new Set<string>();
    Object.values((app.state.program as Any) || {}).forEach((l: Any) => (l || []).forEach((e: Any) => e && e.name && out.add(e.name)));
    ((app.state as Any).sessions || []).forEach((s: Any) => ((s && s.entries) || []).forEach((e: Any) => e && e.name && out.add(e.name)));
    return [...out].sort((a, b) => a.localeCompare(b));
  }, [app.state]);
  const q = f.name.trim().toLowerCase();
  const sugg = isNew && q.length >= 2 ? known.filter((n) => n.toLowerCase().includes(q) && n.toLowerCase() !== q).slice(0, 5) : [];
  const save = async () => {
    if (!f.name.trim()) { setErr(WORDS.name); announce(WORDS.name); return; }
    const ok = await onSave(f);
    if (!ok) { setErr(WORDS.dupe); }
  };
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: tabInset }} keyboardShouldPersistTaps="handled">
      <BackBar title={`${isNew ? "Add" : "Edit"} exercise, ${dayName}`} onBack={onCancel} />
      <GlassCard blur={false} pad={SP.lg}>
        {isNew ? <Field label="Name" value={f.name} onChange={set("name")} testID="f-name" />
          : (<View style={{ marginBottom: SP.md }}><Label header={false}>Name</Label><Text style={TYPE.bodyStrong} testID="f-name-fixed">{f.name}</Text>
              <Text style={TYPE.callout}>To rename it, remove it and add it again.</Text></View>)}
        {sugg.length ? (<View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: SP.sm }}>
          {sugg.map((n) => <Mini key={n} title={n} label={`Use ${n}`} onPress={() => set("name")(n)} />)}</View>) : null}
        <Field label="Sets" value={f.sets} onChange={set("sets")} keyboard="number-pad" testID="f-sets" />
        <Field label="Rep range" value={f.reps} onChange={set("reps")} placeholder="8-10" testID="f-reps" />
        <Field label="Target RPE" value={f.rpe} onChange={set("rpe")} placeholder="8-9" testID="f-rpe" />
        <Field label={`Starting weight (${unit})`} value={f.weight} onChange={set("weight")} keyboard="numbers-and-punctuation" placeholder="optional" testID="f-weight"
          hint="A number, or a percentage like 75%, or 85% TM for a training max" />
        <Note>A number, or a percentage the way your plan writes it: 75%, or 85% TM for a training max. Percentages are worked out against your max for that lift.</Note>
        <Field label="RPE for each set" value={f.ramp} onChange={set("ramp")} placeholder="7, 8, 9" testID="f-ramp" />
        <Note>A ramp is what most written plans mean by RPE 7-9: the opener is not the last set. Leave it blank for one target on every set.</Note>
        <Field label="Rest from (seconds)" value={f.restLo} onChange={set("restLo")} keyboard="number-pad" testID="f-rest-lo" />
        <Field label="Rest to (seconds)" value={f.restHi} onChange={set("restHi")} keyboard="number-pad" testID="f-rest-hi" />
        <Note>Leave both blank and Element 26 works the window out from the reps and how hard the set was. Fill them in when the plan says so.</Note>
        <Mini title={f.superset ? "Superset: on" : "Superset: off"} label="Superset with the exercise after this one" selected={f.superset}
          onPress={() => setF((x) => ({ ...x, superset: !x.superset }))} testID="f-ss" />
        <Note>A set of each back to back, and the rest clock only runs after the pair. The exercise below this one in the day becomes the second half.</Note>
        <Field label="Note" value={f.note} onChange={set("note")} placeholder="per dumbbell, tempo, etc." testID="f-note" />
        {err ? <Text style={[TYPE.callout, { color: SEM.bad.ink, marginBottom: SP.sm }]} accessibilityLiveRegion="polite" testID="f-err">{err}</Text> : null}
        <Button title="Save" onPress={save} testID="f-save" />
        {isNew ? null : <Button title="Delete" kind="danger" onPress={onRemove} testID="f-del" />}
        <Button title="Cancel" kind="quiet" onPress={onCancel} testID="f-cancel" />
      </GlassCard>
    </ScrollView>
  );
}
