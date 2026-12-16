/* SETTINGS > TRAINING (lane H): how the training itself is run, in the web's words (index.html
   prefsSessionHTML, prefsGymHTML's bar section, the goal page). Each choice writes the field
   the web writes, on a copy of the state. Defaults are the web's. */
import { Text } from "react-native";
import { useApp } from "../../state/AppState";
import { Card, Label } from "../kit";
import { T } from "../theme";
import { Item, Seg, Tog } from "./controls";
import { useEdit } from "./useEdit";
import { anyUnilateralInPlan, askWhyOn, GOALS, goalOf, hasLoggedUnilateral, prefsOf, setAskWhy, setDayOrder, setGoal, setPref } from "./prefs";

import { SP } from "../tokens";
export function TrainingPrefs({ now = Date.now }: { now?: () => number }) {
  const app = useApp();
  const edit = useEdit();
  const st = app.state;
  const p = prefsOf(st);
  const goal = goalOf(st);
  const prog = p.progression === "ask" || p.progression === "hold" ? p.progression : "auto";
  const progWord = prog === "auto" ? "Weights go up on their own" : prog === "hold" ? "You manage the weights" : "Asks before adding weight";
  const progSay = prog === "auto" ? "The increase is written into your plan the moment a session earns it."
    : prog === "hold" ? "Element 26 says nothing about load. Every change is yours to make."
    : "Offered on the grade card with a one-tap Apply, so nothing changes without you.";
  const pref = (k: string, v: unknown, say: string) => edit((s) => setPref(s, k, v), say);
  const unilateral = anyUnilateralInPlan(st);
  return (<>
    <Card>
      <Label>What you are training for</Label>
      <Text style={T.body}>{GOALS.find((g) => g.id === goal)!.name}</Text>
      <Text style={[T.small, { marginBottom: SP.sm }]}>This moves the volume targets the Body tab measures you against. It never rewrites your plan: the sets and reps stay whatever your programme says.</Text>
      <Seg label="Goal" testID="goal" value={goal} opts={GOALS.map((g) => ({ v: g.id, t: g.name, d: g.sub }))}
        onPick={(v) => edit((s) => setGoal(s, v, now()), "Training for " + GOALS.find((g) => g.id === v)!.name.toLowerCase())} />
    </Card>
    <Card>
      <Label>When a weight is ready to go up</Label>
      <Text style={T.body}>{progWord}</Text>
      <Text style={[T.small, { marginBottom: SP.sm }]}>{progSay}</Text>
      <Seg label="Progression" testID="prog" value={prog} onPick={(v) => pref("progression", v, v === "auto" ? "Weights go up on their own" : v === "ask" ? "Asks before adding weight" : "You manage the weights")}
        opts={[{ v: "auto", t: "Automatic", d: "Writes the increase into your plan the moment a session earns it." },
          { v: "ask", t: "Ask me", d: "Offers it on the grade card with a one-tap Apply." },
          { v: "hold", t: "I'll manage", d: "Says nothing. You change the loads yourself." }]} />
      <Text style={T.small}>{prog === "hold" ? "Nothing is suggested, so nothing here can surprise you mid-session." : "Either way, extra sets go on another day rather than into one session."}</Text>
    </Card>
    <Card>
      <Label>While you train</Label>
      <Item title="Warm-up sets" say="Never counted as working sets either way.">
        <Seg label="Warm-up sets" testID="warm" value={p.warmups === "planOnly" || p.warmups === "manual" ? p.warmups : "auto"} onPick={(v) => pref("warmups", v, "Warm-ups: " + (v === "auto" ? "added" : v === "planOnly" ? "plan only" : "off"))}
          opts={[{ v: "auto", t: "Add them", d: "A ramp worked out before the first big lift of the day." },
            { v: "planOnly", t: "Plan only", d: "Only the warm-ups your programme wrote." },
            { v: "manual", t: "Off", d: "No warm-up rows at all." }]} />
      </Item>
      <Tog testID="rpe" title="Rate your sets" on={p.rpe !== false} onChange={(v) => pref("rpe", v, v ? "Rating sets on" : "Rating sets off")}
        say="How close to failure each set was, the biggest single input the grade has. Off drops the column: still graded, with less to go on." />
      <Tog testID="po" title="Tell me the number to beat" on={p.overloadTips !== false} onChange={(v) => pref("overloadTips", v, v ? "Number to beat on" : "Number to beat off")}
        say="Before each exercise: last session's best set, and the one change that clears it, a rep or the next load your gear can actually do. Off, last time's sets are still shown and working out what beats them is yours." />
      <Tog testID="picks" title="Relevant research picks" on={p.researchPicks !== false} onChange={(v) => pref("researchPicks", v, v ? "Research picks on" : "Research picks off")}
        say="Up to three papers chosen to match what you have actually been training, with one line saying why. Worked out on this phone: nothing about your training is sent anywhere to produce it. Off, you get everyone's feed, newest first." />
      <Tog testID="askwhy" title="Ask me why" on={askWhyOn(st)} onChange={(v) => edit((s) => setAskWhy(s, v), v ? "Ask me why on" : "Ask me why off")}
        say="One tap to say what went wrong when a set lands well under its target. The answer changes the advice, not just the mark. Off, it logs the set and says nothing." />
    </Card>
    <Card>
      <Label>Over a block</Label>
      <Item title="How fast the number of sets climbs"
        say={p.volClimb === "off" ? "One set per block, whatever happens. Slower to find your number. Speed up while it works adds up to 3 a block instead, easing off when a muscle stops improving."
          : "Adds up to 3 sets a block while a muscle keeps improving, and eases off as soon as it stops. Best for most people. One set at a time is the steadier climb instead."}>
        <Seg label="Set climb" testID="climb" value={p.volClimb === "off" ? "off" : "peak"} onPick={(v) => pref("volClimb", v, v === "off" ? "One set at a time" : "Speeding up while it works")}
          opts={[{ v: "peak", t: "Speed up while it works" }, { v: "off", t: "One set at a time" }]} />
      </Item>
      <Item title="Deload weeks"
        say={p.deloads === "planOnly" ? "Stays quiet, for a programme that schedules its own. Suggest one offers a deload every 6 weeks instead, or earlier if your RPE and check-ins say so."
          : "Offered every 6 weeks, or earlier if your RPE and check-ins say so. Leave it to me stays quiet instead, for a programme that schedules its own."}>
        <Seg label="Deload weeks" testID="deload" value={p.deloads === "planOnly" ? "planOnly" : "auto"} onPick={(v) => pref("deloads", v, v === "auto" ? "Deloads are suggested" : "Deloads are left to you")}
          opts={[{ v: "auto", t: "Suggest one" }, { v: "planOnly", t: "Leave it to me" }]} />
      </Item>
      {/* ramp-back (index.html rmpSettingsHTML): absent means on, so only an explicit false turns it off */}
      <Tog testID="rampback" title="Return-from-break suggestions" on={p.returnFromBreak !== false}
        onChange={(v) => pref("returnFromBreak", v, v ? "Return-from-break suggestions on" : "Return-from-break suggestions off")}
        say="After time away, Element 26 offers to lower the prefilled targets for your next sessions and step them back up. Nothing changes unless you accept it, and your plan and your log are never edited. Off, it stays quiet after a break and you set your own loads; a ramp already running is left alone." />
    </Card>
    <Card>
      <Label>The day order{unilateral ? " and one-limb work" : ""}</Label>
      <Item title="Which day you train" say="Nothing is lost either way: a day you step over stays next in line, and a day you have already trained this cycle stays done.">
        <Seg label="Which day you train" testID="dayorder" value={p.dayOrder === "any" ? "any" : "fixed"}
          onPick={(v) => edit((s) => setDayOrder(s, v as "fixed" | "any"), v === "any" ? "Tap any day on Today to do that one" : "Following your rotation")}
          opts={[{ v: "fixed", t: "Follow the rotation", d: "The plan's order. The next day is the next day." },
            { v: "any", t: "Let me choose", d: "Tap any day on the strip at the top of Today and that is the session you get." }]} />
      </Item>
      {unilateral ? (<>
        <Item title="How a one-limb set is counted">
          <Seg label="One-limb sets" testID="sides" value={p.sides === "matchWeaker" || p.sides === "both" ? p.sides : "separate"}
            onPick={(v) => pref("sides", v, v === "both" ? "A set now covers both limbs" : v === "matchWeaker" ? "Both sides held to the weaker one" : "Each side tracked separately")}
            opts={[{ v: "separate", t: "Separately", d: "Each set is marked L or R and tracked on its own." },
              { v: "matchWeaker", t: "Match weaker", d: "Holds both sides to the weaker one, so the gap closes." },
              { v: "both", t: "Together", d: "One set counts as covering both limbs." }]} />
        </Item>
        {p.sides !== "both" && hasLoggedUnilateral(st) ? (
          <Item title="Which side goes first">
            <Seg label="First side" testID="start" value={p.startSideFlip === false ? "fixed" : "flip"} onPick={(v) => pref("startSideFlip", v === "flip", v === "flip" ? "The first side swaps each cycle" : "Always the right side first")}
              opts={[{ v: "fixed", t: "Always right", d: "Every session opens on the right." }, { v: "flip", t: "Swap each cycle", d: "Alternates, so the fresh set does not always go to the same limb." }]} />
          </Item>) : null}
      </>) : null}
    </Card>
  </>);
}
