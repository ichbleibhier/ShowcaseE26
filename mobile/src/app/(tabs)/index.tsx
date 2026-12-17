/* TODAY. The day's workout from the shared schedule (core.todaysWorkoutId, the web's own
   rule), under the original pre-rendered glass for that day (D-017). */
import { useEffect, useMemo, useRef, useState } from "react";
import { AppState as RNAppState, Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import * as buzz from "../../lib/haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { dayName, todayStr, todaysWorkoutId } from "@element26/core";
import { useApp } from "../../state/AppState";
import { planFor } from "../../lib/workout";
import { Hero } from "../../ui/Hero";
import { GLASS_DAY } from "../../ui/heroes";
import { CycleStrip } from "../../ui/today/CycleStrip";
import { Button, Chip, Empty, GlassCard, Rise, Row, Toast } from "../../ui/kit";
import { C, T } from "../../ui/theme";
import { RestDay, TakeRest } from "../../ui/today/RestDay";
import { EnergyCard, MorningSheet, SleepRunningSheet, SleepSheet, type Commit } from "../../ui/today/CheckIns";
import { RampBand, RampOfferSheet } from "../../ui/rampback/RampBack";
import { rampOffer, rampTick, type RampOffer } from "../../ui/rampback/model";
import { energyDue, morningDue, restToday, sleepAskedToday, sleepNow, sleepRunning, markAsked, dropSleep } from "../../ui/today/rest";
import { BriefColumns, PillStrip, briefOf, dayOf } from "../../ui/today/Brief";
import { GearIcon } from "../../ui/NavIcons";
import { announce, joinLabel, repsSpoken, useAnnounceOnReturn } from "../../ui/a11y";

import { FS, GAP, GUTTER, R, SP } from "../../ui/tokens";
import { TYPE } from "../../ui/theme";
import { useTabInset } from "../../ui/inset";
import { schedOnOpen, schedToday } from "../../ui/today/sched";
import { SchedUndo } from "../../ui/today/SchedCard";
import { DueRows } from "../../ui/today/DueRows";
import { Notes } from "../../ui/today/Notes";
import { Tour } from "../../ui/tour/Tour";
import { markTourDone, tourSeen } from "../../ui/tour/tour";
import { InjuryAskSheet, PriorAskSheet, PushSheet, StreakRow } from "../../ui/notice/Asks";
import { injuryAsk, priorAskDue, pushAskDue, streakView, type InjuryAsk } from "../../ui/notice/model";
import { readPushFlags, writePushFlags } from "../../ui/notice/flags";
import { isOn } from "../../ui/reminders";
import { permission } from "../../ui/reminders/notify";
const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
export default function Today() {
  const tabInset = useTabInset();
  const { state, active, begin, replaceState } = useApp();
  const [tick, setTick] = useState(0);            // the minute: moves the night window and the morning
  const [keepRest, setKeepRest] = useState(false);
  const [sheet, setSheet] = useState<"" | "sleep" | "running" | "morning">("");
  const auto = useRef(false);
  const now = new Date();
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 60000); return () => clearInterval(t); }, []);
  const commit: Commit = (fn, message) => { void replaceState(fn); if (message) announce(message, { queue: true }); };
  const insets = useSafeAreaInsets();
  const hasPlan = !!state.program && Object.keys(state.program as object).length > 0;
  const wid = hasPlan ? todaysWorkoutId(state as any) : undefined;
  const done = (state.sessions || []).find((s) => s.date === todayStr() && (!wid || s.workoutId === wid));
  const plan = wid ? planFor(state, wid) : [];
  const name = wid ? dayName(state as any, wid) : "";
  /* the engine runs once per state and minute, not once per render */
  const facts = useMemo(() => hasPlan
    ? { view: restToday(state, now), night: sleepNow(state, now), energy: energyDue(state, now) }
    : { view: null, night: false, energy: false },
  [state, hasPlan, tick]);  // eslint-disable-line react-hooks/exhaustive-deps
  const view = facts.view;
  /* lane AS: the missed workout, live (docs/native/scheduling). On open and on coming back from the
     background the days that went by are recorded and a same-days week rolls over, as on the web. */
  const sched = useMemo(() => schedToday(state, now), [state, tick]);  // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const run = () => { void replaceState((s) => schedOnOpen(s, new Date()) || s); };
    run();
    const sub = RNAppState.addEventListener("change", (a) => { if (a === "active") { run(); setTick((x) => x + 1); } });
    return () => sub.remove();
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps
  const brief = useMemo(() => (hasPlan && wid ? briefOf(state, wid, plan, now) : { left: null, right: null }),
    [state, wid, hasPlan, tick]);  // eslint-disable-line react-hooks/exhaustive-deps
  const resting = !!view && view.restToday && !active;
  const night = facts.night;
  const running = sleepRunning(state);
  const pendAt: number | null = running ? (state as any).sleepPend.startedAt : null;
  /* On open, once: the morning sheet when the clock ran a night (or a first open before noon),
     else "turning in?" in the night window. The web's openingPrompts(). */
  /* lane FG: the first-run tour, once, before anything else is asked (the web starts it after onboarding) */
  const [tour, setTour] = useState(false);
  useEffect(() => {
    if (!hasPlan || auto.current || active) return;
    auto.current = true;
    if (!tourSeen(state)) { setTour(true); return; }
    if (state.prefs && (state.prefs as any).sleepPrompt === false) return;
    const m = morningDue(state, now);
    if (m.kind === "drop") { void replaceState((s) => dropSleep(s)); return; }
    if (m.kind === "clock") { void replaceState((s) => markAsked(s, now)); setSheet("morning"); return; }
    if (night && !sleepAskedToday(state, now)) { void replaceState((s) => ({ ...(s as any), sleepAsked: todayStr(now) })); setSheet("sleep"); return; }
    if (m.kind === "open") { void replaceState((s) => markAsked(s, now)); setSheet("morning"); }
  }, [hasPlan]);  // eslint-disable-line react-hooks/exhaustive-deps
  /* COMING BACK FROM A BREAK. The offer arrives by itself, once per break, rather than
     waiting to be found in Settings: that is the only moment it is any use. A break taken
     while a plan was running ends that plan on the copy, so that copy is written back
     whether or not the offer is taken up. A plan whose time is up finishes here too. */
  const [offer, setOffer] = useState<RampOffer | null>(null);
  const rampAsked = useRef(false);
  useEffect(() => {
    if (!hasPlan || rampAsked.current || active) return;
    rampAsked.current = true;
    void replaceState((s) => rampTick(s, new Date()) || s);
    const r = rampOffer(state, now);
    if (r.offer) { if (r.offer.fresh) void replaceState(() => r.state); setOffer(r.offer); }
  }, [hasPlan]);  // eslint-disable-line react-hooks/exhaustive-deps
  /* lane TODAY: the three questions the web asks on the way in, below the hero and one per open, in the web's
     order (index.html render: the injury question, then the training-age question; openingPrompts: the push offer).
     400 ms after the screen is up and never over another sheet, as the web waits and checks for an open modal. */
  const [ask, setAsk] = useState<"" | "injury" | "prior" | "push">("");
  const [injury, setInjury] = useState<InjuryAsk | null>(null);
  const [say, setSay] = useState("");
  const asked = useRef(false);
  const busy = useRef(false);
  busy.current = sheet !== "" || tour || !!offer || !!active;
  const stateRef = useRef(state);
  stateRef.current = state;
  useEffect(() => {
    if (!hasPlan || asked.current) return;
    asked.current = true;
    /* no cleanup on purpose: a dev double-run of this effect would clear the timer and the ref would then forbid a
       second one, so the question would never be asked. A late setState on a left screen is harmless. */
    setTimeout(async () => {
      if (busy.current) return;
      const st = stateRef.current, at = new Date();
      const q = injuryAsk(st, at);
      if (q) { setInjury(q); setAsk("injury"); return; }
      if (priorAskDue(st)) { setAsk("prior"); return; }
      const f = await readPushFlags();
      if (f.never || f.asked === todayStr(at) || busy.current) return;
      const perm = await permission();
      if (pushAskDue({ hasPlan: true, on: await isOn(), never: f.never, asked: f.asked, blocked: perm === "denied" || perm === "unavailable" }, at)) {
        await writePushFlags({ asked: todayStr(at) });
        setAsk("push");
      }
    }, 400);
  }, [hasPlan]);  // eslint-disable-line react-hooks/exhaustive-deps
  /* a line of feedback the web shows as a toast */
  const tell = (m: string) => { setSay(m); announce(m, { queue: true }); setTimeout(() => setSay(""), 3200); };
  const askCommit: Commit = (fn, message) => { void replaceState(fn); if (message) tell(message); };
  const streak = useMemo(() => (hasPlan ? streakView(state, now) : null), [state, hasPlan, tick]);  // eslint-disable-line react-hooks/exhaustive-deps
  const go = async () => { if (!active && wid) await begin(wid); router.push("/workout"); };
  /* the web asks energy as the session opens; on the phone it sits on the card, one tap, never in the way of Start */
  const askEnergy = hasPlan && !resting && !done && facts.energy;
  void tick;
  const status = done ? "Done today" : active ? "In progress" : "Today";
  /* back from Workout the card's state may have changed: say it once (not the exercise list) */
  useAnnounceOnReturn(hasPlan ? status : "", joinLabel([status, name]));
  const word = wid ? name.toLowerCase() + "." : "today.";
  return (
    <>
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: tabInset }}>
      <View style={{ paddingTop: insets.top }}>
        <Hero art={wid ? GLASS_DAY[wid] : null} word={word} height={wid && GLASS_DAY[wid] ? 520 : 220} />
        {/* Settings lives here, not in the tab bar: the web's gear in Today's header
            (index.html todaySettings, "SETTINGS LIVES HERE NOW"). 44-pt target. */}
        <Pressable testID="open-settings" accessibilityRole="button" accessibilityLabel="Settings"
          onPress={() => { buzz.tap(); router.push("/settings"); }} hitSlop={6}
          style={{ position: "absolute", top: insets.top + SP.sm, right: SP.md, width: 44, height: 44, borderRadius: R.pill,
            alignItems: "center", justifyContent: "center" }}>
          <GearIcon color={C.text} />
        </Pressable>
        {/* the web's header: the word "today" and the date, over the art */}
        <View accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden pointerEvents="none"
          style={{ position: "absolute", top: insets.top + SP.sm, left: SP.xl, right: 64, minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={[T.h2, { textTransform: "lowercase" }]}>today</Text>
          <Text style={[T.small, { fontSize: FS.meta, color: C.dim, textTransform: "lowercase" }]} numberOfLines={1}>{DAYS[now.getDay()]} {now.getDate()} {MONTHS[now.getMonth()]}{hasPlan && dayOf(state, now) ? " · " + dayOf(state, now) : ""}</Text>
        </View>
      </View>
      {hasPlan && !resting ? <View style={{ position: "absolute", left: 0, right: 0, top: insets.top + 64 }}><PillStrip state={state} now={now} /></View> : null}
      {night || running ? (
        <View style={{ alignSelf: "flex-end", marginRight: GUTTER, marginTop: SP.sm }}>
          <Chip big testID="today-moon" tone={running ? "accent" : "plain"} label={running ? "Sleep clock running, tap to check" : "Going to sleep"}
            onPress={() => setSheet(running ? "running" : "sleep")}>{running ? "Asleep ●" : "Sleep ○"}</Chip>
        </View>
      ) : null}
      {resting && view ? (
        <RestDay state={state} view={view} commit={commit} now={now} dismissed={keepRest} onKeep={() => setKeepRest(true)} sched={sched}
          onTrain={() => { /* the tombstone is written; the card swaps to the day */ }} />
      ) : !hasPlan ? (
        <View style={{ marginTop: GAP.group }}>
          <Empty title="No plan on this phone yet"
            body="Sign in with your Element 26 account in Settings to bring your plan and history across, or build one in the web app." />
        </View>
      ) : (<>
        <BriefColumns left={brief.left} right={brief.right} />
        <Rise index={1} style={{ paddingHorizontal: GUTTER, marginTop: SP.md, marginBottom: SP.lg }}>
          <Button testID="start" haptic="press" hero title={active ? "Carry on" : done ? "Train again" : "Start workout"} onPress={go} />
        </Rise>
        <Rise index={2}>
          <GlassCard blur={false} pad={SP.xl}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: SP.sm }}>
              <Chip tone={done ? "good" : active ? "accent" : "plain"}>{status}</Chip>
              <Text style={TYPE.caption}>{plan.length} exercises</Text>
            </View>
            <Text style={[TYPE.title, { marginBottom: SP.sm }]} testID="today-day">{name}</Text>
            {plan.slice(0, 8).map((e, i) => (
              <Row key={i} last={i === Math.min(plan.length, 8) - 1} left={e.name} right={[e.sets && e.sets + " sets", e.reps].filter(Boolean).join(" · ")}
                label={joinLabel([e.name, e.sets && `${e.sets} sets`, repsSpoken(e.reps)])} />
            ))}
            {plan.length > 8 ? <Text style={[TYPE.caption, { marginTop: SP.sm }]}>and {plan.length - 8} more</Text> : null}
          </GlassCard>
        </Rise>
        {/* lane AS: no missed-workout card on a training day (decision 22 follow-up, rest days only); the rest screen offers it */}
      </>)}
      {hasPlan && sched.undo ? <SchedUndo row={sched.undo} say={sched.undoSay} commit={commit} now={now} /> : null}
      {askEnergy ? <EnergyCard commit={commit} now={now} /> : null}
      {/* lane FG: the soreness check and the weigh-in, one quiet row each, only when due */}
      {hasPlan && !active ? <DueRows state={state} commit={commit} now={now} /> : null}
      {/* lane A: the advice stack, "Before you start", only when the engine has a note */}
      {hasPlan && !active && !resting ? <Notes state={state} wid={wid} now={now} /> : null}
      {hasPlan && view && !resting ? <TakeRest view={view} commit={commit} now={now} blocked={!!active || !!done} /> : null}
      {hasPlan ? <RampBand state={state} commit={commit} now={now} /> : null}
      {hasPlan ? <CycleStrip state={state} /> : null}
      {hasPlan ? <StreakRow view={streak} commit={askCommit} now={now} /> : null}
      <SleepSheet open={sheet === "sleep"} onClose={() => setSheet("")} commit={commit} now={now} />
      <SleepRunningSheet open={sheet === "running"} onClose={() => setSheet("")} commit={commit} startedAt={pendAt || now.getTime()} now={now} />
      <RampOfferSheet state={state} offer={offer} commit={commit} now={now} onClose={() => setOffer(null)} />
      <Tour visible={tour} onDone={() => { setTour(false); void replaceState((st) => markTourDone(st)); }} />
      <MorningSheet key={String(pendAt)} open={sheet === "morning"} onClose={() => setSheet("")} commit={commit} pend={pendAt} now={now} />
      {ask === "injury" ? <InjuryAskSheet ask={injury} state={state} commit={askCommit} now={now} onClose={() => setAsk("")} /> : null}
      <PriorAskSheet open={ask === "prior"} state={state} commit={askCommit} now={now} onClose={() => setAsk("")} />
      <PushSheet open={ask === "push"} state={state} replaceState={replaceState} now={now} onClose={() => setAsk("")} onSay={tell} />
    </ScrollView>
    {say ? <Toast testID="today-toast" message={say} visible /> : null}
    </>
  );
}
