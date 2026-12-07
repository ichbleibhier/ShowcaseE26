/* THE REST DAY, as the web's Today draws it: "Nothing to do today", the Rest day card (a plan's
   rest or one you took), the "you missed a workout" offer, and tomorrow's session. Plus, for a
   plan whose rests float, the control to take today as a rest or cancel it. */
import { Alert, Text, View } from "react-native";
import type { State } from "@element26/core";
import { Button, Card, Label, Row } from "../kit";
import { C, T } from "../theme";
import { planFor } from "../../lib/workout";
import type { Commit } from "./CheckIns";
import { missedTitle, REST_CANCEL, REST_TAKE, releaseRest, releaseSkip, restBody, restSay, takeRest, trainInstead, type TodayRest } from "./rest";

import { GUTTER, SP } from "../tokens";
const fmtDate = (d: string) => {
  const [y, m, dd] = d.split("-").map(Number);
  return new Date(y, m - 1, dd).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
};
function ask(q: { title: string; body: string; yes: string; no: string }, yes: () => void) {
  Alert.alert(q.title, q.body, [{ text: q.no, style: "cancel" }, { text: q.yes, onPress: yes }]);
}

export function RestDay({ state, view, commit, now, onTrain, dismissed, onKeep }:
  { state: State; view: TodayRest; commit: Commit; now: Date; onTrain: () => void; dismissed: boolean; onKeep: () => void }) {
  const tom = view.tomorrow;
  const rows = tom ? planFor(state, tom.id) : [];
  const sets = rows.reduce((n, e) => n + (Number(e.sets) || 0), 0);
  return (
    <View>
      <Text style={[T.body, { marginHorizontal: GUTTER, marginBottom: SP.md }]} testID="rest-say">{restSay(view.doneDays, view.scheduled)}</Text>
      <Card style={{ alignItems: "center", paddingVertical: 28 }}>
        <Text accessibilityRole="header" style={T.h2} testID="rest-title">Rest day</Text>
        <Text style={[T.small, { marginTop: SP.sm, textAlign: "center" }]} testID="rest-body">{restBody(view.scheduled, view.doneDays, tom ? tom.name : "")}</Text>
        {view.scheduled && !view.offerTrain ? (
          <View style={{ marginTop: SP.lg, alignSelf: "stretch" }}>
            <Button testID="start" kind="quiet" title="Train today instead" onPress={() => { commit((st) => trainInstead(st, now), "Rest skipped, training today"); onTrain(); }} />
          </View>
        ) : null}
        {view.takenToday ? (
          <View style={{ marginTop: SP.lg, alignSelf: "stretch" }}>
            <Button testID="rest-cancel" kind="quiet" title="Cancel rest day" onPress={() =>
              ask(REST_CANCEL, () => commit((s) => releaseRest(s, now, true), "Rest day cancelled"))} />
          </View>
        ) : null}
      </Card>
      {view.offerTrain && !dismissed ? (
        <Card>
          <Label>{missedTitle(view.missed.length)}</Label>
          <Text style={T.small}>{view.missed.map(fmtDate).join(", ")} came and went without a session, so you have already had the day off this rest was meant to give you.</Text>
          <View style={{ marginTop: SP.md }}>
            <Button testID="rest-train" title={"Train " + (tom ? tom.name : "today") + " instead"} onPress={() => {
              commit((s) => trainInstead(s, now), "Rest skipped, training today"); onTrain();
            }} />
            <Button testID="rest-keep" kind="quiet" title="Keep the rest day" onPress={onKeep} />
          </View>
        </Card>
      ) : null}
      {view.missed.length ? (
        <Card>
          <Label header={false}>Skipped this cycle</Label>
          {view.missed.map((d) => (
            <View key={d} style={{ marginBottom: SP.xs }}>
              <Text style={T.small}>{fmtDate(d)}</Text>
              <Button testID={"unskip-" + d} kind="quiet" title={"I trained on " + fmtDate(d)} onPress={() => commit((s) => releaseSkip(s, now, d), "Skip removed")} />
            </View>
          ))}
        </Card>
      ) : null}
      {tom && rows.length ? (
        <Card>
          <Label>Tomorrow</Label>
          <Text style={[T.body, { fontWeight: "700" }]} testID="rest-tomorrow">{tom.name}</Text>
          <Text style={[T.small, { marginBottom: SP.sm }]}>{rows.length} exercises · {sets} sets</Text>
          {rows.slice(0, 6).map((e, i) => (
            <Row key={i} left={e.name} right={[e.sets, e.reps].filter(Boolean).join("×")} label={e.name + ", " + e.sets + " sets of " + e.reps} />
          ))}
          {rows.length > 6 ? <Text style={[T.small, { color: C.dim, marginTop: SP.sm }]}>and {rows.length - 6} more</Text> : null}
        </Card>
      ) : null}
    </View>
  );
}

/* On a training day whose plan floats its rests: take today off. The web's plate tap. */
export function TakeRest({ view, commit, now, blocked }: { view: TodayRest; commit: Commit; now: Date; blocked: boolean }) {
  if (!view.floats || view.restToday || blocked) return null;
  const used = view.taken.length + 1, total = view.taken.length + view.credits;
  return (
    <Card>
      <Label header={false}>Rest</Label>
      {view.credits > 0 ? (
        <Button testID="rest-take" kind="quiet" title="Take today as a rest day" onPress={() =>
          ask(REST_TAKE(total, used), () => {
            Promise.resolve(commit((s) => takeRest(s, now) || s, "Rest day taken"));
          })} />
      ) : <Text style={T.small} testID="rest-none">Both rest days are used this cycle.</Text>}
    </Card>
  );
}
