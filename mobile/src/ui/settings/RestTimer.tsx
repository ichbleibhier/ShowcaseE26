/* SETTINGS > REST TIMER (lane H): index.html settingsRestTimerHTML plus the rest rows of
   prefsScreenHTML. The fixed rest (15 s steps, 15 s to 10 min, or automatic), which way the clock
   runs, what happens when the rest is up (prefs.restAlert: off, buzz, notify; the workout reads
   it) and the buzz (prefs.haptics: "on" / "off"; workout.tsx must read it). Sound is not here:
   the phone plays none. */
import { useMemo } from "react";
import { Text, View } from "react-native";
import { createEngine } from "@element26/core";
import { useApp } from "../../state/AppState";
import { Button, Row } from "../kit";
import { Card, Label } from "./group";
import { E, ETYPE } from "../theme";
import { Chip, ChipRow, Item, Seg, Tog } from "./controls";
import { useEdit } from "./useEdit";
import { clockWords, prefsOf, setPref, stepRest } from "./prefs";

import { SP } from "../tokens";
const SUPERSET_ROUND_REST = 90;
/* the web's range for a lift, from its restTargetFor; "" when the engine cannot say */
function range(st: any, entry: any): string {
  try {
    const e = createEngine({}); e.setState(JSON.parse(JSON.stringify(st)));
    const t: any = e.restTargetFor(entry, null as any);
    return (t.ideal || []).map(clockWords).join("–");
  } catch { return ""; }
}

export function RestTimer() {
  const app = useApp();
  const edit = useEdit();
  const p = prefsOf(app.state);
  const fixed: number | null = p.restDefault || null;
  const seconds = fixed || 150;
  const big = useMemo(() => range(app.state, { name: "Barbell Bench Press", reps: "8–12" }), [app.state]);
  const small = useMemo(() => range(app.state, { name: "Cable Curl", reps: "8–12" }), [app.state]);
  const alert = p.restAlert === "buzz" || p.restAlert === "notify" ? p.restAlert : "off";
  const say = alert === "notify"
    ? "The phone asks to send notifications the first time. Without permission you still get the buzz and the line on screen."
    : "Rest targets come from the set you just did, so a heavy triple gets longer than a set of fifteen.";
  return (<>
    <Card>
      <Label>{fixed ? "Rest between sets" : "Rest timer, automatic"}</Label>
      <Text testID="rest-time" accessibilityLabel={(fixed ? "Fixed rest " : "Example rest ") + clockWords(seconds)} style={[ETYPE.numS, { marginBottom: SP.xs }]} maxFontSizeMultiplier={1.4}>{clockWords(seconds)}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: SP.sm }}>
        <Chip testID="rest-minus" title="−" label="Reduce rest by 15 seconds" disabled={seconds <= 15} onPress={() => edit((s) => stepRest(s, -15), "Rest " + clockWords(Math.max(15, seconds - 15)))} />
        <Chip testID="rest-plus" title="+" label="Increase rest by 15 seconds" disabled={seconds >= 600} onPress={() => edit((s) => stepRest(s, 15), "Rest " + clockWords(Math.min(600, seconds + 15)))} />
        <Text style={ETYPE.label}>15 second steps</Text>
      </View>
      <Text style={[ETYPE.label, { marginTop: SP.sm }]}>{fixed ? "Used whenever your plan doesn't say how long to rest."
        : "Each set gets its own rest: longer after heavy lifts, shorter after small ones (the ranges are below). 2:30 is an example. Tap − or + to use one fixed time instead."}</Text>
      {fixed ? <Button testID="rest-auto" kind="quiet" title="Go back to automatic rest" onPress={() => edit((s) => setPref(s, "restDefault", null), "Automatic rest")} /> : null}
      <Row left="Big lifts" right={big || "–"} />
      <Row left="Small lifts" right={small || "–"} />
      <Row left="Superset rounds" right={clockWords(SUPERSET_ROUND_REST)} />
    </Card>
    <Card>
      <Label>While a set rests</Label>
      <Item title="The rest clock" say={p.restClock === "up" ? "A stopwatch from zero. Count down starts from the rest that set earned and runs into negative overtime instead."
        : "Counting down from the rest that set earned, then into negative overtime. Count up is a stopwatch from zero instead."}>
        <Seg label="The rest clock" testID="clock" value={p.restClock === "up" ? "up" : "down"} onPick={(v) => edit((s) => setPref(s, "restClock", v), v === "down" ? "Rest clock counts down" : "Rest clock counts up")}
          opts={[{ v: "up", t: "Count up" }, { v: "down", t: "Count down" }]} />
      </Item>
      <Item title="When the rest is up" say={say}>
        <Seg label="When the rest is up" testID="alert" value={alert} onPick={(v) => edit((s) => setPref(s, "restAlert", v),
          v === "off" ? "The rest clock will not interrupt you" : v === "buzz" ? "A buzz when the rest is up" : "A notification when the rest is up")}
          opts={[{ v: "off", t: "Nothing", d: "The clock runs and never interrupts you." },
            { v: "buzz", t: "Buzz", d: "A vibration and a line on screen the moment the rest reaches its target." },
            { v: "notify", t: "Notify my phone", d: "The same, plus a notification you get with the phone locked or on another app." }]} />
      </Item>
    </Card>
    <Card>
      <Label>What you feel</Label>
      <Tog testID="haptics" title="Buzz" on={p.haptics !== "off"} onChange={(v) => edit((s) => setPref(s, "haptics", v ? "on" : "off"), v ? "Buzz on" : "Buzz off")}
        say="Three buzzes and no others: a tick when a set is banked, two when the rest clock is up, a short rise when the session closes. Off, the phone stays still." />
    </Card>
  </>);
}
