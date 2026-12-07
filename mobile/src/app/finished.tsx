/* THE WORKOUT, GRADED: what the web shows after Finish (its score card, index.html
   openScoreCard), from the same figures. Everything here was worked out once, at finish, by
   the web app's own settleSession() (lib/workout.ts settle) and stored on the session, so
   History shows the same grade later:
   * the grade and score (session.quality), and the first thing that cost points
   * the records set today (set.pr: WEIGHT PR, REP PR, STRENGTH PR)
   * next time, per exercise (session.progression: the web's own words; "written into your
     plan" when progression is on auto and it was)
   * loads taken down (session.loadCuts) and plan figures brought up to what you lift
     (session.planSync), both only on auto.
   Before it, the web's celebration (ui/finish/Celebration.tsx; none with Reduce Motion).
   Over it, the web's yes/no sheet when its code asked about a load that looks wrong
   (askConfirm, lib/workout.ts settle). After it, when the workout closed the cycle (or a
   held review was released), the end-of-cycle review (app/cycle-review.tsx), as the web
   opens it after its score card. */
import { useEffect, useMemo, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createEngine, dayName, type Session } from "@element26/core";
import { unitsOf } from "../lib/workout";
import { Celebration } from "../ui/finish/Celebration";
import { celeContent, type CeleContent } from "../ui/finish/celebration";
import { useApp } from "../state/AppState";
import * as buzz from "../lib/haptics";
import { Button, Chip, GlassCard, ProgressTrack, Stat } from "../ui/kit";
import { Rise } from "../ui/rb1/motion";
import { C, ELEV, GLASS, SEM, TYPE, toneOf, type Tone } from "../ui/theme";
import { announce, focusElement, joinLabel, useLargeText } from "../ui/a11y";

import { BLUR, GAP, GUTTER, R, SP } from "../ui/tokens";
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

export function records(s: Session): { name: string; pr: string; weight: string; reps: string }[] {
  const out: { name: string; pr: string; weight: string; reps: string }[] = [];
  for (const e of (s.entries || []) as Any[]) for (const st of (e.sets || []) as Any[])
    if (st && st.pr) out.push({ name: e.name, pr: String(st.pr), weight: String(st.weight ?? ""), reps: String(st.reps ?? "") });
  return out;
}

/* A record is felt when its card first shows: the rising roll (lib/haptics record), once. */
function RecordBuzz() { useEffect(() => { const t = setTimeout(() => buzz.record(), 400); return () => clearTimeout(t); }, []); return null; }

/* What the celebration says, worked out by the web's own code on the settled state. */
export function celebrationFor(state: Any, s: Any, cycle: boolean): CeleContent | null {
  if (!s) return null;
  try {
    const E = createEngine({});
    const doc = JSON.parse(JSON.stringify(state || {}));
    if (!Array.isArray(doc.sessions)) doc.sessions = [];
    doc.active = null;
    E.setState(doc);
    const mine = doc.sessions.find((x: Any) => x.id === s.id) || s;
    const q = mine.quality || null;
    let head = null; try { head = E.sessionHeadline(mine, q); } catch { head = null; }
    let rotation = 0; try { rotation = Number(E.cycleProgress().total) || 0; } catch { rotation = 0; }
    const d = new Date((mine.date || "") + "T12:00:00");
    return celeContent({
      cycle, dayName: dayName(doc, mine.workoutId), quality: q, head,
      date: isNaN(d.getTime()) ? String(mine.date || "") : d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }),
      volume: E.sessVolume(mine), unit: unitsOf(doc), rotation, color: q && q.pct != null ? E.gradeColor(q.pct) : undefined,
    });
  } catch { return null; }
}

/* THE WEB'S YES/NO SHEET (index.html askConfirm): a title, the reason, two answers.
   Tapping outside it is "no", as on the web. */
export function AskSheet({ title, body, yes, no, onAnswer }: { title: string; body: string; yes: string; no: string; onAnswer: (ok: boolean) => void }) {
  /* the question is read first when the sheet opens */
  const head = useRef<any>(null);
  useEffect(() => focusElement(head.current, 250), []);
  return (
    <Modal transparent animationType="slide" visible onRequestClose={() => onAnswer(false)}>
      <Pressable testID="ask-bg" style={{ flex: 1, backgroundColor: "rgba(0,0,0,.55)", justifyContent: "flex-end" }} onPress={() => onAnswer(false)}
        accessible={false} importantForAccessibility="no">
        {/* the same glass as the kit's sheet: blur, a cool tint, a sheen and a soft rim on top */}
        <Pressable testID="ask-sheet" onPress={() => {}} style={[ask.sheet, { boxShadow: ELEV.sheet }]} accessibilityViewIsModal>
          <BlurView intensity={BLUR.thick} tint="dark" style={StyleSheet.absoluteFill} />
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: GLASS.thick.tint }]} />
          <LinearGradient pointerEvents="none" colors={GLASS.sheen as any} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 0.3 }} style={StyleSheet.absoluteFill} />
          <View style={ask.grab} accessibilityElementsHidden importantForAccessibility="no" />
          <Text testID="ask-title" ref={head} style={[TYPE.headline, { marginBottom: SP.sm }]} accessibilityRole="header">{title}</Text>
          {body ? <Text testID="ask-body" style={[TYPE.callout, { marginBottom: SP.lg }]}>{body}</Text> : null}
          <Button testID="ask-yes" title={yes} onPress={() => onAnswer(true)} />
          <Button testID="ask-no" kind="quiet" title={no} onPress={() => onAnswer(false)} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}
const ask = StyleSheet.create({
  sheet: { overflow: "hidden", borderTopLeftRadius: R.sheetTop, borderTopRightRadius: R.sheetTop, borderCurve: "continuous", borderWidth: StyleSheet.hairlineWidth, borderBottomWidth: 0,
    borderColor: GLASS.thick.border, paddingHorizontal: GUTTER + SP.xs, paddingTop: SP.sm, paddingBottom: SP.xxxl },
  grab: { alignSelf: "center", width: 36, height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,.22)", marginBottom: SP.lg },
});

export default function Finished() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useApp();
  const { state } = app;
  const insets = useSafeAreaInsets();
  const large = useLargeText();
  const s = (state.sessions || []).find((x) => x.id === id) as Any;
  /* only straight after Finish, once */
  const fresh = !!(app.news && app.news.id === id);
  const [celeDone, setCeleDone] = useState(!fresh);
  const cele = useMemo(() => (fresh && s ? celebrationFor(state, s, !!app.news?.cycleFinished) : null), [fresh, s?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [said, setSaid] = useState<string[]>([]);
  const celeUp = !!cele && !celeDone;
  /* the question waits for the celebration, as the grade card does */
  const ask = fresh && !celeUp && app.news ? app.news.asks[0] : null;
  const close = () => {
    const due = app.reviewDue;
    if (due) {
      app.clearReviewDue();
      router.replace({ pathname: "/cycle-review", params: due === "held" ? { held: "1" } : {} });
      return;
    }
    router.back();
  };
  if (!s) {
    return (
      <View style={{ flex: 1, paddingTop: insets.top + 24, paddingHorizontal: SP.lg }}>
        <Text style={TYPE.title}>Saved.</Text>
        <Button title="Done" onPress={close} />
      </View>
    );
  }
  const q = s.quality as Any;
  const prs = records(s);
  const prog = (s.progression || []) as Any[];
  const cuts = ((s.loadCuts || []) as Any[]).filter((c) => c.kind === "apply");
  const sync = (s.planSync || []) as Any[];
  const done = ((s.entries || []) as Any[]).flatMap((e) => ((e.sets || []) as Any[]).filter((x) => x && x.done));
  const setsDone = done.length;
  const moved = Math.round(done.reduce((t, x) => t + (parseFloat(x.weight) || 0) * (parseFloat(x.reps) || 0), 0));
  const d0 = new Date((s.date || "") + "T12:00:00");
  const when = isNaN(d0.getTime()) ? String(s.date || "") : d0.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  const advice = q && Array.isArray(q.advice) ? q.advice.find((a: Any) => a && a.text && !a.na) : null;
  /* the grade's colour: mint for a strong session, the accent for a solid one, amber when points were lost */
  const tone: Tone = q ? (q.pct != null && q.pct >= 80 ? "good" : q.pct != null && q.pct < 60 ? "warn" : "accent") : "neutral";
  const ink = toneOf(tone);
  let at = 0;
  return (
    <View style={{ flex: 1 }}>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: insets.top + SP.lg, paddingBottom: insets.bottom + SP.xxl }}>
      {/* THE MOMENT: the grade, large, lit in its own colour, on a glass panel that lands with the rest */}
      <Rise index={at++}>
        <GlassCard blur={false} tone={tone} pad={SP.xxl} style={{ marginBottom: GAP.group }}>
          <View accessible accessibilityRole="header" accessibilityLabel={q ? `Workout graded ${q.grade}, ${q.total} of ${q.max}` : "Workout saved"}>
            <Text style={[TYPE.callout, { marginBottom: SP.xs }]}>{dayName(state as Any, s.workoutId)} · {when}</Text>
            <Text style={TYPE.caption}>workout done</Text>
            {q ? <>
              <Text testID="grade" maxFontSizeMultiplier={1.3} style={[TYPE.numeral, { fontSize: 96, lineHeight: large ? 116 : 96, letterSpacing: large ? 0 : -5, color: ink.ink, marginTop: SP.sm,
                textShadowColor: ink.glow, textShadowRadius: 28 }]}>{q.grade}</Text>
              <Text testID="score" style={[TYPE.callout, { marginTop: large ? 6 : SP.xs }]}>{q.total} of {q.max} points</Text>
            </> : <Text style={[TYPE.title, { marginTop: SP.sm }]}>Saved.</Text>}
          </View>
        </GlassCard>
      </Rise>

      {/* the four figures, two across (the grade above already says them aloud); they count up */}
      {q ? (
        <Rise index={at++}>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
            style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.md, paddingHorizontal: GUTTER, marginBottom: SP.md }}>
            {[{ n: q.total as number | string, l: `out of ${q.max}`, t: (q.pct != null && q.pct < 60 ? "warn" : "neutral") as Tone },
              { n: setsDone, l: setsDone === 1 ? "set" : "sets", t: "neutral" as Tone },
              { n: moved.toLocaleString(), l: `${unitsOf(state as Any)} moved`, t: "neutral" as Tone },
              { n: prs.length, l: prs.length === 1 ? "record" : "records", t: (prs.length ? "good" : "neutral") as Tone }].map((t, i) => (
              <GlassCard key={i} blur={false} bare tone={t.t === "good" ? "good" : "neutral"} style={{ flexBasis: "47%", flexGrow: 1 }}>
                <Stat value={t.n} label={t.l} size="title" tone={t.t} />
              </GlassCard>))}
          </View>
        </Rise>
      ) : null}

      {advice ? <Rise index={at++}><GlassCard blur={false} tone="warn"><Text style={[TYPE.caption, { marginBottom: SP.sm }]}>what cost the most</Text><Text testID="advice" style={TYPE.body}>{advice.text}</Text></GlassCard></Rise> : null}

      {q && Array.isArray(q.sections) ? (
        <Rise index={at++}>
          <GlassCard blur={false}>
            <Text accessibilityRole="header" style={[TYPE.caption, { marginBottom: SP.sm }]}>the grade, part by part</Text>
            {q.sections.filter((x: Any) => !x.skipped).map((x: Any) => (
              <View key={x.key} style={{ paddingVertical: SP.sm }} accessible accessibilityLabel={`${x.label}: ${x.grade}, ${x.pts} of ${x.max}`}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: SP.xs }}>
                  <Text style={TYPE.body}>{x.label}</Text>
                  <Text style={[TYPE.bodyStrong, { color: C.dim }]}>{x.grade}</Text>
                </View>
                <ProgressTrack value={x.max > 0 ? x.pts / x.max : 0} tone={x.max > 0 && x.pts / x.max >= 0.8 ? "good" : x.max > 0 && x.pts / x.max < 0.6 ? "warn" : "accent"} height={6} />
              </View>
            ))}
          </GlassCard>
        </Rise>
      ) : null}

      {prs.length ? (
        <Rise index={at++}>
          <GlassCard blur={false} tone="warn">
            <RecordBuzz />
            <Text accessibilityRole="header" style={[TYPE.caption, { marginBottom: SP.sm }]}>records today</Text>
            {prs.map((r, i) => (
              <View key={i} testID={`record-${i}`} style={{ paddingVertical: SP.sm }} accessible accessibilityLabel={`${r.pr}, ${r.name}, ${r.weight} for ${r.reps}`}>
                <View style={{ alignSelf: "flex-start", marginBottom: SP.xs }}><Chip tone="warn">{r.pr}</Chip></View>
                <Text style={TYPE.bodyStrong}>{r.name} · {r.weight} × {r.reps}</Text>
              </View>
            ))}
          </GlassCard>
        </Rise>
      ) : null}

      {prog.length ? (
        <Rise index={at++}>
          <GlassCard blur={false}>
            <Text accessibilityRole="header" style={[TYPE.caption, { marginBottom: SP.sm }]}>next time</Text>
            {prog.map((p, i) => (
              <View key={i} testID={`next-${i}`} style={{ paddingVertical: SP.sm, borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderTopColor: GLASS.regular.border }}
                accessible accessibilityLabel={joinLabel([p.name, p.msg, p.auto && "Written into your plan"], ". ")}>
                <Text style={TYPE.bodyStrong}>{p.name}</Text>
                <Text style={[TYPE.callout, p.kind === "up" ? { color: SEM.good.ink } : null]}>{p.msg}</Text>
                {p.auto ? <Text testID={`next-auto-${i}`} style={[TYPE.caption, { color: SEM.good.ink }]}>Written into your plan.</Text> : null}
              </View>
            ))}
          </GlassCard>
        </Rise>
      ) : null}

      {cuts.length ? (
        <Rise index={at++}>
          <GlassCard blur={false}>
            <Text accessibilityRole="header" style={[TYPE.caption, { marginBottom: SP.sm }]}>loads taken down</Text>
            {cuts.map((c, i) => <Text key={i} accessible style={[TYPE.body, { paddingVertical: SP.xs }]}>{c.name}: {c.from} → {c.to}{c.say ? `. ${c.say}` : ""}</Text>)}
          </GlassCard>
        </Rise>
      ) : null}
      {sync.length ? (
        <Rise index={at++}>
          <GlassCard blur={false}>
            <Text accessibilityRole="header" style={[TYPE.caption, { marginBottom: SP.sm }]}>plan brought up to what you lift</Text>
            {sync.map((r, i) => <Text key={i} style={[TYPE.body, { paddingVertical: SP.xs }]}>{r.name}: {r.from} → {r.to}</Text>)}
          </GlassCard>
        </Rise>
      ) : null}

      {said.length ? <GlassCard blur={false} tone="good">{said.map((x, i) => <Text key={i} testID={`said-${i}`} style={[TYPE.body, { color: SEM.good.ink }]}>{x}</Text>)}</GlassCard> : null}

      <View style={{ paddingHorizontal: SP.lg, marginTop: GAP.group }}>
        <Button testID="finished-done" title="Done" onPress={close} />
      </View>
    </ScrollView>
    {ask ? <AskSheet title={ask.title} body={ask.body} yes={ask.yes} no={ask.no} onAnswer={async (ok) => {
      const line = await app.answerAsk(0, ok);
      if (line) { setSaid((x) => [...x, line]); announce(line, { queue: true }); }
    }} /> : null}
    {celeUp ? <Celebration content={cele!} onDone={() => setCeleDone(true)} /> : null}
    </View>
  );
}
