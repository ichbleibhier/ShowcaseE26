/* REMINDERS, ON THIS PHONE (lane RM, owner decision #7). A full-screen sheet; the lead adds the row in
   Settings that opens it. Editorial look: flat near-black, cream ink, hairlines, the display word
   "reminders.", one cream primary at most (only while reminders are off).

   What it shows is the web's Reminders card (index.html pushCardHTML) in the phone's words: off, a
   plain account of what you get and one button; on, the three switches, the hour, and for each one
   what it will say and when, before it ever arrives. Refused in iOS Settings: what to change there. */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Linking, Modal, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { State } from "@element26/core";
import { useApp } from "../../state/AppState";
import { PressableScale, Toggle } from "../kit";
import { E, ETYPE } from "../theme";
import { ED, HIT, SP } from "../tokens";
import { announce, useLargeText } from "../a11y";
import { DisplayWord, PrimaryButton, SecondaryButton, SectionLabel } from "../editorial";
import { applyReminders, remindersFor, setBed, setHour, setTrain, setWake, shiftHour, sleepOff, sleepSwitchRefusal, turnOff, turnOn, type Status } from "./control";
import { predictedWake, type Reminder } from "./schedule";

export interface RemindersSheetProps { visible: boolean; onClose: () => void; now?: () => number }

/* "Today at 6:00 PM" / "Tomorrow at 6:00 PM" / "Thursday at 6:00 PM" (the web's fmtWhen) */
export function fmtWhen(ms: number, now: number): string {
  const d = new Date(ms), n = new Date(now);
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const days = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime()) / 86400000);
  if (days === 0) return "Today at " + time;
  if (days === 1) return "Tomorrow at " + time;
  return d.toLocaleDateString(undefined, { weekday: "long" }) + " at " + time;
}
const hmWords = (hm: string) => { const [h, m] = hm.split(":").map(Number); const d = new Date(2000, 0, 1, h, m); return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); };

const DENIED = "Notifications for Element 26 are turned off in iOS Settings, so nothing can be shown. Open Settings, tap Notifications, then Element 26, and turn on Allow Notifications.";
const UNAVAILABLE = "This copy of the app can't show notifications. Nothing has been scheduled.";

export function RemindersSheet({ visible, onClose, now = Date.now }: RemindersSheetProps) {
  const { state, replaceState } = useApp();
  const insets = useSafeAreaInsets();
  const large = useLargeText();
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const refresh = useCallback(async (st: State) => {
    const r = await applyReminders(st, now());
    setStatus(r.status);
    return r;
  }, [now]);
  /* on opening, and after every change to the state while open: what iOS says, and the schedule redone */
  useEffect(() => { if (visible) { setMsg(""); refresh(state); } }, [visible, state, refresh]);

  const on = status === "granted";
  const plan: Reminder[] = useMemo(() => { if (!on) return []; try { return remindersFor(state, now()); } catch { return []; } }, [on, state, now]);
  const at = (k: string) => plan.find((r) => r.kind === k) || null;
  const s: any = state || {};
  const off = sleepOff(state);
  const wake = predictedWake(state);
  const count = on ? [s.remindAt, s.remindBed && !off, s.remindWake && !off && !!wake].filter(Boolean).length : 0;

  const say = (t: string) => { setMsg(t); announce(t); };
  const start = async () => {
    setBusy(true);
    try {
      const r = await turnOn(replaceState, state, now());
      setStatus(r.status);
      if (r.status === "granted") say(r.count ? `Reminders on. ${r.count === 1 ? "One is" : r.count + " are"} scheduled on this phone.` : "Reminders on.");
      else { setMsg(""); announce(r.status === "unavailable" ? UNAVAILABLE : DENIED); }   // the blocked panel already says it
    } finally { setBusy(false); }
  };
  const stop = async () => { setBusy(true); try { await turnOff(); setStatus("off"); say("Reminders off. Nothing is scheduled on this phone."); } finally { setBusy(false); } };
  const edit = async (fn: (s: State) => State) => { await replaceState(fn); };
  const flip = async (which: "train" | "bed" | "wake", v: boolean) => {
    if (v && which !== "train") { const no = sleepSwitchRefusal(state, which); if (no) { say(no); return; } }
    await edit(which === "train" ? setTrain(v) : which === "bed" ? setBed(v) : setWake(v));
  };
  const hour = String(s.remindAt || "18:00");
  const move = async (delta: number) => { const hm = shiftHour(hour, delta); await edit(setHour(hm)); announce("Training reminder at " + hmWords(hm)); };

  const preview = (r: Reminder | null, none: string, note?: string) => r
    ? <Text style={[ETYPE.callout, { marginTop: SP.xs }]} testID={"rm-preview-" + r.kind}>{fmtWhen(r.at, now())}{note ? ", " + note : ""}: “{r.title}” {r.body}</Text>
    : <Text style={[ETYPE.callout, { marginTop: SP.xs }]}>{none}</Text>;

  /* a row: what it is, what it does, its switch; then whatever belongs under it */
  const row = (id: string, title: string, sub: string, value: boolean, onChange: (v: boolean) => void, under: ReactNode, last?: boolean) => (
    <View style={{ paddingVertical: ED.rowPad, borderBottomWidth: last ? 0 : 1, borderBottomColor: E.hair }}>
      <View style={{ flexDirection: large ? "column" : "row", alignItems: large ? "flex-start" : "center" }}>
        <View style={{ flex: large ? undefined : 1, marginRight: large ? 0 : SP.md }}>
          <Text style={ETYPE.bodyStrong}>{title}</Text>
          <Text style={[ETYPE.label, { marginTop: 2 }]}>{sub}</Text>
        </View>
        <View style={{ marginTop: large ? SP.sm : 0 }}>
          <Toggle value={value} onValueChange={onChange} label={title} testID={"rm-" + id} disabled={busy} />
        </View>
      </View>
      {under}
    </View>
  );

  const stepper = (
    <View style={{ flexDirection: "row", alignItems: "center", marginTop: SP.sm, flexWrap: "wrap" }}
      accessible accessibilityRole="adjustable" accessibilityLabel="Training reminder time" accessibilityValue={{ text: hmWords(hour) }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => move(e.nativeEvent.actionName === "increment" ? 15 : -15)} testID="rm-hour">
      <StepBtn text="−15" onPress={() => move(-15)} testID="rm-hour-minus" />
      <Text style={[ETYPE.numXS, { marginHorizontal: SP.lg, minWidth: 96, textAlign: "center" }]} testID="rm-hour-value">{hmWords(hour)}</Text>
      <StepBtn text="+15" onPress={() => move(15)} testID="rm-hour-plus" />
    </View>
  );

  const offBody = (
    <View style={{ paddingHorizontal: ED.gutter }}>
      <Text style={[ETYPE.body, { color: E.ink2 }]}>Up to three a day, worked out on this phone from your plan and your nights: which session is up, at an hour you choose; when to start the sleep clock; and a morning check-in to log the night. Nothing is sent to a server, and each one has its own switch.</Text>
      <Text style={[ETYPE.label, { marginTop: SP.md }]}>Turning them on asks iOS for permission first. Nothing is scheduled until it says yes.</Text>
      <View style={{ marginTop: SP.xl }}><PrimaryButton title="Turn on reminders" onPress={start} disabled={busy} testID="rm-on" block /></View>
    </View>
  );
  const blocked = status === "denied" || status === "unavailable";
  const blockedBody = (
    <View style={{ paddingHorizontal: ED.gutter }}>
      <Text style={ETYPE.body} testID="rm-denied">{status === "unavailable" ? UNAVAILABLE : DENIED}</Text>
      {status === "denied" ? <View style={{ marginTop: SP.lg }}><SecondaryButton title="Open Settings" onPress={() => { Linking.openSettings().catch(() => {}); }} testID="rm-settings" /></View> : null}
      <View style={{ marginTop: SP.sm }}><SecondaryButton title="Check again" onPress={() => refresh(state)} testID="rm-recheck" /></View>
    </View>
  );
  const onBody = (
    <View style={{ paddingHorizontal: ED.gutter }}>
      <Text style={[ETYPE.callout]} accessibilityLiveRegion="polite" testID="rm-count">
        {count === 0 ? "Reminders are on, but none of the three are. Each one is switched on its own below." : `${count} of 3 on. Nothing arrives that isn't listed here.`}
      </Text>
      <SectionLabel style={{ marginHorizontal: 0, marginTop: SP.xl }}>Training</SectionLabel>
      {row("train", "Which session is up", "At an hour you choose. Skipped on a day you've already trained.", !!s.remindAt, (v) => flip("train", v),
        s.remindAt ? <>{stepper}{preview(at("train"), "Pick a time.")}</> : null)}
      <SectionLabel style={{ marginHorizontal: 0, marginTop: SP.xl }}>Bedtime</SectionLabel>
      {row("bed", "Start the sleep clock", `At ${off ? "your night-start time" : hmWords(String((s.prefs && s.prefs.sleepTime) || "22:30"))}, the hour the app already treats as your night. Not sent on a night you've already answered.`,
        !!s.remindBed && !off, (v) => flip("bed", v),
        off ? <Text style={[ETYPE.callout, { marginTop: SP.xs }]}>Sleep tracking is off, so there's nothing to remind you about.</Text> : s.remindBed ? preview(at("bed"), "Off.") : null)}
      <SectionLabel style={{ marginHorizontal: 0, marginTop: SP.xl }}>Morning</SectionLabel>
      {row("wake", "The morning check-in", "To log the night while you still remember it. The time comes from the mornings you've logged, so there's no alarm to set.",
        !!s.remindWake && !off && !!wake, (v) => flip("wake", v),
        off ? <Text style={[ETYPE.callout, { marginTop: SP.xs }]}>Sleep tracking is off, so there's nothing to remind you about.</Text>
          : !wake ? <Text style={[ETYPE.callout, { marginTop: SP.xs }]} testID="rm-wake-wait">Not yet. It needs 3 logged mornings before it will guess a time, and it won't guess before then.</Text>
          : s.remindWake ? preview(at("wake"), "Off.", "worked out from " + wake.why) : null, true)}
      <Text style={[ETYPE.label, { marginTop: SP.lg }]}>Focus modes and Low Power Mode can hold these back; that is iOS, not the app. The rest alarm is separate and stays as you set it.</Text>
      <View style={{ marginTop: SP.lg }}><SecondaryButton title="Turn off all reminders" onPress={stop} disabled={busy} testID="rm-off" /></View>
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="fullScreen">
      <View style={{ flex: 1, backgroundColor: E.bg }} testID="rm-sheet">
        <View style={{ paddingTop: insets.top + SP.sm, paddingHorizontal: ED.gutter, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={ETYPE.title} accessibilityRole="header">Reminders</Text>
          <PressableScale testID="rm-close" accessibilityRole="button" accessibilityLabel="Close reminders" onPress={onClose}
            contentStyle={{ minHeight: HIT, minWidth: HIT, justifyContent: "center", alignItems: "flex-end" }}>
            <Text style={ETYPE.button}>Done</Text>
          </PressableScale>
        </View>
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 48 }}>
          <View style={{ paddingHorizontal: ED.gutter, paddingTop: SP.lg, paddingBottom: SP.lg }}>
            <DisplayWord word="reminders" size="m" testID="rm-word" />
            <Text style={[ETYPE.meta, { marginTop: SP.sm }]} testID="rm-state">
              {status == null ? "Checking…" : on ? "On, on this phone" : blocked ? "Blocked in iOS Settings" : "Off"}
            </Text>
          </View>
          {status == null ? null : on ? onBody : blocked ? blockedBody : offBody}
          {msg ? <Text style={[ETYPE.callout, { color: E.ink, marginTop: SP.lg, marginHorizontal: ED.gutter }]} accessibilityLiveRegion="polite" testID="rm-msg">{msg}</Text> : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

function StepBtn({ text, onPress, testID }: { text: string; onPress: () => void; testID: string }) {
  return (
    <PressableScale testID={testID} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" onPress={onPress}
      contentStyle={{ minHeight: HIT, minWidth: HIT, paddingHorizontal: SP.md, borderRadius: HIT / 2, borderWidth: 1, borderColor: E.ink3, alignItems: "center", justifyContent: "center" }}>
      <Text style={ETYPE.button}>{text}</Text>
    </PressableScale>
  );
}
