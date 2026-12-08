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
import { Button, ProgressTrack, Rise } from "../ui/kit";
import { ELEV, GLASS, TYPE, E, ETYPE } from "../ui/theme";
import { DoneCheck, PrimaryButton, StatTriplet } from "../ui/editorial";
import { GlassHead } from "../ui/editorial/GlassHead";
import { finishedHead } from "../ui/editorial/heads";
import { ED } from "../ui/tokens";
import { prLabel } from "../ui/workout/prLabel";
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
  const mins = s.startedAt && s.finishedAt ? Math.round((Number(s.finishedAt) - Number(s.startedAt)) / 60000) : null;
  const d0 = new Date((s.date || "") + "T12:00:00");
  const when = isNaN(d0.getTime()) ? String(s.date || "") : d0.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  const advice = q && Array.isArray(q.advice) ? q.advice.find((a: Any) => a && a.text && !a.na) : null;
  const verdict = advice ? advice.text as string : q ? `${q.total} of ${q.max} points.` : "";
  let at = 0;
  const head = q ? finishedHead(q.grade) : null;
  const sec = (t: string) => <Text accessibilityRole="header" style={[ETYPE.label, { marginBottom: SP.xs }]}>{t}</Text>;
  const rowSt = { paddingVertical: ED.rowPad, borderBottomWidth: ED.hair, borderBottomColor: E.hair } as const;
  return (
    <View style={{ flex: 1, backgroundColor: E.bg }}>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: insets.top + SP.sm, paddingBottom: insets.bottom + SP.xxl }}>
      {/* THE MOMENT: the grade as the one big display word. GLASS SLOT: the shapes lane's render goes behind it (absoluteFill). */}
      <Rise index={at++}>
        <View style={{ paddingHorizontal: ED.gutter, flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", minHeight: 44 }}>
          <Text style={ETYPE.title}>{dayName(state as Any, s.workoutId)}</Text>
          <Text style={ETYPE.meta}>{when}</Text>
        </View>
        {/* the glass head has the grade letter baked in: the live grade is kept (testID, tests) but drawn invisible, never doubled */}
        {q && head ? <GlassHead testID="finished-head" head={head} label={`Workout graded ${q.grade}, ${q.total} of ${q.max}`}>
          <Text testID="grade" maxFontSizeMultiplier={1.3} style={[ETYPE.displayXL, large && { lineHeight: 132, letterSpacing: 0 }, { textTransform: "lowercase" }]}>{q.grade}</Text>
        </GlassHead> : null}
        <View accessible={!(q && head)} accessibilityRole={q && head ? undefined : "header"} accessibilityLabel={q && head ? undefined : q ? `Workout graded ${q.grade}, ${q.total} of ${q.max}` : "Workout saved"}
          style={{ paddingHorizontal: ED.gutter, paddingTop: q && head ? 0 : SP.sm, paddingBottom: SP.md }}>
          {q && !head ? <>
            <View style={{ flexDirection: "row", alignItems: "baseline" }}>
              <Text testID="grade" maxFontSizeMultiplier={1.3} style={[ETYPE.displayXL, large && { lineHeight: 132, letterSpacing: 0 }, { textTransform: "lowercase", color: q.pct != null && q.pct >= 80 ? E.green : E.ink }]}>{q.grade}</Text>
              <Text style={[ETYPE.displayXL, { color: E.ink }]} accessibilityElementsHidden>.</Text>
            </View>
          </> : null}
          {q ? <Text testID="score" style={[ETYPE.callout, { marginTop: SP.xs }]}>{q.total} of {q.max} points</Text> : <Text style={ETYPE.displayM}>saved.</Text>}
          {verdict ? <Text style={[ETYPE.body, { marginTop: SP.md }]}>{verdict}</Text> : null}
        </View>
      </Rise>

      {/* three figures (the grade above already says it aloud); they count up */}
      {q ? (
        <Rise index={at++}>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <StatTriplet items={[
              { value: mins != null && mins > 0 ? mins : "<1", caption: "minutes" },
              { value: setsDone, caption: setsDone === 1 ? "set" : "sets" },
              { value: moved.toLocaleString(), caption: `${unitsOf(state as Any)} lifted` }]} />
          </View>
        </Rise>
      ) : null}

      {prs.length ? (
        <Rise index={at++}>
          <View style={{ marginHorizontal: ED.gutter, marginTop: ED.section - SP.lg }}>
            <RecordBuzz />
            {sec("new bests")}
            {prs.map((r, i) => (
              <View key={i} testID={`record-${i}`} style={[rowSt, { flexDirection: "row", alignItems: "center", gap: SP.md }]} accessible accessibilityLabel={`${prLabel(r.pr)}, ${r.name}, ${r.weight} for ${r.reps}`}>
                <DoneCheck size={24} />
                <View style={{ flex: 1 }}>
                  <Text style={[ETYPE.bodyStrong, { color: E.green }]}>{r.name}</Text>
                  <Text style={ETYPE.label}>{prLabel(r.pr)}</Text>
                </View>
                <Text style={[ETYPE.numXS, { color: E.green }]}>{r.weight} × {r.reps}</Text>
              </View>
            ))}
          </View>
        </Rise>
      ) : null}

      {q && Array.isArray(q.sections) ? (
        <Rise index={at++}>
          <View style={{ marginHorizontal: ED.gutter, marginTop: ED.section - SP.lg }}>
            {sec("the grade, part by part")}
            {q.sections.filter((x: Any) => !x.skipped).map((x: Any) => (
              <View key={x.key} style={rowSt} accessible accessibilityLabel={`${x.label}: ${x.grade}, ${x.pts} of ${x.max}`}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: SP.xs }}>
                  <Text style={ETYPE.body}>{x.label}</Text>
                  <Text style={[ETYPE.bodyStrong, { color: E.ink2 }]}>{x.grade}</Text>
                </View>
                <ProgressTrack value={x.max > 0 ? x.pts / x.max : 0} tone={x.max > 0 && x.pts / x.max >= 0.8 ? "good" : "accent"} height={3} />
              </View>
            ))}
          </View>
        </Rise>
      ) : null}

      {advice ? <Rise index={at++}><View style={{ marginHorizontal: ED.gutter, marginTop: ED.section - SP.lg }}>{sec("what cost the most")}<Text testID="advice" style={ETYPE.body}>{advice.text}</Text></View></Rise> : null}

      {prog.length ? (
        <Rise index={at++}>
          <View style={{ marginHorizontal: ED.gutter, marginTop: ED.section - SP.lg }}>
            {sec("next time")}
            {prog.map((p, i) => (
              <View key={i} testID={`next-${i}`} style={rowSt}
                accessible accessibilityLabel={joinLabel([p.name, p.msg, p.auto && "Written into your plan"], ". ")}>
                <Text style={ETYPE.bodyStrong}>{p.name}</Text>
                <Text style={[ETYPE.callout, p.kind === "up" ? { color: E.green } : null]}>{p.msg}</Text>
                {p.auto ? <Text testID={`next-auto-${i}`} style={[ETYPE.label, { color: E.green }]}>Written into your plan.</Text> : null}
              </View>
            ))}
          </View>
        </Rise>
      ) : null}

      {cuts.length ? (
        <Rise index={at++}>
          <View style={{ marginHorizontal: ED.gutter, marginTop: ED.section - SP.lg }}>
            {sec("loads taken down")}
            {cuts.map((c, i) => <Text key={i} accessible style={[ETYPE.body, rowSt]}>{c.name}: {c.from} → {c.to}{c.say ? `. ${c.say}` : ""}</Text>)}
          </View>
        </Rise>
      ) : null}
      {sync.length ? (
        <Rise index={at++}>
          <View style={{ marginHorizontal: ED.gutter, marginTop: ED.section - SP.lg }}>
            {sec("plan brought up to what you lift")}
            {sync.map((r, i) => <Text key={i} style={[ETYPE.body, rowSt]}>{r.name}: {r.from} → {r.to}</Text>)}
          </View>
        </Rise>
      ) : null}

      {said.length ? <View style={{ marginHorizontal: ED.gutter, marginTop: SP.lg }}>{said.map((x, i) => <Text key={i} testID={`said-${i}`} style={[ETYPE.body, { color: E.green }]}>{x}</Text>)}</View> : null}

      <View style={{ paddingHorizontal: ED.gutter, marginTop: GAP.group }}>
        <PrimaryButton testID="finished-done" title="Done" onPress={close} />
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
