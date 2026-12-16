/* FIX THIS SESSION (lane FG): the web's session editor (index.html renderSessEditor) on the phone, kept plain.
   A full-screen sheet over the session page. Numbers are typed straight into the rows and saved when the
   field is left; every change re-grades the session the web's way (./edit.ts). Delete asks first.
   Editorial look: hairline rows, sentence-case labels, one cream button (Done). */
import { useState } from "react";
import { Alert, Modal, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../../state/AppState";
import { unitsOf } from "../../lib/workout";
import { announce } from "../a11y";
import { Button, Toggle } from "../kit";
import { DisplayWord, PrimaryButton, SectionLabel } from "../editorial";
import { Mini } from "../plan/parts";
import { E, ETYPE } from "../theme";
import { ED, HIT, R, SP } from "../tokens";
import {
  addSet, convertPairs, deleteSession, hasPreConvert, lastSetHasNumbers, markNotNormal, moveEntry, moveTo, pairsDue, pairsPlans, removeEntry, removeLastSet,
  setMinutes, setNote, setValue, undoConvertPairs,
  type PairsMode, type PairsPlan, type SetField,
} from "./edit";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const ask = (title: string, body: string, yes: string, no: string) =>
  new Promise<boolean>((res) => Alert.alert(title, body, [{ text: no, style: "cancel", onPress: () => res(false) }, { text: yes, style: "destructive", onPress: () => res(true) }]));
const hm = (ms: number) => { const d = new Date(ms); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };

/* a small number box, saved when it is left */
function Num({ value, onSave, label, testID, wide }: { value: string; onSave: (v: string) => void; label: string; testID: string; wide?: boolean }) {
  return (
    <TextInput testID={testID} accessibilityLabel={label} defaultValue={value} keyboardType="decimal-pad" returnKeyType="done"
      selectTextOnFocus placeholder="–" placeholderTextColor={E.ink3} selectionColor={E.ink2}
      onEndEditing={(e) => onSave(e.nativeEvent.text)} maxFontSizeMultiplier={1.4}
      style={[ETYPE.body, { minHeight: HIT, width: wide ? 84 : 60, paddingHorizontal: SP.xs, borderWidth: ED.hair, borderColor: E.hair,
        borderRadius: R.control, textAlign: "center", color: E.ink, backgroundColor: E.raise }]} />
  );
}

/* one reading of the plain sets as pairs, drawn out row by row exactly as it would be stored, with its own button.
   Neither reading is preselected: only the person who did the session knows which one the rows were. */
function PlanCard({ plan, ei, mode, onUse }: { plan: PairsPlan; ei: number; mode: PairsMode; onUse: () => void }) {
  const head = mode === "both" ? "Each row was both arms" : "The rows alternated arms, starting on the " + (plan.startSide === "L" ? "left" : "right");
  const sub = mode === "both" ? plan.wasSets + " rows become " + plan.nowSets + " pairs, each row's numbers on both sides."
    : plan.wasSets + " rows become " + plan.nowSets + " pair" + (plan.nowSets === 1 ? "" : "s") + ".";
  const cell = (v: string | null) => (v ? v : "\u2014");
  return (
    <View testID={`se-conv-${mode}-${ei}`} style={{ marginTop: SP.md }}>
      <Text style={ETYPE.bodyStrong}>{head}</Text>
      <Text style={[ETYPE.callout, { marginTop: SP.xs }]}>{sub}</Text>
      <View style={{ flexDirection: "row", marginTop: SP.sm }}>
        {["pair", "left", "right", "from"].map((h) => <Text key={h} style={[ETYPE.meta, { flex: 1, textAlign: "center" }]}>{h}</Text>)}
      </View>
      {plan.rows.map((r: { pair: number; from: number[]; L: string | null; R: string | null }) => (
        <View key={r.pair} style={{ flexDirection: "row", alignItems: "center", paddingVertical: SP.xs, borderTopWidth: ED.hair, borderTopColor: E.hair }}>
          <Text style={[ETYPE.body, { flex: 1, textAlign: "center" }]}>{r.pair}</Text>
          <Text style={[ETYPE.body, { flex: 1, textAlign: "center" }]}>{cell(r.L)}</Text>
          <Text style={[ETYPE.body, { flex: 1, textAlign: "center" }]}>{cell(r.R)}</Text>
          <Text style={[ETYPE.label, { flex: 1, textAlign: "center" }]}>{"set " + r.from.join(" + ")}</Text>
        </View>
      ))}
      {plan.notes.length ? <Text style={[ETYPE.callout, { marginTop: SP.xs }]}>{plan.notes.join(" ")}</Text> : null}
      <View style={{ marginTop: SP.sm }}>
        <Button testID={`se-conv-use-${mode}-${ei}`} title={mode === "both" ? "Use this: each row was both arms" : "Use this: rows alternated arms"} onPress={onUse} />
      </View>
    </View>
  );
}

export function SessionEditor({ id, visible, onClose, onDeleted, now = Date.now }:
  { id: string; visible: boolean; onClose: () => void; onDeleted: () => void; now?: () => number }) {
  const { state, replaceState } = useApp();
  const insets = useSafeAreaInsets();
  const [msg, setMsg] = useState("");
  const [conv, setConv] = useState<number | null>(null);   // which exercise has the conversion plan open
  const [startSide, setStartSide] = useState<"L" | "R">("L");
  const s = (state.sessions || []).find((x) => x.id === id) as Any;
  const unit = unitsOf(state);
  /* every write: the function on the live state, then a word for VoiceOver and the line at the foot */
  const write = (fn: (st: Any) => Any, say?: string) => {
    void replaceState((st) => fn(st) || st);
    if (say) { setMsg(say); announce(say, { queue: true }); }
  };
  if (!visible) return null;
  const k = String(s ? s.edited || s.finishedAt || 0 : 0);   // fields redraw with what was saved
  const entries: Any[] = (s && s.entries) || [];
  const setRow = (en: Any, ei: number, si: number) => {
    const set = en.sets[si] || {};
    const sides: ("L" | "R")[] = set.sides && (set.sides.L || set.sides.R) ? (["L", "R"] as const).filter((sd) => set.sides[sd]) : [];
    const box = (field: SetField, side?: "L" | "R") => {
      const t = side ? set.sides[side] : set;
      const what = field === "weight" ? unit : "reps";
      return <Num key={field + (side || "")} testID={`se-${ei}-${si}-${side || ""}${field}`} value={String(t[field] ?? "")} wide={field === "weight"}
        label={`${en.name}, set ${si + 1}${side ? (side === "L" ? ", left" : ", right") : ""}, ${what}`}
        onSave={(v) => write((st) => setValue(st, now(), id, ei, si, field, v, side), "Saved, session re-graded")} />;
    };
    const line = (side?: "L" | "R") => (
      <View key={side || "both"} style={{ flexDirection: "row", alignItems: "center", gap: SP.sm, marginTop: SP.xs }}>
        <Text numberOfLines={1} style={[ETYPE.meta, { width: 48 }]}>{side ? (side === "L" ? "Left" : "Right") : "Set " + (si + 1)}</Text>
        {box("weight", side)}<Text style={ETYPE.label}>{unit}</Text>
        {box("reps", side)}<Text style={ETYPE.label}>reps</Text>
      </View>
    );
    return (
      <View key={si} style={{ paddingVertical: SP.sm, borderTopWidth: ED.hair, borderTopColor: E.hair }}>
        {sides.length ? <><Text style={ETYPE.meta}>{"Set " + (si + 1)}</Text>{sides.map((sd) => line(sd))}</> : line()}
      </View>
    );
  };
  return (
    <Modal visible animationType="slide" onRequestClose={onClose} presentationStyle="fullScreen">
      <View style={{ flex: 1, backgroundColor: E.bg }} testID="se-sheet">
        <View style={{ paddingTop: insets.top + SP.sm, paddingHorizontal: ED.gutter, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={ETYPE.meta}>Fix this session</Text>
          <Mini title="Close" label="Close the editor" onPress={onClose} testID="se-close" />
        </View>
        {!s ? <Text style={[ETYPE.body, { margin: ED.gutter }]} testID="se-missing">That session is not in your history any more.</Text> : (
        <ScrollView key={k} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 48 }}>
          <View style={{ marginHorizontal: ED.gutter, marginTop: SP.lg }}>
            <DisplayWord word="fix" size="m" />
            <Text style={[ETYPE.callout, { marginTop: SP.sm }]}>Type over anything that is wrong. It saves when you leave the box, and the grade and your records are worked out again.</Text>
          </View>

          <View style={{ marginHorizontal: ED.gutter }}>
            <SectionLabel style={{ marginHorizontal: 0 }}>When</SectionLabel>
            <View style={{ flexDirection: "row", gap: SP.sm, alignItems: "center", flexWrap: "wrap" }}>
              <TextInput testID="se-date" accessibilityLabel="Date, year month day" defaultValue={s.date || ""} maxLength={10} placeholder="2026-12-01"
                placeholderTextColor={E.ink3} onEndEditing={(e) => { const v = e.nativeEvent.text.trim(); if (v !== s.date) write((st) => moveTo(st, now(), id, v, hm(s.startedAt || now())), "Moved to " + v); }}
                style={[ETYPE.body, { minHeight: HIT, width: 124, paddingHorizontal: SP.sm, borderWidth: ED.hair, borderColor: E.hair, borderRadius: R.control, color: E.ink, backgroundColor: E.raise }]} />
              <TextInput testID="se-time" accessibilityLabel="Start time, hours and minutes" defaultValue={hm(s.startedAt || now())} maxLength={5}
                placeholderTextColor={E.ink3} onEndEditing={(e) => write((st) => moveTo(st, now(), id, s.date, e.nativeEvent.text.trim()), "Start time saved")}
                style={[ETYPE.body, { minHeight: HIT, width: 72, paddingHorizontal: SP.sm, borderWidth: ED.hair, borderColor: E.hair, borderRadius: R.control, color: E.ink, backgroundColor: E.raise, textAlign: "center" }]} />
              <Num testID="se-mins" label="How long it took, in minutes" value={s.finishedAt && s.startedAt ? String(Math.max(1, Math.round((s.finishedAt - s.startedAt) / 60000))) : ""}
                onSave={(v) => write((st) => setMinutes(st, now(), id, parseInt(v, 10)), "Length saved")} />
              <Text style={ETYPE.label}>minutes</Text>
            </View>
            <SectionLabel style={{ marginHorizontal: 0, marginTop: SP.xl }}>Note</SectionLabel>
            <TextInput testID="se-note" accessibilityLabel="Session note" defaultValue={s.note || ""} placeholder="Optional" placeholderTextColor={E.ink3} multiline
              onEndEditing={(e) => write((st) => setNote(st, now(), id, e.nativeEvent.text))}
              style={[ETYPE.body, { minHeight: HIT, padding: SP.sm, borderWidth: ED.hair, borderColor: E.hair, borderRadius: R.control, color: E.ink, backgroundColor: E.raise }]} />
          </View>

          {entries.length ? entries.map((en, ei) => (
            <View key={ei} testID={`se-entry-${ei}`} style={{ marginHorizontal: ED.gutter, marginTop: SP.xxl }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: SP.sm }}>
                <Text style={[ETYPE.title, { flex: 1 }]} accessibilityRole="header">{en.name}</Text>
                <Mini title="↑" label={"Move " + en.name + " up"} disabled={ei === 0} onPress={() => write((st) => moveEntry(st, now(), id, ei, -1), en.name + " moved up")} testID={`se-up-${ei}`} />
                <Mini title="↓" label={"Move " + en.name + " down"} disabled={ei === entries.length - 1} onPress={() => write((st) => moveEntry(st, now(), id, ei, 1), en.name + " moved down")} testID={`se-down-${ei}`} />
              </View>
              {pairsDue(state, id, ei) ? (
                <View testID={`se-convdue-${ei}`} style={{ marginTop: SP.sm, paddingTop: SP.sm, borderTopWidth: ED.hair, borderTopColor: E.hair }}>
                  <Text style={ETYPE.callout}>This is a one-limb movement, and these are plain sets. Only you know which of two things those rows mean.</Text>
                  {conv === ei ? (() => {
                    const pl = pairsPlans(state, id, ei, startSide);
                    if (!pl) return null;
                    const use = (mode: PairsMode) => {
                      const r = convertPairs(state, now(), id, ei, mode, startSide);
                      if (!r) return;
                      write(() => r.state, r.wasSets + " sets became " + r.nowSets + " pair" + (r.nowSets === 1 ? "" : "s") + ". Undo is on the exercise");
                      setConv(null);
                    };
                    return (
                      <View>
                        <Text style={[ETYPE.callout, { marginTop: SP.sm }]}>Both readings are below, as they would be stored. Nothing changes until you choose one, and it can be undone afterwards.</Text>
                        <PlanCard plan={pl.alt} ei={ei} mode="alt" onUse={() => use("alt")} />
                        <View style={{ marginTop: SP.sm }}>
                          <Mini testID={`se-conv-flip-${ei}`} title={"Actually it started on the " + (startSide === "L" ? "right" : "left")} onPress={() => setStartSide(startSide === "L" ? "R" : "L")} />
                        </View>
                        <PlanCard plan={pl.both} ei={ei} mode="both" onUse={() => use("both")} />
                        <View style={{ marginTop: SP.sm }}>
                          <Mini testID={`se-conv-leave-${ei}`} title="Leave them as they are" onPress={() => setConv(null)} />
                        </View>
                      </View>
                    );
                  })() : (
                    <View style={{ marginTop: SP.sm }}>
                      <Mini testID={`se-conv-open-${ei}`} title="Turn these into L/R pairs…" onPress={() => setConv(ei)} />
                    </View>
                  )}
                </View>
              ) : null}
              {hasPreConvert(state, id, ei) ? (
                <View style={{ marginTop: SP.sm }}>
                  <Mini testID={`se-unconv-${ei}`} title="Undo the L/R conversion" onPress={async () => {
                    if (!(await ask("Undo the conversion?", "These sets go back exactly as they were before.", "Put them back", "Leave as is"))) return;
                    write((st) => undoConvertPairs(st, now(), id, ei), "Back to how they were");
                  }} />
                </View>
              ) : null}
              <View style={{ marginTop: SP.sm }}>{(en.sets || []).map((_: Any, si: number) => setRow(en, ei, si))}</View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: SP.sm }}>
                <Mini testID={`se-addset-${ei}`} title="Add a set" onPress={() => write((st) => addSet(st, now(), id, ei), "Set added")} />
                {(en.sets || []).length ? <Mini testID={`se-rmset-${ei}`} title="Remove last set" onPress={async () => {
                  if (lastSetHasNumbers(state, id, ei) && !(await ask("Remove the last set?", "It has numbers in it.", "Remove set", "Keep it"))) return;
                  write((st) => removeLastSet(st, now(), id, ei), "Last set removed");
                }} /> : null}
                <Mini testID={`se-rmex-${ei}`} danger title="Remove exercise" label={"Remove " + en.name} onPress={async () => {
                  if (!(await ask("Remove this exercise from the session?", "Its sets leave this session's log.", "Remove exercise", "Keep it"))) return;
                  write((st) => removeEntry(st, now(), id, ei), en.name + " removed");
                }} />
              </View>
            </View>
          )) : <Text style={[ETYPE.callout, { margin: ED.gutter }]} testID="se-empty">Nothing was logged in this one. You can delete it below.</Text>}

          <View style={{ marginHorizontal: ED.gutter, marginTop: SP.xxl, paddingTop: SP.lg, borderTopWidth: ED.hair, borderTopColor: E.hair }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: SP.md }}>
              <Text style={[ETYPE.bodyStrong, { flex: 1 }]}>Not a normal day</Text>
              <Toggle testID="se-notnormal" label="Not a normal day" value={!!s.notRepresentative}
                onValueChange={(v) => { const r = markNotNormal(state, now(), id, v); if (r) write((st) => (markNotNormal(st, now(), id, v) || { state: st }).state, r.say); }} />
            </View>
            <Text style={[ETYPE.callout, { marginTop: SP.xs }]}>{s.notRepresentative
              ? "This session stays in your history. The app will not decide any progression, stall, rest or volume change from it."
              : "Injury, illness, or anything that makes this session a poor guide to your training. It stays in your history either way."}</Text>
          </View>

          <View style={{ marginHorizontal: ED.gutter, marginTop: SP.xxl }}>
            <PrimaryButton testID="se-done" title="Done" block onPress={onClose} />
            <View style={{ marginTop: SP.sm }}>
              <Button testID="se-delete" kind="danger" title="Delete session" onPress={async () => {
                if (!(await ask("Delete this session?", "It leaves your history, and your grades, records and Body map are worked out again without it. This can't be undone.", "Delete session", "Keep it"))) return;
                write((st) => deleteSession(st, now(), id), "Session deleted");
                onDeleted();
              }} />
            </View>
          </View>
          {msg ? <Text testID="se-msg" accessibilityLiveRegion="polite" style={[ETYPE.callout, { marginHorizontal: ED.gutter, marginTop: SP.lg, color: E.ink }]}>{msg}</Text> : null}
        </ScrollView>)}
      </View>
    </Modal>
  );
}
