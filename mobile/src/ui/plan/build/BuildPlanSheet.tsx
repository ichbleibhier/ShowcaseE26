/* BUILD A PLAN BY HAND, on the phone (lane PB, owner decision 8: "make a manual one"; no AI).
   Four steps: start (name it, how many days, name the days, or begin from a split's day names),
   lifts (search the library or type a name; sets, rep range and RPE for each; reorder, remove),
   review (the week as it will be, anything wrong said plainly), done (with a way to put the old plan
   back). One cream primary per step. The rules are model.ts; "Use this plan" stores the result
   with AppState.replaceState and writes a row in the plan history that carries the old plan. */
import { useMemo, useRef, useState } from "react";
import { Alert, KeyboardAvoidingView, Modal, Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../../../state/AppState";
import { Field as KitField, PressableScale } from "../../kit";
import { E, ETYPE } from "../../theme";
import { ED, SP } from "../../tokens";
import { announce, joinLabel, useLargeText } from "../../a11y";
import { DisplayWord, DoneCheck, HairlineRow, PrimaryButton, SecondaryButton, SectionLabel, StatTriplet } from "../../editorial";
import { Mini } from "../parts";
import { searchLibrary } from "./library";
import {
  addLift, adoptDraft, blankDraft, dayLabel, draftFromStarter, editLift, MAX_DAYS, MIN_DAYS, minutesOfDay, moveLift, planName,
  removeLift, renameDay, setDays, setsOfDay, setsOfWeek, STARTERS, undoAdopt, validate, type Draft, type Problem,
} from "./model";

type Step = "start" | "lifts" | "review" | "done";
const WHY: Record<string, string> = { name: "Type a name first.", dupe: "That lift is already on this day.", full: "A day holds 12 lifts at most." };

export interface BuildPlanSheetProps {
  visible: boolean;
  onClose: () => void;
  /* called once, after the plan is stored */
  onAdopted?: () => void;
  now?: () => number;
}
export function BuildPlanSheet({ visible, onClose, onAdopted, now = Date.now }: BuildPlanSheetProps) {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const large = useLargeText();
  const [step, setStep] = useState<Step>("start");
  const [draft, setDraft] = useState<Draft>(() => blankDraft(3));
  const [day, setDay] = useState(0);
  const [query, setQuery] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [at, setAt] = useState<number | null>(null);
  const [undone, setUndone] = useState(false);
  const scroll = useRef<any>(null);
  const say = (m: string) => { setMsg(m); if (m) announce(m, { queue: true }); };
  const go = (s: Step) => { setMsg(""); setStep(s); scroll.current?.scrollTo?.({ y: 0, animated: false }); };
  const touched = draft.name.trim() !== "" || draft.days.some((d) => d.name.trim() !== "" || d.lifts.length > 0);
  const problems = useMemo(() => validate(draft), [draft]);

  const reset = () => { setStep("start"); setDraft(blankDraft(3)); setDay(0); setQuery(""); setMsg(""); setAt(null); setUndone(false); };
  const close = () => {
    if (step === "done" || !touched) { onClose(); reset(); return; }
    Alert.alert("Drop this plan?", "What you have built so far is not saved.", [
      { text: "Keep building", style: "cancel" },
      { text: "Drop it", style: "destructive", onPress: () => { onClose(); reset(); } },
    ]);
  };
  const use = async () => {
    if (busy || problems.length) return;
    setBusy(true);
    try {
      let made: { at: number } | null = null;
      await app.replaceState((s) => { const r = adoptDraft(s, draft, now()); made = r ? { at: r.at } : null; return r ? r.state : s; });
      const m = made as { at: number } | null;
      if (!m) { say("That plan could not be saved. Check the problems listed."); return; }
      setAt(m.at); go("done"); announce("Your plan is in place.", { queue: true }); onAdopted?.();
    } finally { setBusy(false); }
  };
  const putBack = async () => {
    if (at == null || busy) return;
    setBusy(true);
    try {
      let ok = false;
      await app.replaceState((s) => { const r = undoAdopt(s, at, now()); ok = r.ok; return r.ok ? r.state : s; });
      setUndone(ok); say(ok ? "Your old plan is back." : "That change has already been put back.");
    } finally { setBusy(false); }
  };

  const head = (word: string, sub: string, label?: string) => (
    <View style={{ paddingHorizontal: ED.gutter, marginBottom: SP.lg }}>
      <DisplayWord word={word} size="m" label={label} testID={`pb-title-${step}`} />
      <Text style={[ETYPE.callout, { marginTop: SP.sm }]}>{sub}</Text>
    </View>
  );
  const stepper = (label: string, v: number, lo: number, hi: number, set: (n: number) => void, id: string) => (
    <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap" }}>
      <Mini title={"−"} label={`Fewer ${label}`} disabled={v <= lo} onPress={() => set(v - 1)} testID={`${id}-less`} />
      <Text style={[ETYPE.numXS, { minWidth: 40, textAlign: "center", marginRight: SP.sm, marginBottom: SP.sm }]} testID={`${id}-n`} accessibilityLabel={`${v} ${label}`}>{v}</Text>
      <Mini title="+" label={`More ${label}`} disabled={v >= hi} onPress={() => set(v + 1)} testID={`${id}-more`} />
    </View>
  );

  /* ---------------------------------------------------------------- start */
  const start = (
    <>
      {head("build.", "Make a plan from nothing. Name the days, add the lifts, set the work. Nothing is saved until the last step.", "Build a plan")}
      <View style={{ paddingHorizontal: ED.gutter }}>
        <KitField label="Plan name" value={draft.name} onChangeText={(v) => setDraft({ ...draft, name: v })} placeholder="My plan" testID="pb-name" returnKeyType="done" />
        <Text style={[ETYPE.label, { marginBottom: SP.sm }]}>Training days a week</Text>
        {stepper("training days", draft.days.length, MIN_DAYS, MAX_DAYS, (n) => { setDraft(setDays(draft, n)); setDay(0); }, "pb-days")}
      </View>
      <SectionLabel>Start from a split's day names</SectionLabel>
      <View style={{ marginHorizontal: ED.gutter }}>
        {STARTERS.map((s, i) => (
          <HairlineRow key={s.id} label={s.name} value={s.tag} sub={s.days.join(" · ")} testID={`pb-starter-${s.id}`} index={i} last={i === STARTERS.length - 1}
            onPress={() => { setDraft({ ...draftFromStarter(s.id), name: draft.name }); setDay(0); say(`${s.name}: ${Math.min(MAX_DAYS, s.days.length)} days named. Add the lifts next.`); }}
            spoken={`${s.name}, ${s.tag}. Days: ${s.days.join(", ")}. Use these day names.`} />
        ))}
      </View>
      <SectionLabel>Name the days</SectionLabel>
      <View style={{ paddingHorizontal: ED.gutter }}>
        {draft.days.map((d, i) => (
          <KitField key={i} label={`Day ${i + 1}`} value={d.name} placeholder={`Day ${i + 1}`} testID={`pb-dayname-${i}`}
            onChangeText={(v) => setDraft(renameDay(draft, i, v))} returnKeyType="done" />
        ))}
        <View style={{ marginTop: SP.lg }}><PrimaryButton title="Add lifts" onPress={() => go("lifts")} testID="pb-next" block /></View>
      </View>
    </>
  );

  /* ---------------------------------------------------------------- lifts */
  const cur = draft.days[Math.min(day, draft.days.length - 1)];
  const di = Math.min(day, draft.days.length - 1);
  const results = useMemo(() => (step === "lifts" ? searchLibrary(query, app.state, 12).filter((r) => !cur.lifts.some((l) => l.name.toLowerCase() === r.name.toLowerCase())) : []), [step, query, app.state, cur]);
  const add = (name: string) => {
    const r = addLift(draft, di, name);
    if (!r.ok) { say(WHY[r.why]); return; }
    setDraft(r.draft); setQuery(""); say(`${name.trim()} added to ${dayLabel(cur, di)}.`);
  };
  const lifts = (
    <>
      {head("lifts.", "Pick a day, then add what you do on it. Search the library, or type any name and add it as it is.", "Add the lifts")}
      <View style={{ paddingHorizontal: ED.gutter, flexDirection: "row", flexWrap: "wrap" }}>
        {draft.days.map((d, i) => (
          <Mini key={i} title={dayLabel(d, i)} selected={i === di} testID={`pb-day-${i}`} onPress={() => { setDay(i); setQuery(""); setMsg(""); }}
            label={`${dayLabel(d, i)}, ${d.lifts.length} ${d.lifts.length === 1 ? "lift" : "lifts"}${i === di ? ", selected" : ""}`} />
        ))}
      </View>
      <SectionLabel right={`${setsOfDay(cur)} sets`}>{dayLabel(cur, di)}</SectionLabel>
      <View style={{ paddingHorizontal: ED.gutter }}>
        {cur.lifts.length === 0 ? <Text style={ETYPE.callout} testID="pb-empty-day">Nothing on {dayLabel(cur, di)} yet. Search below to add the first lift.</Text> : null}
        {cur.lifts.map((l, i) => (
          <View key={l.name} style={{ paddingVertical: SP.md, borderTopWidth: i ? ED.hair : 0, borderTopColor: E.hair }} testID={`pb-lift-${i}`}>
            <Text style={ETYPE.bodyStrong} accessibilityLabel={joinLabel([l.name, `${l.sets} sets of ${l.reps || "no rep range"}`, l.rpe ? `RPE ${l.rpe}` : ""], ". ")}>{l.name}</Text>
            <View style={{ marginTop: SP.sm }}>
              <Text style={[ETYPE.label, { marginBottom: SP.xs }]}>Sets</Text>
              {stepper(`sets of ${l.name}`, l.sets, 1, 10, (n) => setDraft(editLift(draft, di, i, { sets: n })), `pb-sets-${i}`)}
            </View>
            <View style={{ flexDirection: large ? "column" : "row", gap: SP.md }}>
              <KitField style={{ flex: 1 }} label="Rep range" value={l.reps} testID={`pb-reps-${i}`} accessibilityLabel={`Rep range for ${l.name}`} placeholder="8-10"
                onChangeText={(v) => setDraft(editLift(draft, di, i, { reps: v }))} />
              <KitField style={{ flex: 1 }} label="RPE" value={l.rpe} testID={`pb-rpe-${i}`} accessibilityLabel={`RPE for ${l.name}`} placeholder="8" keyboardType="decimal-pad"
                onChangeText={(v) => setDraft(editLift(draft, di, i, { rpe: v }))} />
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
              <Mini title={"↑"} label={`Move ${l.name} up`} disabled={i === 0} testID={`pb-up-${i}`} onPress={() => { setDraft(moveLift(draft, di, i, -1)); say(`${l.name} moved up.`); }} />
              <Mini title={"↓"} label={`Move ${l.name} down`} disabled={i === cur.lifts.length - 1} testID={`pb-down-${i}`} onPress={() => { setDraft(moveLift(draft, di, i, 1)); say(`${l.name} moved down.`); }} />
              <Mini title="Remove" danger label={`Remove ${l.name} from ${dayLabel(cur, di)}`} testID={`pb-remove-${i}`} onPress={() => { setDraft(removeLift(draft, di, i)); say(`${l.name} removed.`); }} />
            </View>
          </View>
        ))}
      </View>
      <SectionLabel>Add a lift</SectionLabel>
      <View style={{ paddingHorizontal: ED.gutter }}>
        <KitField label="Search the library" value={query} onChangeText={setQuery} placeholder="Bench, row, squat, curl" testID="pb-search" returnKeyType="search" autoCorrect={false} />
        {results.map((r, i) => (
          <HairlineRow key={r.name} label={r.name} sub={[r.gear, r.cue].filter(Boolean).join(". ")} testID={`pb-add-${r.name}`} last={i === results.length - 1 && !query.trim()}
            onPress={() => add(r.name)} spoken={`Add ${r.name} to ${dayLabel(cur, di)}. ${[r.gear, r.cue].filter(Boolean).join(". ")}`} feel="select" />
        ))}
        {query.trim() ? (
          <HairlineRow label={`Add "${query.trim()}" as typed`} sub={results.length ? undefined : "Not in the library. You can still use it."} testID="pb-add-typed" last
            onPress={() => add(query)} feel="select" spoken={`Add ${query.trim()} to ${dayLabel(cur, di)} as typed`} />
        ) : null}
        <View style={{ marginTop: SP.xl }}><PrimaryButton title="Review the week" onPress={() => go("review")} testID="pb-review" block /></View>
        <View style={{ marginTop: SP.sm }}><SecondaryButton title="Back" onPress={() => go("start")} testID="pb-back" /></View>
      </View>
    </>
  );

  /* ---------------------------------------------------------------- review */
  const jump = (p: Problem) => { if (p.day != null) setDay(p.day); go("lifts"); };
  const nLifts = draft.days.reduce((t, d) => t + d.lifts.length, 0);
  const review = (
    <>
      {head("week.", `${planName(draft)}. This is the week as it will run. Using it replaces your current schedule and the lifts on every day. Logged workouts are kept.`, "Review the week")}
      <View style={{ paddingHorizontal: ED.gutter }}>
        <StatTriplet testID="pb-stats" items={[{ value: draft.days.length, caption: "days" }, { value: nLifts, caption: nLifts === 1 ? "lift" : "lifts" }, { value: setsOfWeek(draft), caption: "sets a week" }]} />
      </View>
      {problems.length ? (
        <>
          <SectionLabel>{problems.length === 1 ? "One thing to fix" : `${problems.length} things to fix`}</SectionLabel>
          <View style={{ marginHorizontal: ED.gutter }} testID="pb-problems">
            {problems.map((p, i) => (
              <HairlineRow key={i} label={p.msg} testID={`pb-problem-${i}`} sub={p.day != null ? "Tap to go to that day" : undefined} last={i === problems.length - 1}
                onPress={() => jump(p)} spoken={`${p.msg} Double tap to go to that day.`} />
            ))}
          </View>
        </>
      ) : null}
      <SectionLabel>Your week</SectionLabel>
      <View style={{ marginHorizontal: ED.gutter }}>
        {draft.days.map((d, i) => (
          <View key={i} style={{ paddingVertical: SP.md, borderBottomWidth: ED.hair, borderBottomColor: E.hair }} testID={`pb-week-${i}`} accessible
            accessibilityLabel={joinLabel([dayLabel(d, i), `${d.lifts.length} lifts`, `${setsOfDay(d)} sets`, `about ${minutesOfDay(d)} minutes`, d.lifts.map((l) => `${l.name} ${l.sets} by ${l.reps}`).join(", ")], ". ")}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap" }}>
              <Text style={ETYPE.bodyStrong}>{dayLabel(d, i)}</Text>
              <Text style={ETYPE.meta}>{d.lifts.length ? `${setsOfDay(d)} sets · about ${minutesOfDay(d)} min` : "empty"}</Text>
            </View>
            {d.lifts.length === 0 ? <Text style={[ETYPE.callout, { color: E.danger }]}>No lifts yet</Text> : d.lifts.map((l) => (
              <Text key={l.name} style={ETYPE.callout}>{`${l.name}  ${l.sets} × ${l.reps}${l.rpe ? " @ " + l.rpe : ""}`}</Text>
            ))}
          </View>
        ))}
      </View>
      <View style={{ paddingHorizontal: ED.gutter, marginTop: SP.xl }}>
        <PrimaryButton title={busy ? "Saving…" : "Use this plan"} onPress={use} disabled={busy || problems.length > 0} testID="pb-use" block />
        <View style={{ marginTop: SP.sm }}><SecondaryButton title="Keep editing" onPress={() => go("lifts")} testID="pb-edit" /></View>
      </View>
    </>
  );

  /* ---------------------------------------------------------------- done */
  const done = (
    <>
      {head("done.", undone ? "Your old plan is back. The attempt is in What changed your plan." : `${planName(draft)} is your plan now. It starts on day one. The change is in What changed your plan.`, "Plan saved")}
      <View style={{ paddingHorizontal: ED.gutter }}>
        <DoneCheck done={!undone} size={44} label={undone ? "Old plan restored" : "Plan saved"} testID="pb-done-check" />
        <View style={{ marginTop: SP.xl }}><PrimaryButton title="Done" onPress={close} testID="pb-finish" block /></View>
        {!undone ? <View style={{ marginTop: SP.sm }}><SecondaryButton title="Put the old plan back" onPress={putBack} disabled={busy} testID="pb-undo" /></View> : null}
      </View>
    </>
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close} presentationStyle="fullScreen">
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: E.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined} testID="pb-sheet">
        <View style={{ paddingTop: insets.top + SP.sm, paddingHorizontal: ED.gutter, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={ETYPE.meta} accessibilityLiveRegion="polite" testID="pb-step">{step === "done" ? "Saved" : `Step ${["start", "lifts", "review"].indexOf(step) + 1} of 3`}</Text>
          <Mini title="Close" label="Close the plan builder" onPress={close} testID="pb-close" />
        </View>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 48, paddingTop: SP.sm }}>
          {step === "start" ? start : step === "lifts" ? lifts : step === "review" ? review : done}
          {msg ? <Text style={[ETYPE.callout, { marginTop: SP.md, marginHorizontal: ED.gutter, color: E.ink }]} accessibilityLiveRegion="polite" testID="pb-msg">{msg}</Text> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
