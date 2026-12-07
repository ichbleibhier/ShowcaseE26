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
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createEngine, dayName, type Session } from "@element26/core";
import { unitsOf } from "../lib/workout";
import { Celebration } from "../ui/finish/Celebration";
import { celeContent, type CeleContent } from "../ui/finish/celebration";
import { useApp } from "../state/AppState";
import * as buzz from "../lib/haptics";
import { Button, Card, Label } from "../ui/kit";
import { C, FONT, T } from "../ui/theme";
import { announce, focusElement, joinLabel, useLargeText } from "../ui/a11y";

import { FS, GUTTER, R, SP } from "../ui/tokens";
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
        <Pressable testID="ask-sheet" onPress={() => {}} style={{ backgroundColor: C.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: SP.xl, paddingBottom: 36 }}
          accessibilityViewIsModal>
          <Text testID="ask-title" ref={head} style={[T.h2, { marginBottom: SP.sm }]} accessibilityRole="header">{title}</Text>
          {body ? <Text testID="ask-body" style={[T.body, { marginBottom: 18 }]}>{body}</Text> : null}
          <Button testID="ask-yes" title={yes} onPress={() => onAnswer(true)} />
          <Button testID="ask-no" kind="quiet" title={no} onPress={() => onAnswer(false)} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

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
        <Text style={T.h2}>Saved.</Text>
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
  return (
    <View style={{ flex: 1 }}>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }}>
      <View style={{ paddingHorizontal: GUTTER, marginBottom: SP.lg }} accessible accessibilityRole="header"
        accessibilityLabel={q ? `Workout graded ${q.grade}, ${q.total} of ${q.max}` : "Workout saved"}>
        <Text style={[T.small, { fontSize: FS.meta, marginBottom: SP.xs }]}>{dayName(state as Any, s.workoutId)} · {when}</Text>
        <Text style={T.label}>workout done</Text>
        {q ? <>
          <Text testID="grade" maxFontSizeMultiplier={1.3} style={{ fontFamily: FONT, fontSize: 72, fontWeight: "700", letterSpacing: large ? 0 : -4, color: C.text, lineHeight: large ? 90 : 72 }}>{q.grade}</Text>
          <Text testID="score" style={[T.small, { marginTop: large ? 6 : 0 }]}>{q.total} of {q.max} points</Text>
        </> : <Text style={T.h2}>Saved.</Text>}
      </View>

      {/* the web's four figures, two across (the grade card above already says them aloud) */}
      {q ? (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
          style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.md, paddingHorizontal: GUTTER, marginBottom: SP.md }}>
          {[{ n: String(q.total), l: `out of ${q.max}`, c: q.pct != null && q.pct < 60 ? C.bad : C.text },
            { n: String(setsDone), l: setsDone === 1 ? "set" : "sets", c: C.text },
            { n: moved.toLocaleString(), l: `${unitsOf(state as Any)} moved`, c: C.text },
            { n: String(prs.length), l: prs.length === 1 ? "record" : "records", c: prs.length ? C.ok : C.text }].map((t, i) => (
            <View key={i} style={{ flexBasis: "47%", flexGrow: 1, padding: SP.lg, borderRadius: R.card, backgroundColor: C.card2, borderWidth: 1, borderColor: C.line }}>
              <Text style={[T.h2, { fontSize: FS.big, fontWeight: "400", letterSpacing: 0, color: t.c }]}>{t.n}</Text>
              <Text style={T.small}>{t.l}</Text>
            </View>))}
        </View>
      ) : null}

      {advice ? <Card><Label>what cost the most</Label><Text testID="advice" style={T.body}>{advice.text}</Text></Card> : null}

      {q && Array.isArray(q.sections) ? (
        <Card>
          <Label>the grade, part by part</Label>
          {q.sections.filter((x: Any) => !x.skipped).map((x: Any) => (
            <View key={x.key} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: SP.sm }}
              accessible accessibilityLabel={`${x.label}: ${x.grade}, ${x.pts} of ${x.max}`}>
              <Text style={T.body}>{x.label}</Text>
              <Text style={[T.body, { color: C.dim }]}>{x.grade}</Text>
            </View>
          ))}
        </Card>
      ) : null}

      {prs.length ? (
        <Card>
          <RecordBuzz />
          <Label>records today</Label>
          {prs.map((r, i) => (
            <View key={i} testID={`record-${i}`} style={{ paddingVertical: SP.sm }} accessible accessibilityLabel={`${r.pr}, ${r.name}, ${r.weight} for ${r.reps}`}>
              <Text style={[T.label, { color: C.warn }]}>{r.pr}</Text>
              <Text style={T.body}>{r.name} · {r.weight} × {r.reps}</Text>
            </View>
          ))}
        </Card>
      ) : null}

      {prog.length ? (
        <Card>
          <Label>next time</Label>
          {prog.map((p, i) => (
            <View key={i} testID={`next-${i}`} style={{ paddingVertical: SP.sm, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}
              accessible accessibilityLabel={joinLabel([p.name, p.msg, p.auto && "Written into your plan"], ". ")}>
              <Text style={T.body}>{p.name}</Text>
              <Text style={[T.small, p.kind === "up" ? { color: C.ok } : null]}>{p.msg}</Text>
              {p.auto ? <Text testID={`next-auto-${i}`} style={[T.small, { color: C.ok }]}>Written into your plan.</Text> : null}
            </View>
          ))}
        </Card>
      ) : null}

      {cuts.length ? (
        <Card>
          <Label>loads taken down</Label>
          {cuts.map((c, i) => <Text key={i} accessible style={[T.body, { paddingVertical: SP.xs }]}>{c.name}: {c.from} → {c.to}{c.say ? `. ${c.say}` : ""}</Text>)}
        </Card>
      ) : null}
      {sync.length ? (
        <Card>
          <Label>plan brought up to what you lift</Label>
          {sync.map((r, i) => <Text key={i} style={[T.body, { paddingVertical: SP.xs }]}>{r.name}: {r.from} → {r.to}</Text>)}
        </Card>
      ) : null}

      {said.length ? <Card>{said.map((x, i) => <Text key={i} testID={`said-${i}`} style={[T.body, { color: C.ok }]}>{x}</Text>)}</Card> : null}

      <View style={{ paddingHorizontal: SP.lg }}>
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
