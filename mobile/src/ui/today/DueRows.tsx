/* TODAY'S QUIET CHECKS (lane FG): one hairline row per thing that is due, under the start button (on a rest
   day, under the rest card), in the family of the missed-workout card. Nothing above the start button.
   * "How did that land?" when the engine says muscles are at the end of their recovery window today and the
     hour has come: the sheet asks one tap per muscle, or "Not now".
   * "Weigh-in" / "Tape measurements" when one is due: the Body tab's own weigh-in sheet opens here.
   Every rule is the engine's (./due.ts). The web: soreDueHTML, weighDueHTML. */
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { State } from "@element26/core";
import * as buzz from "../../lib/haptics";
import { Button } from "../kit";
import { HairlineRow } from "../editorial";
import { E, ETYPE } from "../theme";
import { ED, HIT, R, SP } from "../tokens";
import { WeighSheet } from "../body/BodySheets";
import { buildBody, dayOf, saveWeighIn, type WeighInput } from "../body/model";
import { Sheet } from "./Sheet";
import type { Commit } from "./CheckIns";
import { SORE_WORDS, answerSore, skipSore, todayDue } from "./due";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

export function DueRows({ state, commit, now }: { state: State; commit: Commit; now: Date }) {
  const due = useMemo(() => todayDue(state, now), [state, now.getMinutes()]); // eslint-disable-line react-hooks/exhaustive-deps
  const [sore, setSore] = useState(false);
  const [weigh, setWeigh] = useState<string | null>(null);
  const wView = useMemo(() => (weigh ? (buildBody(state, now.getTime()) || { list: [], unit: (state as Any).prefs?.units === "kg" ? "kg" : "lb", now: now.getTime() }) : null),
    [weigh, state]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!due.sore.length && !due.weigh && !sore && !weigh) return null;
  const names = due.sore.map((x) => x.name);
  return (
    <View testID="today-due" style={{ marginTop: SP.xl }}>
      <View style={{ marginHorizontal: ED.gutter, borderTopWidth: ED.hair, borderTopColor: E.hair }} />
      {due.sore.length ? (
        <HairlineRow testID="due-sore" label="How did that land?" value={due.sore.length === 1 ? "one tap" : "one tap each"}
          sub={names.join(", ")} last={!due.weigh} onPress={() => setSore(true)} />
      ) : null}
      {due.weigh ? (
        <HairlineRow testID="due-weigh" label={due.weigh.kind === "tape" ? "Tape measurements" : "Weigh-in"} value={due.weigh.when}
          last onPress={() => setWeigh(dayOf(now.getTime()))} />
      ) : null}
      <SoreSheet open={sore && due.sore.length > 0} first={due.soreFirst} rows={due.sore} onClose={() => setSore(false)}
        onAnswer={(g, v) => {
          buzz.tap();
          const say = answerSore(state, now, g, v).say;   // the words, from what is on screen
          commit((s) => answerSore(s, now, g, v).state, say);
        }}
        onSkip={() => { setSore(false); commit((s) => skipSore(s, now), "Not today then"); }} />
      {wView ? <WeighSheet day={weigh} view={wView as Any} state={state}
        onSave={(d: string, i: WeighInput) => { setWeigh(null); commit((s) => saveWeighIn(s as Any, d, i).state, "Weigh-in saved"); }}
        onDelete={() => setWeigh(null)} onClose={() => setWeigh(null)} /> : null}
    </View>
  );
}

export function SoreSheet({ open, first, rows, onAnswer, onSkip, onClose }:
  { open: boolean; first: boolean; rows: { g: string; name: string }[]; onAnswer: (g: string, v: number) => void; onSkip: () => void; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} testID="sore-sheet">
      <Text accessibilityRole="header" style={[ETYPE.title, { marginBottom: SP.xs }]}>How did that land?</Text>
      <Text style={[ETYPE.callout, { marginBottom: SP.md }]} testID="sore-why">
        {rows.length === 1 ? rows[0].name + " is at the end of its recovery window today. That is when soreness peaks, if it is going to."
          : "These are at the end of their recovery windows today. That is when soreness peaks, if it is going to."}
        {first ? " The time you answer this first one is the time it asks from now on, so the readings compare." : ""}
      </Text>
      {rows.map((r) => (
        <View key={r.g} style={{ paddingVertical: SP.md, borderTopWidth: 1, borderTopColor: E.hair }}>
          <Text style={[ETYPE.bodyStrong, { marginBottom: SP.sm }]}>{r.name}</Text>
          <View style={{ flexDirection: "row", gap: SP.sm }}>
            {SORE_WORDS.map((w, v) => (
              <Pressable key={v} testID={"sore-" + r.g + "-" + v} accessibilityRole="button" accessibilityLabel={r.name + ", " + w}
                onPress={() => onAnswer(r.g, v)}
                style={({ pressed }) => ({ flex: 1, minHeight: HIT, borderRadius: R.control, borderWidth: 1, borderColor: E.hair,
                  alignItems: "center", justifyContent: "center", paddingHorizontal: SP.xs, opacity: pressed ? 0.6 : 1 })}>
                <Text style={[ETYPE.meta, { color: E.ink, textAlign: "center" }]}>{w}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
      <View style={{ alignSelf: "center", marginTop: SP.md }}>
        <Button testID="sore-skip" kind="quiet" title="Not now" onPress={onSkip} />
      </View>
    </Sheet>
  );
}
