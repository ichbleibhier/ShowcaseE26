/* "BUILD ME A PLAN" ON THE PHONE (lane G): the web's builder page (index.html openBuildPage,
   buildStepHTML, buildPreviewHTML, bindBuildPage). Eight questions, each with Back, Next and
   a Skip that keeps whatever is selected (as the web's does), then the preview: the days and
   what is in them, the sets a week against the targets, the question a tight time budget
   raises, what the builder did, "Change answers" and "Use this plan". The plan is the
   engine's (flow.ts); this file draws it. Words are the web's (onboardparity checks the
   titles, explanations and skip lines below against index.html). */
import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { State } from "@element26/core";
import { Button, GlassCard as Card, PressableScale, ProgressTrack } from "../kit";
import { ACCENT, C, ELEV, FONT, GLASS, SEM, T, TYPE } from "../theme";
import { announce, joinLabel, useFocusOnChange } from "../a11y";
import {
  build, choiceWords, choose, dayMinutesOf, freshAnswers, pick, QUESTIONS, summary, unitsOf, volumeRows, withBodyweight, WORDS,
  workState, type Answers, type Choice, type Preview, type Question,
} from "./flow";

import { DANGER_INK, FS, GAP, HIT, R, SP } from "../tokens";
/* index.html buildStepHTML: each question's title, explanation and skip line. */
const STEP: Record<Question, { head: string; sub: string; skip: string }> = {
  goal: { head: "What are you training for?",
    sub: "This sets the volume targets your plan is written against. It does not change how hard you work or what the movements are.",
    skip: "Skip: build it for muscle" },
  eat: { head: "And what are you eating for?",
    sub: "Element 26 does not count calories. It asks so the bodyweight trend on the Body tab can tell you whether what you are doing is working. Without this, the chart is a line with no opinion.",
    skip: "Skip: I'm not tracking that" },
  age: { head: "How long have you been training?",
    sub: "How long you have trained, not how long you have used this app. It decides how much work the plan starts with, which is the one number a beginner and an advanced lifter should not share.",
    skip: "Skip: assume a couple of years" },
  days: { head: "How many days a week can you train?",
    sub: "Honestly, rather than at your best. A plan built for four days and run on two is worse than a plan built for two.",
    skip: "Skip: four days" },
  minutes: { head: "How long is a session?",
    sub: "Door to door, minus the walk. The plan is fitted to this: movements get paired before anything is cut, and nothing is cut below the minimum a muscle needs.",
    skip: "Skip: an hour" },
  gear: { head: "What can you train with?",
    sub: "Every movement in the plan comes from what you pick here. Nothing is prescribed that you cannot do.",
    skip: "Skip: a full gym" },
  focus: { head: "Anything you want to push, or protect?",
    sub: "Up to two muscles get more work than the rest. Anything you tell the app to protect loses the movements that tend to provoke it, and the volume is made up elsewhere.",
    skip: "Skip: train everything evenly" },
  you: { head: "Starting loads, if you want them",
    sub: "Only used to put a first weight on each movement, which the app corrects within two or three sessions anyway. Skip it and every movement starts with a feeler set instead.",
    skip: "Skip: use feeler sets" },
};
const PROTECT_Q = "Anywhere that needs keeping clear?";
const SEX_NOTE = "Upper-body strength differs enough between men and women that one table would be wrong for half of everybody. Skipping takes the lower figure.";

type Opt = { key: keyof Answers; value: string | number; title: string; sub: string; on: boolean; multi?: boolean };
function optionsFor(q: Question, a: Answers): Opt[] {
  if (q === "goal") return WORDS.goals.map((g) => ({ key: "goal", value: g.id, title: g.name, sub: g.sub, on: a.goal === g.id }));
  if (q === "eat") return WORDS.eat.map((g) => ({ key: "eat", value: g.id, title: g.name, sub: g.sub, on: a.eat === g.id }));
  if (q === "age") return WORDS.age.map((g) => ({ key: "trainingWeeks", value: g.w, title: g.name, sub: g.sub, on: a.trainingWeeks === g.w }));
  if (q === "days") return WORDS.days.map((g) => ({ key: "days", value: g.n, title: g.name, sub: g.sub, on: a.days === g.n }));
  if (q === "minutes") return WORDS.minutes.map((g) => ({ key: "minutes", value: g.n, title: g.name, sub: g.sub, on: a.minutes === g.n }));
  if (q === "gear") return WORDS.gear.map((g) => ({ key: "gear", value: g.id, title: g.name, sub: g.sub, on: a.gear === g.id }));
  if (q === "focus") return WORDS.focus.map((g) => {
    const on = a.priority.indexOf(g.id) > -1;
    return { key: "priority" as const, value: g.id, title: g.name, sub: on ? "Chosen" : "", on, multi: true };
  });
  return WORDS.sexes.map((g) => ({ key: "sex", value: g.id, title: g.name, sub: "", on: a.sex === g.id }));
}
const protectOpts = (a: Answers): Opt[] => WORDS.protect.map((g) =>
  ({ key: "protect", value: g.id, title: g.name, sub: "", on: a.protect.indexOf(g.id) > -1, multi: true }));

/* One option row, the web's .ob-opt: a radio in a single-answer question, a checkbox where
   several can be on. One VoiceOver element: "Build muscle, Get bigger...". */
function Option({ o, onPress }: { o: Opt; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} accessibilityRole={o.multi ? "checkbox" : "radio"} feel="select"
      accessibilityState={o.multi ? { checked: o.on } : { selected: o.on }} accessibilityLabel={joinLabel([o.title, o.sub])}
      testID={`opt-${String(o.key)}-${o.value}`} style={{ marginBottom: SP.sm }}
      contentStyle={[s.opt, o.on && s.optOn]}>
      <View style={{ flex: 1 }}>
        <Text style={TYPE.bodyStrong}>{o.title}</Text>
        {o.sub ? <Text style={[TYPE.caption, { marginTop: 2 }]}>{o.sub}</Text> : null}
      </View>
      <View style={[s.tickDisc, o.on && s.tickDiscOn]} importantForAccessibility="no" accessibilityElementsHidden>
        <Text style={[s.tick, o.on && s.tickOn]}>{o.on ? "✓" : ""}</Text>
      </View>
    </PressableScale>
  );
}
function LinkButton({ title, onPress, testID }: { title: string; onPress: () => void; testID?: string }) {
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" testID={testID} hitSlop={10} style={{ alignSelf: "center" }} contentStyle={{ minHeight: HIT, justifyContent: "center", paddingHorizontal: SP.lg }}>
      <Text style={[TYPE.callout, { color: C.dim }]}>{title}</Text>
    </PressableScale>
  );
}

export interface BuilderProps {
  state: State;
  now: () => number;
  /* the ✕: back to where the builder was opened from */
  onClose: () => void;
  /* "Use this plan" */
  onAdopt: (p: Preview) => Promise<void> | void;
}
export function Builder({ state, now, onClose, onAdopt }: BuilderProps) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [a, setA] = useState<Answers>(freshAnswers);
  const [bw, setBw] = useState("");
  const [said, setSaid] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const scroll = useRef<any>(null);
  const units = unitsOf(state);
  const n = QUESTIONS.length;
  const q = step < n ? QUESTIONS[step] : null;
  const head = useFocusOnChange(step);
  useEffect(() => { scroll.current?.scrollTo?.({ y: 0, animated: false }); }, [step]);
  useEffect(() => { if (said) announce(said, { priority: "high" }); }, [said]);

  const tap = (o: Opt) => {
    const r = pick(a, o.key, o.value);
    setA(r.answers); setSaid(r.said || "");
  };
  /* Next and Back read the bodyweight box; Skip does not (index.html bindBuildPage). Past the
     last question the plan is built, and its question starts again. */
  const go = (how: "next" | "skip" | "back") => {
    let ans = a;
    if (how !== "skip" && q === "you") { ans = withBodyweight(a, bw); setA(ans); }
    setSaid("");
    const to = how === "back" ? Math.max(0, step - 1) : step + 1;
    /* the state the builds run on: the stored one, with the web's starter programme if the
       phone has none (flow.ts workState); a build's trace is carried to the next build */
    if (to >= n) setPreview(build(preview ? preview.work : workState(state, now()), ans, now()));
    moveTo(to, ans);
  };
  /* the box shows the answer as it stands when its question comes back (the web redraws it
     from the answers); typing is kept until Next or Back reads it */
  const moveTo = (to: number, ans: Answers) => {
    if (QUESTIONS[to] === "you") setBw(ans.bodyweight == null ? "" : String(ans.bodyweight));
    setStep(to);
  };
  const pickChoice = (v: Choice) => { if (preview) setPreview(choose(preview, a, v, now())); };

  let body: ReactNode;
  if (q) {
    const st = STEP[q];
    body = <>
      <ProgressTrack value={(step + 1) / n} height={6} />
      <Text style={[TYPE.caption, { marginTop: SP.sm }]} accessibilityLabel={`Question ${step + 1} of ${n}`}>{`Question ${step + 1} of ${n}`}</Text>
      <Text ref={head} accessibilityRole="header" style={[TYPE.title, { marginTop: SP.lg, marginBottom: SP.sm }]}>{st.head}</Text>
      <Text style={[TYPE.callout, { marginBottom: SP.xl }]}>{st.sub}</Text>
      {q === "you" ? <>
        <Text style={[T.small, { marginBottom: SP.sm }]} importantForAccessibility="no">{`Bodyweight (${units})`}</Text>
        <TextInput testID="bld-bw" style={s.input} value={bw} onChangeText={setBw} keyboardType="decimal-pad" placeholder="optional"
          placeholderTextColor={C.faint} accessibilityLabel={`Bodyweight in ${units === "kg" ? "kilos" : "pounds"}, optional`} />
        <Text style={[T.small, { marginVertical: SP.md }]}>{SEX_NOTE}</Text>
      </> : null}
      {optionsFor(q, a).map((o) => <Option key={String(o.value)} o={o} onPress={() => tap(o)} />)}
      {q === "focus" ? <>
        <Text style={[T.small, { marginTop: SP.lg, marginBottom: SP.sm }]}>{PROTECT_Q}</Text>
        {protectOpts(a).map((o) => <Option key={String(o.value)} o={o} onPress={() => tap(o)} />)}
      </> : null}
      {said ? <Text accessibilityRole="alert" style={[T.body, { color: C.warn, marginTop: SP.md }]}>{said}</Text> : null}
      <View style={s.foot}>
        {step > 0 ? <View style={{ flex: 1 }}><Button kind="quiet" title="Back" onPress={() => go("back")} testID="bld-back" /></View> : <View style={{ flex: 1 }} />}
        <View style={{ flex: 1 }}><Button title={q === "you" ? "Build it" : "Next"} onPress={() => go("next")} testID="bld-next" /></View>
      </View>
      <LinkButton title={st.skip} onPress={() => go("skip")} testID="bld-skip" />
    </>;
  } else if (preview) {
    body = <PreviewView p={preview} head={head} busy={busy} onChoice={pickChoice}
      onBack={() => moveTo(n - 1, a)}
      onAdopt={async () => { setBusy(true); try { await onAdopt(preview); } finally { setBusy(false); } }} />;
  }
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView ref={scroll} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 40, paddingHorizontal: SP.lg }}
        keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
          <PressableScale onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" testID="bld-close" hitSlop={10}
            contentStyle={{ width: HIT, height: HIT, borderRadius: R.pill, alignItems: "center", justifyContent: "center", backgroundColor: GLASS.thin.tint, borderWidth: StyleSheet.hairlineWidth, borderColor: GLASS.regular.border }}>
            <Text style={[TYPE.bodyStrong, { color: C.dim }]}>✕</Text>
          </PressableScale>
        </View>
        {body}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* index.html buildPreviewHTML */
function PreviewView({ p, head, busy, onChoice, onBack, onAdopt }: {
  p: Preview; head: Ref<any>; busy: boolean;
  onChoice: (v: Choice) => void; onBack: () => void; onAdopt: () => void;
}) {
  const sum = summary(p);
  const ch = choiceWords(p);
  return <>
    <Text ref={head} accessibilityRole="header" style={[TYPE.title, { marginBottom: SP.sm }]}>{sum.title}</Text>
    <Text style={[T.body, { color: C.dim, marginBottom: SP.md }]}>Built from your answers, against the same volume targets the Body tab measures you by. Nothing is saved until you say so.</Text>
    <Text style={[TYPE.bodyStrong, { color: sum.fails.length ? SEM.bad.ink : SEM.good.ink, marginBottom: SP.xs }]}>
      {sum.fails.length ? `${sum.fails.length} problem${sum.fails.length === 1 ? "" : "s"}` : "No problems found"}
      {sum.warns ? <Text style={[T.body, { color: C.dim, fontWeight: "400" }]}>{`  ${sum.warns} note${sum.warns === 1 ? "" : "s"}`}</Text> : null}
    </Text>
    {sum.fails.map((f: any, i: number) => <Text key={i} style={[T.body, { color: DANGER_INK, marginBottom: SP.xs }]}>{`${f.k}: ${f.msg}`}</Text>)}
    {p.built.split.days.map((d: any) => {
      const m = dayMinutesOf(p, d.id);
      const list: any[] = p.built.program[d.id] || [];
      return (
        <Card key={d.id} style={{ marginHorizontal: 0, marginTop: SP.md }}>
          <View accessible accessibilityRole="header" accessibilityLabel={joinLabel([d.name, `${m.sets} sets`, m.mins == null ? null : `${m.mins} minutes`])}
            style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: SP.sm }}>
            <Text style={TYPE.bodyStrong}>{d.name}</Text>
            <Text style={[T.small]}>{`${m.sets} sets · ${m.mins} min`}</Text>
          </View>
          {list.map((e, i) => (
            <View key={i} accessible accessibilityLabel={joinLabel([e.name, e.superset ? "paired" : null, `${e.sets} sets of ${e.reps} reps`])}
              style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: SP.xs }}>
              <Text style={[T.body, { flex: 1 }]}>{e.name}{e.superset ? <Text style={T.small}>  paired</Text> : null}</Text>
              <Text style={[T.body, { color: C.dim }]}>{`${e.sets} × ${e.reps}`}</Text>
            </View>
          ))}
        </Card>
      );
    })}
    <Text accessibilityRole="header" style={[T.label, { marginTop: SP.lg, marginBottom: SP.sm }]}>Sets a week, against your targets</Text>
    {volumeRows(p).map((v) => (
      <View key={v.id} accessible accessibilityLabel={joinLabel([v.name, v.priority ? "priority" : null, `${v.now} sets a week, target ${v.low} to ${v.high}`])}
        style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: SP.xs }}>
        <Text style={[T.body, v.under && { color: C.warn }, v.over && { color: DANGER_INK }]}>{v.name}{v.priority ? <Text style={T.small}>  priority</Text> : null}</Text>
        <Text style={[T.body, { color: C.dim }]}>{`${v.now} `}<Text style={T.small}>{`of ${v.low}–${v.high}`}</Text></Text>
      </View>
    ))}
    {ch ? <View style={{ marginTop: SP.lg }}>
      <Text accessibilityRole="header" style={[T.label, { marginBottom: SP.sm }]}>{ch.head}</Text>
      {ch.priority ? <Text style={[T.body, { marginBottom: SP.sm }]}>{ch.priority}</Text> : null}
      <Text style={[T.body, { marginBottom: SP.sm }]}>{ch.lead}{ch.need ? " " + ch.need : ""}</Text>
      {ch.options.map((o) => <Option key={o.v} o={{ key: "goal", value: o.v, title: o.title, sub: o.sub, on: p.choice === o.v }} onPress={() => onChoice(o.v)} />)}
    </View> : null}
    {sum.notes.length ? <View style={{ marginTop: SP.lg }}>
      <Text accessibilityRole="header" style={[T.label, { marginBottom: SP.sm }]}>What it did</Text>
      {sum.notes.map((t, i) => <Text key={i} style={[T.small, { marginBottom: SP.sm }]}>{t}</Text>)}
    </View> : null}
    <View style={s.foot}>
      <View style={{ flex: 1 }}><Button kind="quiet" title="Change answers" onPress={onBack} testID="bld-change" /></View>
      <View style={{ flex: 1 }}><Button title={busy ? "Saving…" : "Use this plan"} disabled={busy} onPress={onAdopt} testID="bld-adopt" /></View>
    </View>
  </>;
}

const s = StyleSheet.create({
  opt: { flexDirection: "row", alignItems: "center", gap: SP.md, backgroundColor: GLASS.regular.tint, borderRadius: R.inner, borderCurve: "continuous", borderWidth: 1, borderColor: GLASS.regular.border,
    paddingVertical: SP.md, paddingHorizontal: SP.lg, minHeight: 56 },
  optOn: { borderColor: ACCENT.line, backgroundColor: ACCENT.soft, boxShadow: ELEV.glow("rgba(124,147,255,.22)") },
  tickDisc: { width: 28, height: 28, borderRadius: R.pill, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: GLASS.regular.border },
  tickDiscOn: { backgroundColor: C.text, borderColor: C.text },
  tick: { textAlign: "center", fontFamily: FONT, fontSize: FS.meta, fontWeight: "700", color: C.faint },
  tickOn: { color: C.bg },
  input: { fontFamily: FONT, fontSize: FS.strong, color: C.text, backgroundColor: GLASS.thin.tint, borderRadius: R.inner, borderCurve: "continuous", paddingHorizontal: SP.lg, minHeight: 52, borderWidth: 1, borderColor: GLASS.regular.border },
  foot: { flexDirection: "row", gap: SP.md, marginTop: SP.lg },
});
