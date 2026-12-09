/* SETTINGS > YOUR WEEK (lane AS): the web's schedSettingsHTML. The two ways (same days each week / in order),
   what happens to a missed workout, the help switch, two weeks of muscle coverage and the patterns the engine
   noticed, each a suggestion with "Not now". Every rule and word is the engine's (ui/today/sched.ts). */
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as buzz from "../../lib/haptics";
import { useApp } from "../../state/AppState";
import { Button, PressableScale, Toggle } from "../kit";
import { E, ETYPE } from "../theme";
import { GUTTER, HIT, R, SP } from "../tokens";
import { setPref } from "./prefs";
import { useEdit } from "./useEdit";
import { COVER_WORD, schedDismiss, schedMove, schedSetMode, schedSettings, schedUndo } from "../today/sched";

/* THE EDITORIAL LOOK (handoff "The design"): sentence-case labels over hairline rows, no card per group, cream ink for the
   chosen option and the switch, green only for "on track". The choice row keeps the radiogroup/radio roles, labels and
   testIDs of the settings Seg it replaces; the switch is the kit's own Toggle (cream in the editorial look). */
type Opt = { v: string; t: string; d?: string };
function Choice({ label, opts, value, onPick, testID }: { label: string; opts: Opt[]; value: string; onPick: (v: string) => void; testID: string }) {
  const cur = opts.find((o) => o.v === value);
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} testID={testID}>
      <View style={st.choice}>
        {opts.map((o) => {
          const on = o.v === value;
          return (
            <PressableScale key={o.v} testID={testID + "-" + o.v} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={o.t}
              feel="none" onPress={buzz.withSelect(() => { if (!on) onPick(o.v); })} contentStyle={[st.opt, on && st.optOn]}>
              <Text style={[ETYPE.bodyStrong, { color: on ? E.bg : E.ink2 }]}>{o.t}</Text>
            </PressableScale>
          );
        })}
      </View>
      {cur && cur.d ? <Text style={[ETYPE.callout, { marginTop: SP.sm }]}>{cur.d}</Text> : null}
    </View>
  );
}
const Head = ({ children, first }: { children: string; first?: boolean }) => (
  <Text accessibilityRole="header" style={[ETYPE.label, { marginTop: first ? SP.sm : SP.xxl, marginBottom: SP.sm }]}>{children}</Text>
);
const Row = ({ children, last, testID }: { children: React.ReactNode; last?: boolean; testID?: string }) => (
  <View testID={testID} style={[st.row, last && { borderBottomWidth: 0 }]}>{children}</View>
);
const HABIT_SAY: Record<string, string> = {
  ask: "A card on Today offers to do it, move it or let it go, with a preview first.",
  letgo: "It is let go, and the week carries on as planned. Missing one session costs very little.",
  fit: "It goes on your next rest day when nothing you trained the day before, or have planned the day after, works the same muscles. You can undo it.",
};
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function WeekPrefs({ now = () => new Date() }: { now?: () => Date }) {
  const app = useApp();
  const edit = useEdit();
  const [moved, setMoved] = useState<{ id: string; say: string } | null>(null);
  const v = schedSettings(app.state, now());
  const cov = Object.keys(v.coverage).sort((a, b) => v.coverage[a].done / v.coverage[a].planned - v.coverage[b].done / v.coverage[b].planned);
  return (
    <View style={{ paddingHorizontal: GUTTER + SP.xs }}>
      <Head first>How your week works</Head>
      <Row>
        {v.canPin ? (
          <Choice label="How your week works" testID="week-mode" value={v.mode}
            opts={[{ v: "days", t: "Same days each week", d: "Your plan's weekdays decide. A missed workout can be done on a rest day, swapped in, or let go." },
                   { v: "order", t: "In order", d: "The next workout is always the next one not done, whatever the day." }]}
            onPick={(m) => edit((s) => schedSetMode(s, now(), m as "days" | "order") || s, m === "order" ? "In order: the next workout is the next one not done" : "Same days each week")} />
        ) : (
          <Text style={ETYPE.callout}>In order: the next workout is the next one not done, so a missed day moves nothing. Same days each week needs a plan that names its weekdays.</Text>
        )}
      </Row>
      <Head>When I miss a workout</Head>
      <Row>
        <Choice label="When I miss a workout" testID="week-habit" value={v.habit}
          opts={[{ v: "ask", t: "Ask me" }, { v: "letgo", t: "Let it go" }, { v: "fit", t: "Fit it in" }]}
          onPick={(h) => edit((s) => setPref(s, "missedHabit", h), h === "letgo" ? "Missed workouts are let go" : h === "fit" ? "Missed workouts go on your next free rest day" : "You'll be asked about a missed workout")} />
        <Text style={[ETYPE.callout, { marginTop: SP.sm }]} testID="week-habit-say">{HABIT_SAY[v.habit]}</Text>
      </Row>
      <Row last={!(v.week.planned || v.week.done) && !(v.help && cov.length)}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <View style={{ flex: 1, paddingRight: SP.md }}>
            <Text style={ETYPE.bodyStrong}>Schedule help</Text>
            <Text style={[ETYPE.callout, { marginTop: 2 }]}>The missed-workout card, the muscle coverage below and suggestions when something keeps happening. Nothing in your plan changes without you.</Text>
          </View>
          <Toggle testID="week-help" label="Schedule help" value={v.help}
            onValueChange={(on) => edit((s) => setPref(s, "schedHelp", on), on ? "Schedule help on" : "Schedule help off")} />
        </View>
      </Row>
      {v.week.planned || v.week.done ? (<>
        <Head>Last week</Head>
        <Row><Text style={ETYPE.body} testID="week-last">{v.week.say}</Text></Row>
      </>) : null}
      {v.help && cov.length ? (<>
        <Head>Last two weeks, planned against done</Head>
        {cov.map((g) => {
          const c = v.coverage[g];
          return (
            <View key={g} accessible accessibilityLabel={c.name + ": " + c.done + " of " + c.planned + " sets, " + COVER_WORD[c.band]} testID={"cov-" + g}
              style={[st.row, { flexDirection: "row", alignItems: "baseline" }]}>
              <Text style={[ETYPE.body, { flex: 1 }]}>{c.name}</Text>
              <Text style={[ETYPE.meta, { marginRight: SP.lg }]}>{c.done} of {c.planned}</Text>
              <Text style={[ETYPE.callout, { width: 92, textAlign: "right" }, c.band === "ok" && { color: E.green }]}>{COVER_WORD[c.band]}</Text>
            </View>
          );
        })}
        <Text style={[ETYPE.label, { marginTop: SP.sm }]}>Sets that work a muscle indirectly count as part of a set, the way the research counted them. A guide, not a measurement.</Text>
      </>) : null}
      {moved || v.patterns.length ? <Head>Noticed</Head> : null}
      {moved ? (
        <Row>
          <Text style={ETYPE.body} testID="week-moved">{moved.say}</Text>
          <Button testID="week-move-undo" kind="quiet" title="Undo" onPress={() => { edit((s) => schedUndo(s, now(), moved.id) || s, "Week put back"); setMoved(null); }} />
        </Row>
      ) : null}
      {v.patterns.map((p, i) => (
        <Row key={p.key} last={i === v.patterns.length - 1}>
          <Text style={ETYPE.bodyStrong} testID={"pat-" + p.key}>{p.title}</Text>
          <Text style={[ETYPE.callout, { marginTop: SP.xs }]}>{p.body}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm }}>
            {p.action ? <Button testID={"pat-go-" + p.key} kind="quiet" title={p.action.label} onPress={() => {
              if (p.action!.k === "move") {
                const r = schedMove(app.state, now(), p.action!.dow as number);
                if (r) { void app.replaceState(() => r.state); setMoved({ id: r.row.id, say: "Moved to " + WEEKDAYS[r.row.toDow as number] + "s." }); }
              } else edit((s) => schedSetMode(s, now(), "order") || s, "In order from now on");
            }} /> : null}
            <Button testID={"pat-no-" + p.key} kind="quiet" title="Not now" onPress={() => edit((s) => schedDismiss(s, now(), p.key, p.n), "Put away")} />
          </View>
        </Row>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  row: { paddingVertical: 15, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: E.hair },
  choice: { flexDirection: "row", flexWrap: "wrap", gap: SP.sm },
  opt: { minHeight: HIT, borderRadius: R.pill, borderCurve: "continuous", paddingHorizontal: SP.lg, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: E.hair, backgroundColor: "transparent" },
  optOn: { backgroundColor: E.ink, borderColor: E.ink },
});
