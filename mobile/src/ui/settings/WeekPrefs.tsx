/* SETTINGS > YOUR WEEK (lane AS): the web's schedSettingsHTML. The two ways (same days each week / in order),
   what happens to a missed workout, the help switch, two weeks of muscle coverage and the patterns the engine
   noticed, each a suggestion with "Not now". Every rule and word is the engine's (ui/today/sched.ts). */
import { useState } from "react";
import { Text, View } from "react-native";
import { useApp } from "../../state/AppState";
import { Button, Card, Label } from "../kit";
import { E, ETYPE, T } from "../theme";
import { SP } from "../tokens";
import { Item, Seg, Tog } from "./controls";
import { setPref } from "./prefs";
import { useEdit } from "./useEdit";
import { COVER_WORD, schedDismiss, schedMove, schedSetMode, schedSettings, schedUndo } from "../today/sched";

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
  return (<>
    <Card>
      {v.canPin ? (
        <Seg label="How your week works" testID="week-mode" value={v.mode}
          opts={[{ v: "days", t: "Same days each week", d: "Your plan's weekdays decide. A missed workout can be done on a rest day, swapped in, or let go." },
                 { v: "order", t: "In order", d: "The next workout is always the next one not done, whatever the day." }]}
          onPick={(m) => edit((s) => schedSetMode(s, now(), m as "days" | "order") || s, m === "order" ? "In order: the next workout is the next one not done" : "Same days each week")} />
      ) : (
        <Item title="How your week works" say="In order: the next workout is the next one not done, so a missed day moves nothing. Same days each week needs a plan that names its weekdays." />
      )}
    </Card>
    <Card>
      <Label>When I miss a workout</Label>
      <Seg label="When I miss a workout" testID="week-habit" value={v.habit}
        opts={[{ v: "ask", t: "Ask me" }, { v: "letgo", t: "Let it go" }, { v: "fit", t: "Fit it in" }]}
        onPick={(h) => edit((s) => setPref(s, "missedHabit", h), h === "letgo" ? "Missed workouts are let go" : h === "fit" ? "Missed workouts go on your next free rest day" : "You'll be asked about a missed workout")} />
      <Text style={T.small} testID="week-habit-say">{HABIT_SAY[v.habit]}</Text>
      <Tog testID="week-help" title="Schedule help" on={v.help}
        say="The missed-workout card, the muscle coverage below and suggestions when something keeps happening. Nothing in your plan changes without you."
        onChange={(on) => edit((s) => setPref(s, "schedHelp", on), on ? "Schedule help on" : "Schedule help off")} />
    </Card>
    {v.week.planned || v.week.done ? (
      <Card>
        <Label>Last week</Label>
        <Text style={T.body} testID="week-last">{v.week.say}</Text>
      </Card>
    ) : null}
    {v.help && cov.length ? (
      <Card>
        <Label>Last two weeks, planned against done</Label>
        {cov.map((g, i) => {
          const c = v.coverage[g];
          return (
            <View key={g} accessible accessibilityLabel={c.name + ": " + c.done + " of " + c.planned + " sets, " + COVER_WORD[c.band]} testID={"cov-" + g}
              style={{ flexDirection: "row", paddingVertical: SP.sm, borderTopWidth: i ? 1 : 0, borderTopColor: E.hair }}>
              <Text style={[ETYPE.body, { flex: 1 }]}>{c.name}</Text>
              <Text style={[ETYPE.meta, { marginRight: SP.lg }]}>{c.done} of {c.planned}</Text>
              <Text style={[ETYPE.callout, { width: 92, textAlign: "right" }, c.band === "ok" && { color: E.green }]}>{COVER_WORD[c.band]}</Text>
            </View>
          );
        })}
        <Text style={[T.small, { marginTop: SP.sm }]}>Sets that work a muscle indirectly count as part of a set, the way the research counted them. A guide, not a measurement.</Text>
      </Card>
    ) : null}
    {moved ? (
      <Card>
        <Text style={T.body} testID="week-moved">{moved.say}</Text>
        <Button testID="week-move-undo" kind="quiet" title="Undo" onPress={() => { edit((s) => schedUndo(s, now(), moved.id) || s, "Week put back"); setMoved(null); }} />
      </Card>
    ) : null}
    {v.patterns.map((p) => (
      <Card key={p.key}>
        <Text style={ETYPE.bodyStrong} testID={"pat-" + p.key}>{p.title}</Text>
        <Text style={[T.small, { marginTop: SP.xs }]}>{p.body}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm }}>
          {p.action ? <Button testID={"pat-go-" + p.key} kind="quiet" title={p.action.label} onPress={() => {
            if (p.action!.k === "move") {
              const r = schedMove(app.state, now(), p.action!.dow as number);
              if (r) { void app.replaceState(() => r.state); setMoved({ id: r.row.id, say: "Moved to " + WEEKDAYS[r.row.toDow as number] + "s." }); }
            } else edit((s) => schedSetMode(s, now(), "order") || s, "In order from now on");
          }} /> : null}
          <Button testID={"pat-no-" + p.key} kind="quiet" title="Not now" onPress={() => edit((s) => schedDismiss(s, now(), p.key, p.n), "Put away")} />
        </View>
      </Card>
    ))}
  </>);
}
