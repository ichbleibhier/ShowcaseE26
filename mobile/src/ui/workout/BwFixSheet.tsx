/* COUNT YOURSELF IN (index.html openBwFix). On a dip or a pull-up you are most of the load. A set
   logged with only what was on the belt (or 0 when there was nothing on it) is missing you, and its
   estimated max has read low ever since. The sheet shows the damage before it touches anything:
   which movements, how many sets, and a few of the changes, then does it on the one button. The
   weight used is the weigh-in nearest each session's day, not today's (the engine's bwFixWeightAt). */
import { useMemo, useState } from "react";
import { Text, View } from "react-native";
import { Button, Chip } from "../kit";
import { E, ETYPE } from "../theme";
import { ED, SP } from "../tokens";
import { Sheet } from "./Sheet";
import type { BwFixFacts, BwFixPreview } from "./barkit";

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/* `preview(keys)` is the engine's candidate list for the movements picked, `fmt` its fmtLoad, `dateWord`
   its fmtDateShort; all passed in so the sheet holds no rule. Every movement starts picked, as the web has it. */
export function BwFixSheet({ facts, preview, fmt, dateWord, onGo, onClose }: {
  facts: BwFixFacts; preview: (keys: string[]) => BwFixPreview; fmt: (n: number) => string; dateWord: (d: string) => string;
  onGo: (keys: string[]) => void; onClose: () => void;
}) {
  const [picked, setPicked] = useState<string[]>(() => facts.moves.map((m) => m.key));
  const pv = useMemo(() => preview(picked), [preview, picked]);
  const toggle = (k: string) => setPicked(picked.includes(k) ? picked.filter((x) => x !== k) : [...picked, k]);
  return (
    <Sheet testID="bwfix-sheet" title="Count yourself in" onClose={onClose}
      sub="On a dip or a pull-up you are most of the load. If you logged only what was on the belt (or 0 when there was nothing on it), these sets are missing you, and their estimated maxes have read low ever since. Your weight on the day is used for each one, not today's.">
      {!facts.haveWeight ? (
        <Text testID="bwfix-noweight" style={ETYPE.callout}>No weigh-in on record, so there is no figure to add. Log one under You on the Body tab first.</Text>
      ) : !facts.moves.length ? (
        <Text testID="bwfix-none" style={ETYPE.callout}>Nothing logged needs it. Every bodyweight movement in your log already counts you.</Text>
      ) : <>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm, marginBottom: SP.lg }}>
          {facts.moves.map((m) => {
            const on = picked.includes(m.key);
            const words = `${plural(m.sets, "set")} across ${plural(m.sessions, "session")}`;
            return <Chip key={m.key} big on={on} testID={`bwfix-move-${m.key}`} label={`${m.name}, ${words}${on ? ", picked" : ""}`} onPress={() => toggle(m.key)}>{m.name}</Chip>;
          })}
        </View>
        {pv.cands.length ? <>
          <Text testID="bwfix-count" style={[ETYPE.bodyStrong, { marginBottom: SP.xs }]} accessibilityRole="header">
            {plural(pv.cands.length, "set")} across {plural(pv.sessions, "session")}</Text>
          {pv.sample.map((c, i) => (
            <View key={i} testID={`bwfix-row-${i}`} accessible accessibilityLabel={`${c.name}, ${dateWord(c.date)}, ${fmt(c.from)} becomes ${fmt(c.to)}`}
              style={{ flexDirection: "row", justifyContent: "space-between", gap: SP.md, paddingVertical: SP.sm, borderBottomWidth: ED.hair, borderBottomColor: E.hair }}>
              <Text style={[ETYPE.body, { flexShrink: 1 }]}>{c.name} <Text style={ETYPE.label}>{dateWord(c.date)}</Text></Text>
              <Text style={ETYPE.body}><Text style={{ color: E.ink3, textDecorationLine: "line-through" }}>{fmt(c.from)}</Text> to <Text style={ETYPE.bodyStrong}>{fmt(c.to)}</Text></Text>
            </View>
          ))}
          {pv.cands.length > pv.sample.length ? <Text testID="bwfix-more" style={[ETYPE.label, { marginTop: SP.sm }]}>and {pv.cands.length - pv.sample.length} more</Text> : null}
          <View style={{ marginTop: SP.lg }}>
            <Button testID="bwfix-go" title={`Fix ${plural(pv.cands.length, "set")}`} onPress={() => onGo(picked)} />
          </View>
        </> : <Text testID="bwfix-nothing" style={[ETYPE.callout, { marginTop: SP.sm }]}>Nothing selected.</Text>}
      </>}
      <Button testID="bwfix-cancel" kind="quiet" title="Cancel" onPress={onClose} />
    </Sheet>
  );
}
