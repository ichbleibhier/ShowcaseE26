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
   The web's celebration and its end-of-cycle review are not on the phone yet. */
import { ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Session } from "@element26/core";
import { useApp } from "../state/AppState";
import { Button, Card, Label } from "../ui/kit";
import { C, FONT, T } from "../ui/theme";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

export function records(s: Session): { name: string; pr: string; weight: string; reps: string }[] {
  const out: { name: string; pr: string; weight: string; reps: string }[] = [];
  for (const e of (s.entries || []) as Any[]) for (const st of (e.sets || []) as Any[])
    if (st && st.pr) out.push({ name: e.name, pr: String(st.pr), weight: String(st.weight ?? ""), reps: String(st.reps ?? "") });
  return out;
}

export default function Finished() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useApp();
  const insets = useSafeAreaInsets();
  const s = (state.sessions || []).find((x) => x.id === id) as Any;
  const close = () => router.back();
  if (!s) {
    return (
      <View style={{ flex: 1, paddingTop: insets.top + 24, paddingHorizontal: 16 }}>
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
  const advice = q && Array.isArray(q.advice) ? q.advice.find((a: Any) => a && a.text && !a.na) : null;
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }}>
      <View style={{ paddingHorizontal: 20, marginBottom: 16 }} accessible accessibilityRole="header"
        accessibilityLabel={q ? `Workout graded ${q.grade}, ${q.total} of ${q.max}` : "Workout saved"}>
        <Text style={T.label}>workout done</Text>
        {q ? <>
          <Text testID="grade" style={{ fontFamily: FONT, fontSize: 120, fontWeight: "700", letterSpacing: -6, color: C.text, lineHeight: 118 }}>{q.grade}</Text>
          <Text testID="score" style={T.small}>{q.total} of {q.max} points</Text>
        </> : <Text style={T.h2}>Saved.</Text>}
      </View>

      {advice ? <Card><Label>what cost the most</Label><Text testID="advice" style={T.body}>{advice.text}</Text></Card> : null}

      {q && Array.isArray(q.sections) ? (
        <Card>
          <Label>the grade, part by part</Label>
          {q.sections.filter((x: Any) => !x.skipped).map((x: Any) => (
            <View key={x.key} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 }}
              accessible accessibilityLabel={`${x.label}: ${x.grade}, ${x.pts} of ${x.max}`}>
              <Text style={T.body}>{x.label}</Text>
              <Text style={[T.body, { color: C.dim }]}>{x.grade}</Text>
            </View>
          ))}
        </Card>
      ) : null}

      {prs.length ? (
        <Card>
          <Label>records today</Label>
          {prs.map((r, i) => (
            <View key={i} testID={`record-${i}`} style={{ paddingVertical: 6 }} accessible accessibilityLabel={`${r.pr}, ${r.name}, ${r.weight} for ${r.reps}`}>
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
            <View key={i} testID={`next-${i}`} style={{ paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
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
          {cuts.map((c, i) => <Text key={i} style={[T.body, { paddingVertical: 4 }]}>{c.name}: {c.from} → {c.to}{c.say ? `. ${c.say}` : ""}</Text>)}
        </Card>
      ) : null}
      {sync.length ? (
        <Card>
          <Label>plan brought up to what you lift</Label>
          {sync.map((r, i) => <Text key={i} style={[T.body, { paddingVertical: 4 }]}>{r.name}: {r.from} → {r.to}</Text>)}
        </Card>
      ) : null}

      <View style={{ paddingHorizontal: 16 }}>
        <Button testID="finished-done" title="Done" onPress={close} />
      </View>
    </ScrollView>
  );
}
