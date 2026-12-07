/* TODAY'S CHECK-INS, as the web asks them: "turning in?" at night (Good night / Not yet / Don't
   ask at night), the clock-running status, the morning sheet (when you woke, when you went to
   sleep) and the energy question before a workout (five words, Skip). Each answer is a pure
   state edit in rest.ts, handed up as `commit(fn, message)`. */
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { State } from "@element26/core";
import { Button, Field, GlassCard, PressableScale } from "../kit";
import { ACCENT, C, GLASS, SEM, TYPE } from "../theme";
import { Rise } from "../rb1/motion";
import { Sheet } from "./Sheet";
import {
  cancelSleep, CI_ENERGY, dontAskAtNight, energyWord, fmtClock, fmtHours, fmtHrs, goodNight, hhmm, logEnergy,
  nightOf, notYet, saveMorning, wokeFromHm,
} from "./rest";

import { HIT, R, SP } from "../tokens";
export type Commit = (fn: (s: State) => State, message?: string) => void;
const Link = ({ title, onPress, testID }: { title: string; onPress: () => void; testID: string }) => (
  <PressableScale testID={testID} accessibilityRole="button" accessibilityLabel={title} onPress={onPress} feel="tap"
    contentStyle={{ minHeight: HIT, justifyContent: "center", alignItems: "center", paddingHorizontal: SP.md }}>
    <Text style={[TYPE.callout, { color: ACCENT.ink }]}>{title}</Text>
  </PressableScale>
);
/* the sheets' big clock face and small label */
const Face = ({ label, children }: { label: string; children: string }) => (
  <>
    <Text style={TYPE.caption}>{label}</Text>
    <Text style={[TYPE.display, { marginVertical: SP.sm }]}>{children}</Text>
  </>
);

/* "turning in?" */
export function SleepSheet({ open, onClose, commit, now }: { open: boolean; onClose: () => void; commit: Commit; now: Date }) {
  return (
    <Sheet open={open} onClose={onClose} testID="sleep-sheet">
      <Face label="turning in?">{fmtClock(now.getTime())}</Face>
      <Text style={[TYPE.callout, { marginBottom: SP.lg }]}>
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
      <Face label="asleep since">{fmtClock(startedAt)}</Face>
      <Text style={[TYPE.callout, { marginBottom: SP.lg }]}>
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
      <Face label="you woke up at">{fmtClock(woke)}</Face>
      <Text style={[TYPE.callout, { marginBottom: SP.md }]} testID="morning-say">{say}</Text>
      <Field label="Woke up at (hh:mm)" testID="morning-woke" accessibilityLabel="Woke up at, hours and minutes" value={wokeHm} onChangeText={(t) => { setWokeHm(t); setErr(""); }}
        keyboardType="numbers-and-punctuation" />
      {pend == null ? (
        <Field label="Went to sleep at (hh:mm)" testID="morning-bed" accessibilityLabel="Went to sleep at, hours and minutes" value={bedHm} onChangeText={(t) => { setBedHm(t); setErr(""); }}
          keyboardType="numbers-and-punctuation" placeholder="23:00" />
      ) : null}
      {err ? <Text style={[TYPE.caption, { color: SEM.bad.ink, marginBottom: SP.sm }]} accessibilityLiveRegion="polite">{err}</Text> : null}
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
      <Text style={TYPE.caption}>Before you start</Text>
      <Text style={[TYPE.callout, { marginVertical: SP.sm }]}>
        How you feel right now, in one tap. It's what your recovery number is adjusted by, and it's why a flat session gets read as a flat day rather than a bad lift.
      </Text>
      <Text accessibilityRole="header" style={[TYPE.title, { marginBottom: SP.md }]}>How's your energy?</Text>
      <Dots commit={commit} now={now} after={onDone} />
      <View style={s.alt}><Link testID="energy-skip" title="Skip" onPress={onDone} /></View>
    </Sheet>
  );
}
/* the same question, inline on Today: five words, one tap */
/* five words, one tap: glass tiles that dip under the thumb */
function Dots({ commit, now, after }: { commit: Commit; now: Date; after?: () => void }) {
  return (
    <View style={s.dots}>
      {CI_ENERGY.map((e) => (
        <PressableScale key={e.v} testID={"energy-" + e.v} accessibilityRole="button" accessibilityLabel={e.label} feel="select" style={{ flex: 1 }}
          contentStyle={s.dot} onPress={() => { commit((st) => logEnergy(st, now, e.v), energyWord(e.v) + ". Logged."); after?.(); }}>
          <Text style={s.dotText} numberOfLines={1} adjustsFontSizeToFit>{e.label}</Text>
        </PressableScale>
      ))}
    </View>
  );
}
/* the same question, inline on Today: five words, one tap */
export function EnergyCard({ commit, now }: { commit: Commit; now: Date }) {
  return (
    <Rise index={3}>
      <GlassCard blur={false}>
        <Text accessibilityRole="header" style={[TYPE.headline, { marginBottom: SP.xs }]}>How's your energy?</Text>
        <Text style={[TYPE.callout, { marginBottom: SP.md }]}>One tap. It's what your recovery number is adjusted by.</Text>
        <Dots commit={commit} now={now} />
      </GlassCard>
    </Rise>
  );
}
const s = StyleSheet.create({
  alt: { flexDirection: "row", justifyContent: "center", marginTop: SP.sm, flexWrap: "wrap" },
  dots: { flexDirection: "row", gap: SP.sm },
  dot: { minHeight: 64, borderRadius: R.inner, borderCurve: "continuous", backgroundColor: GLASS.regular.tint, alignItems: "center", justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth, borderColor: GLASS.regular.border, paddingHorizontal: SP.xs },
  dotText: { ...TYPE.callout, color: C.text, fontWeight: "600" },
});
