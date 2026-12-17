/* WHAT DOES THIS BAR WEIGH, and BRING THE OLD NUMBERS OVER (index.html openBarModal and
   openBarModeConvert). The first is asked mid-session, from the name of the lift you are on: one
   number for the one bar that lift uses, the same preference Settings edits, and it says so,
   because a heavier bar is a fact about where you train from now on and not about today. The
   second follows switching between "bar and plates" and "plates only", and is the only thing in
   the app that rewrites what you already logged, so it says what it will change before it does. */
import { useState } from "react";
import { Text, View } from "react-native";
import { Button, Chip, Field } from "../kit";
import { ETYPE } from "../theme";
import { SP } from "../tokens";
import { Sheet } from "./Sheet";
import type { BarFacts, ConvertFacts } from "./barkit";

/* The bars and carriages that exist, then a box behind "Something else" for the ones that do not.
   A chip saves at once (the web fills the box and presses Save); typing saves on Save. `onSave` gets
   the text the web would have had in its box ("" clears). */
export function BarSheet({ facts, onSave, onClose }: { facts: BarFacts; onSave: (raw: string) => void; onClose: () => void }) {
  const [other, setOther] = useState(facts.otherOn);
  const [text, setText] = useState(facts.current == null ? "" : String(facts.current));
  const label = (v: number) => `${v} ${facts.unit}`;
  return (
    <Sheet testID="bar-sheet" title={facts.title} sub={facts.blurb} onClose={onClose}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm, marginBottom: SP.md }}>
        {facts.choices.map((v) => (
          <Chip key={v} big testID={`bar-pick-${v}`} on={facts.current === v} label={label(v)} onPress={() => onSave(String(v))}>{label(v)}</Chip>
        ))}
        <Chip big testID="bar-pick-other" on={other} label={other && facts.current != null && facts.otherOn ? `Something else, ${label(facts.current)}` : "Something else"}
          onPress={() => setOther(true)}>{facts.otherOn && facts.current != null ? label(facts.current) : "Something else"}</Chip>
      </View>
      {other ? (
        <Field testID="bar-input" label={facts.inputLabel} keyboardType="decimal-pad" autoFocus value={text} placeholder={facts.placeholder}
          accessibilityLabel={facts.inputLabel} onChangeText={(v) => setText(v.replace(",", "."))} />
      ) : null}
      <Button testID="bar-save" title="Save" onPress={() => onSave(other ? text : String(facts.current == null ? "" : facts.current))} />
      <Button testID="bar-cancel" kind="quiet" title="Cancel" onPress={onClose} />
    </Sheet>
  );
}

/* "Bring the old numbers over?" Nothing about what you lifted changes, only the number written for
   it. `onGo` converts; `onLeave` keeps the log as it is (new sessions use the new convention). */
export function ConvertSheet({ facts, onGo, onLeave }: { facts: ConvertFacts; onGo: () => void; onLeave: () => void }) {
  const { sets, plans, skipped } = facts;
  const lead = `You now write loads down as ${facts.word}. `;
  const logged = sets
    ? `${sets} logged set${sets === 1 ? " is" : "s are"} still written as ${facts.other}`
    : "Nothing logged needs changing";
  const plan = plans ? `, and ${plans} prescribed load${plans === 1 ? "" : "s"} in your programme` : "";
  const skip = skipped ? ` ${skipped} exercise${skipped === 1 ? " is" : "s are"} left alone, because taking the bar off would leave a load of nothing.` : "";
  return (
    <Sheet testID="convert-sheet" title="Bring the old numbers over?" sub={lead + logged + plan + "."} onClose={onLeave}>
      <Text testID="convert-says" style={[ETYPE.callout, { marginBottom: SP.lg }]}>
        Nothing about what you lifted changes, only the number written for it. {facts.to === "total"
          ? "Each one gains the weight of the bar it was done on."
          : "Each one loses it."} Switch back and convert again and every figure returns.{skip}
      </Text>
      <Button testID="convert-go" title={`Convert ${sets ? `${sets} set${sets === 1 ? "" : "s"}` : "the plan"}`} onPress={onGo} />
      <Button testID="convert-leave" kind="quiet" title="Leave the log alone" onPress={onLeave} />
    </Sheet>
  );
}
