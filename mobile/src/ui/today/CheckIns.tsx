/* TODAY'S CHECK-INS, as the web asks them: "turning in?" at night (Good night / Not yet / Don't
   ask at night), the clock-running status, the morning sheet (when you woke, when you went to
   sleep) and the energy question before a workout (five words, Skip). Each answer is a pure
   state edit in rest.ts, handed up as `commit(fn, message)`. */
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { State } from "@element26/core";
import { Button, Card, Label } from "../kit";
import { C, FONT, T } from "../theme";
import { Sheet } from "./Sheet";
import {
  cancelSleep, CI_ENERGY, dontAskAtNight, energyWord, fmtClock, fmtHours, fmtHrs, goodNight, hhmm, logEnergy,
  nightOf, notYet, saveMorning, wokeFromHm,
} from "./rest";

import { DANGER_INK, FS, R, SP } from "../tokens";
export type Commit = (fn: (s: State) => State, message?: string) => void;
const Link = ({ title, onPress, testID }: { title: string; onPress: () => void; testID: string }) => (
  <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={title} onPress={onPress}
    style={{ minHeight: 44, justifyContent: "center", alignItems: "center", paddingHorizontal: SP.md }}>
    <Text style={[T.small, { color: C.text, textDecorationLine: "underline" }]}>{title}</Text>
  </Pressable>
);

/* "turning in?" */
export function SleepSheet({ open, onClose, commit, now }: { open: boolean; onClose: () => void; commit: Commit; now: Date }) {
  return (
    <Sheet open={open} onClose={onClose} testID="sleep-sheet">
      <Text style={T.label}>turning in?</Text>
      <Text style={[T.hero, { fontSize: FS.display, lineHeight: 48, marginVertical: SP.sm }]}>{fmtClock(now.getTime())}</Text>
      <Text style={[T.body, { color: C.dim, marginBottom: SP.lg }]}>
        Tap good night and Element 26 times the night for you. No guessing at a number over breakfast.
      </Text>
      <Button testID="sleep-go" title="Good night" onPress={() => {
        commit((s) => goodNight(s, now), "Good night. Clock started " + fmtClock(now.getTime())); onClose();
      }} />
      <View style={s.alt}>
        <Link testID="sleep-not-yet" title="Not yet" onPress={() => { commit((st) => notYet(st, now)); onClose(); }} />
        <Link testID="sleep-off" title="Don't ask at night" onPress={() => {
          commit((st) => dontAskAtNight(st), "Won't ask at night. Change it in Settings."); onClose();
        }} />
      </View>
    </Sheet>
  );
}

/* the clock is running: a status, with the way out if it was a mistake */
export function SleepRunningSheet({ open, onClose, commit, startedAt, now }:
  { open: boolean; onClose: () => void; commit: Commit; startedAt: number; now: Date }) {
  const hrs = (now.getTime() - startedAt) / 3600e3;
  return (
    <Sheet open={open} onClose={onClose} testID="sleep-running">
      <Text style={T.label}>asleep since</Text>
      <Text style={[T.hero, { fontSize: FS.display, lineHeight: 48, marginVertical: SP.sm }]}>{fmtClock(startedAt)}</Text>
      <Text style={[T.body, { color: C.dim, marginBottom: SP.lg }]}>
        {hrs >= 0.5 ? fmtHrs(hrs) + " so far. " : ""}Open Element 26 when you wake up and it works out the night.
      </Text>
      <Button testID="sleep-close" title="Good night" onPress={onClose} />
      <View style={s.alt}>
        <Link testID="sleep-cancel" title="I'm not asleep, cancel it" onPress={() => { commit((st) => cancelSleep(st), "Sleep clock cancelled"); onClose(); }} />
      </View>
    </Sheet>
  );
}

/* "you woke up at": the night the clock counted, or a first open with no clock */
export function MorningSheet({ open, onClose, commit, pend, now }:
  { open: boolean; onClose: () => void; commit: Commit; pend: number | null; now: Date }) {
  const [wokeHm, setWokeHm] = useState(hhmm(now.getTime()));
  const [bedHm, setBedHm] = useState("");
  const [err, setErr] = useState("");
  const woke = wokeFromHm(wokeHm, now) ?? now.getTime();
  const n = nightOf(pend, bedHm, woke);
  const say = pend != null
    ? n.bad ? "That's before you put the phone down at " + fmtClock(pend) + ". Set a later time."
      : "Down at " + fmtClock(pend) + ", so that's " + fmtHours(n.hours as number) + " of sleep."
    : n.bedAt != null && n.hours != null
      ? "Asleep at " + fmtClock(n.bedAt) + ", so that's " + fmtHours(n.hours) + " of sleep."
      : "The clock wasn't running last night. Tell it when you went to sleep and it can count the night.";
  return (
    <Sheet open={open} onClose={onClose} testID="morning-sheet">
      <Text style={T.label}>you woke up at</Text>
      <Text style={[T.hero, { fontSize: FS.display, lineHeight: 48, marginVertical: SP.sm }]}>{fmtClock(woke)}</Text>
      <Text style={[T.body, { color: C.dim, marginBottom: SP.md }]} testID="morning-say">{say}</Text>
      <Text style={T.small}>Woke up at (hh:mm)</Text>
      <TextInput testID="morning-woke" accessibilityLabel="Woke up at, hours and minutes" value={wokeHm} onChangeText={(t) => { setWokeHm(t); setErr(""); }}
        keyboardType="numbers-and-punctuation" style={s.input} placeholderTextColor={C.faint} />
      {pend == null ? (<>
        <Text style={T.small}>Went to sleep at (hh:mm)</Text>
        <TextInput testID="morning-bed" accessibilityLabel="Went to sleep at, hours and minutes" value={bedHm} onChangeText={(t) => { setBedHm(t); setErr(""); }}
          keyboardType="numbers-and-punctuation" style={s.input} placeholder="23:00" placeholderTextColor={C.faint} />
      </>) : null}
      {err ? <Text style={[T.small, { color: DANGER_INK, marginBottom: SP.sm }]} accessibilityLiveRegion="polite">{err}</Text> : null}
      <Button testID="morning-save" title={n.bad ? "Fix the time first" : "Save"} onPress={() => {
        const r = saveMorning({} as State, now, woke, pend, bedHm);
        if (!r) { setErr("That's before you went to bed."); return; }
        commit((st) => (saveMorning(st, now, woke, pend, bedHm) as { state: State }).state,
          r.hours != null ? "Logged " + fmtHours(r.hours) + " of sleep" : "Morning logged");
        onClose();
      }} />
      <View style={s.alt}>
        <Link testID="morning-skip" title="Skip" onPress={() => { commit((st) => cancelSleep(st)); onClose(); }} />
      </View>
    </Sheet>
  );
}

/* "How's your energy?" before the first set: five words, one tap, Skip */
export function EnergySheet({ open, onDone, commit, now }: { open: boolean; onDone: () => void; commit: Commit; now: Date }) {
  return (
    <Sheet open={open} onClose={onDone} testID="energy-sheet">
      <Text style={T.label}>Before you start</Text>
      <Text style={[T.small, { marginVertical: SP.sm }]}>
        How you feel right now, in one tap. It's what your recovery number is adjusted by, and it's why a flat session gets read as a flat day rather than a bad lift.
      </Text>
      <Text accessibilityRole="header" style={[T.h2, { marginBottom: SP.md }]}>How's your energy?</Text>
      <View style={s.dots}>
        {CI_ENERGY.map((e) => (
          <Pressable key={e.v} testID={"energy-" + e.v} accessibilityRole="button" accessibilityLabel={e.label}
            style={s.dot} onPress={() => { commit((st) => logEnergy(st, now, e.v), energyWord(e.v) + ". Logged."); onDone(); }}>
            <Text style={s.dotText}>{e.label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={s.alt}><Link testID="energy-skip" title="Skip" onPress={onDone} /></View>
    </Sheet>
  );
}
/* the same question, inline on Today: five words, one tap */
export function EnergyCard({ commit, now }: { commit: Commit; now: Date }) {
  return (
    <Card>
      <Label>How's your energy?</Label>
      <Text style={[T.small, { marginBottom: SP.md }]}>One tap. It's what your recovery number is adjusted by.</Text>
      <View style={s.dots}>
        {CI_ENERGY.map((e) => (
          <Pressable key={e.v} testID={"energy-" + e.v} accessibilityRole="button" accessibilityLabel={e.label}
            style={s.dot} onPress={() => commit((st) => logEnergy(st, now, e.v), energyWord(e.v) + ". Logged.")}>
            <Text style={s.dotText}>{e.label}</Text>
          </Pressable>
        ))}
      </View>
    </Card>
  );
}
const s = StyleSheet.create({
  alt: { flexDirection: "row", justifyContent: "center", marginTop: SP.sm, flexWrap: "wrap" },
  input: { fontFamily: FONT, fontSize: FS.strong, color: C.text, backgroundColor: C.card2, borderRadius: R.control, minHeight: 44, paddingHorizontal: SP.md, marginVertical: SP.sm },
  dots: { flexDirection: "row", gap: SP.sm },
  dot: { flex: 1, minHeight: 64, borderRadius: R.control, backgroundColor: C.card2, alignItems: "center", justifyContent: "center", borderWidth: StyleSheet.hairlineWidth, borderColor: C.line },
  dotText: { fontFamily: FONT, fontSize: FS.meta, color: C.text, fontWeight: "600" },
});
