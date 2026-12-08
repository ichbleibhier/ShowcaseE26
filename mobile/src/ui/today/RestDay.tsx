/* THE REST DAY, as the web's Today draws it: "Nothing to do today", the Rest day card (a plan's
   rest or one you took), the "you missed a workout" offer, and tomorrow's session. Plus, for a
   plan whose rests float, the control to take today as a rest or cancel it. */
import { Alert, Text, View } from "react-native";
import type { State } from "@element26/core";
import { Button, GlassCard, Rise, Row, Stat } from "../kit";
import { SEM, TYPE } from "../theme";
import { planFor } from "../../lib/workout";
import type { Commit } from "./CheckIns";
import { SchedCard } from "./SchedCard";
import type { SchedTodayView } from "./sched";
import { missedTitle, REST_CANCEL, REST_TAKE, releaseRest, releaseSkip, restBody, restSay, takeRest, trainInstead, type TodayRest } from "./rest";

import { GAP, GUTTER, SP } from "../tokens";
const fmtDate = (d: string) => {
  const [y, m, dd] = d.split("-").map(Number);
  return new Date(y, m - 1, dd).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
};
function ask(q: { title: string; body: string; yes: string; no: string }, yes: () => void) {
  Alert.alert(q.title, q.body, [{ text: q.no, style: "cancel" }, { text: q.yes, onPress: yes }]);
}

export function RestDay({ state, view, commit, now, onTrain, dismissed, onKeep, sched }:
  { state: State; view: TodayRest; commit: Commit; now: Date; onTrain: () => void; dismissed: boolean; onKeep: () => void; sched?: SchedTodayView }) {
  /* lane AS: on a same-days plan the next session is the calendar's, not the pointer's */
  const nx = sched && sched.next;
  const tom = nx ? { id: nx.wid, name: nx.name } : view.tomorrow;
  const onDay = nx && !nx.tomorrow ? nx.weekday : undefined;
  /* a same-days plan gets the engine's offer; the older card stays for in-order plans */
  const offer = sched && !dismissed ? sched.offer : null;
  const oldCard = view.offerTrain && !dismissed && !(sched && sched.mode === "days");
  const rows = tom ? planFor(state, tom.id) : [];
  const sets = rows.reduce((n, e) => n + (Number(e.sets) || 0), 0);
  return (
    <View>
      {/* the streak first, as a real figure beside the one sentence that explains the day */}
      <Rise index={0} style={{ flexDirection: "row", alignItems: "center", gap: SP.lg, marginHorizontal: GUTTER, marginBottom: GAP.group }}>
        {view.doneDays > 0 ? <Stat value={view.doneDays} label="days in a row" tone="good" size="display" /> : null}
        <Text style={[TYPE.headline, { flex: 1 }]} testID="rest-say">{restSay(view.doneDays, view.scheduled)}</Text>
      </Rise>
      <Rise index={1}>
        <GlassCard blur={false} tone="accent" pad={SP.xl}>
          <Text accessibilityRole="header" style={TYPE.title} testID="rest-title">Rest day</Text>
          <Text style={[TYPE.callout, { marginTop: SP.sm }]} testID="rest-body">{restBody(view.scheduled, view.doneDays, tom ? tom.name : "", onDay)}</Text>
          {view.scheduled && !view.offerTrain && !offer ? (
            <View style={{ marginTop: SP.md, alignSelf: "stretch" }}>
              <Button testID="start" kind="quiet" title="Train today instead" onPress={() => { commit((st) => trainInstead(st, now), "Rest skipped, training today"); onTrain(); }} />
            </View>
          ) : null}
          {view.takenToday ? (
            <View style={{ marginTop: SP.md, alignSelf: "stretch" }}>
              <Button testID="rest-cancel" kind="quiet" title="Cancel rest day" onPress={() =>
                ask(REST_CANCEL, () => commit((s) => releaseRest(s, now, true), "Rest day cancelled"))} />
            </View>
          ) : null}
        </GlassCard>
      </Rise>
      {offer ? <SchedCard state={state} offer={offer} commit={commit} now={now} onHide={onKeep} /> : null}
      {oldCard ? (
        <Rise index={2}>
          <GlassCard blur={false} tone="warn" pad={SP.xl}>
            <Text accessibilityRole="header" style={[TYPE.caption, { color: SEM.warn.ink, marginBottom: SP.sm }]}>{missedTitle(view.missed.length)}</Text>
            <Text style={TYPE.callout}>{view.missed.map(fmtDate).join(", ")} came and went without a session, so you have already had the day off this rest was meant to give you.</Text>
            <View style={{ marginTop: SP.md }}>
              <Button testID="rest-train" title={"Train " + (tom ? tom.name : "today") + " instead"} onPress={() => {
                commit((s) => trainInstead(s, now), "Rest skipped, training today"); onTrain();
              }} />
              <Button testID="rest-keep" kind="quiet" title="Keep the rest day" onPress={onKeep} />
            </View>
          </GlassCard>
        </Rise>
      ) : null}
      {view.missed.length ? (
        <Rise index={3}>
          <GlassCard blur={false}>
            <Text style={[TYPE.caption, { marginBottom: SP.sm }]}>Skipped this cycle</Text>
            {view.missed.map((d) => (
              <View key={d} style={{ marginBottom: SP.xs }}>
                <Text style={TYPE.callout}>{fmtDate(d)}</Text>
                <Button testID={"unskip-" + d} kind="quiet" title={"I trained on " + fmtDate(d)} onPress={() => commit((s) => releaseSkip(s, now, d), "Skip removed")} />
              </View>
            ))}
          </GlassCard>
        </Rise>
      ) : null}
      {tom && rows.length ? (
        <Rise index={4}>
          <GlassCard blur={false}>
            <Text accessibilityRole="header" style={TYPE.caption}>{onDay || "Tomorrow"}</Text>
            <Text style={[TYPE.headline, { marginTop: SP.xs }]} testID="rest-tomorrow">{tom.name}</Text>
            <Text style={[TYPE.caption, { marginBottom: SP.sm }]}>{rows.length} exercises · {sets} sets</Text>
            {rows.slice(0, 6).map((e, i) => (
              <Row key={i} last={i === Math.min(rows.length, 6) - 1} left={e.name} right={[e.sets, e.reps].filter(Boolean).join("×")} label={e.name + ", " + e.sets + " sets of " + e.reps} />
            ))}
            {rows.length > 6 ? <Text style={[TYPE.caption, { marginTop: SP.sm }]}>and {rows.length - 6} more</Text> : null}
          </GlassCard>
        </Rise>
      ) : null}
    </View>
  );
}

/* On a training day whose plan floats its rests: take today off. The web's plate tap. */
export function TakeRest({ view, commit, now, blocked }: { view: TodayRest; commit: Commit; now: Date; blocked: boolean }) {
  if (!view.floats || view.restToday || blocked) return null;
  const used = view.taken.length + 1, total = view.taken.length + view.credits;
  return (
    <GlassCard blur={false}>
      <Text style={[TYPE.caption, { marginBottom: SP.xs }]}>Rest</Text>
      {view.credits > 0 ? (
        <Button testID="rest-take" kind="quiet" title="Take today as a rest day" onPress={() =>
          ask(REST_TAKE(total, used), () => {
            Promise.resolve(commit((s) => takeRest(s, now) || s, "Rest day taken"));
          })} />
      ) : <Text style={TYPE.callout} testID="rest-none">Both rest days are used this cycle.</Text>}
    </GlassCard>
  );
}
