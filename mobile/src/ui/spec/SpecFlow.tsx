/* PRIORITY BLOCKS, ON THE PHONE (index.html openSpecPage, renderSpecPage and its six steps).
   A block of weeks spent pushing one or two muscles while everything else trains at a level you
   choose. The web runs it as a full-screen takeover with a step counter; so does this, inside the
   Plan tab, because it is a deliberate trip and not a sheet you open by accident.

   Every number and every sentence on these screens is the engine's, through ui/spec/model.ts. The
   steps that have nothing to say are skipped, and the counter counts the ones you will actually
   see rather than the ones in the source. */
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useApp } from "../../state/AppState";
import { Button, PressableScale } from "../kit";
import { E, ETYPE } from "../theme";
import { useTabInset } from "../inset";
import { announce } from "../a11y";
import { BackBar, Mini, Note } from "../plan/parts";
import { ED, R, SP } from "../tokens";
import {
  clearDraft, defaultSetting, eligibleGaps, endBlock, loadDraft, pauseBlock, planFor, preChecks, resumeBlock,
  running, saveDraft, settingRows, specView, startBlock, visibleSteps, weekBounds, type StepName,
} from "./model";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/* one choice in a list: the web's .spec-opt, which dims rather than shrinking */
function Opt({ title, say, on, thin, testID, onPress }:
  { title: string; say: string; on: boolean; thin?: boolean; testID?: string; onPress: () => void }) {
  return (
    <PressableScale testID={testID} accessibilityRole="button" accessibilityState={{ selected: on }}
      accessibilityLabel={`${title}. ${say}`} scale={false} onPress={onPress} style={{ marginBottom: SP.sm }}
      contentStyle={[s.opt, on ? { borderColor: E.ink, backgroundColor: E.raise } : null, thin && !on ? { opacity: 0.62 } : null]}>
      <View style={{ flex: 1 }}>
        <Text style={ETYPE.bodyStrong}>{title}</Text>
        <Text style={[ETYPE.label, { marginTop: 2 }]}>{say}</Text>
      </View>
      <Text style={[ETYPE.bodyStrong, { marginLeft: SP.sm }]}>{on ? "\u2713" : ""}</Text>
    </PressableScale>
  );
}
const pct = (n: number) => `${n > 0 ? "+" : ""}${n}%`;

export function SpecFlow({ onBack }: { onBack: () => void }) {
  const app = useApp();
  const tabInset = useTabInset();
  const now = Date.now();
  const live = useMemo(() => running(app.state, now), [app.state, now]);
  /* a draft is picked up once, when the flow opens, so it never fights what is on the screen */
  const [draft] = useState(() => loadDraft(app.state, Date.now()));
  const [pick, setPick] = useState<string[]>(() => (draft ? draft.pick : []));
  const [setting, setSetting] = useState<string | null>(() => (draft ? draft.setting : null));
  const [weeks, setWeeks] = useState<number>(() => (draft ? draft.weeks : weekBounds(app.state, Date.now()).def));
  const [at, setAt] = useState<number>(() => (draft ? draft.step : 0));
  const [msg, setMsg] = useState(draft && draft.restarted
    ? (draft.restarted === "expired" ? "That draft was over a week old, so it starts again. What you picked is kept."
      : "A cycle closed since that draft, so the numbers it was built on have moved. It starts again, with what you picked kept.")
    : "");
  const say = (m: string) => { setMsg(m); if (m) announce(m, { queue: true }); };

  const steps: StepName[] = useMemo(() => visibleSteps(app.state, now, pick), [app.state, now, pick]);
  const step = steps[Math.min(at, steps.length - 1)] || "pick";
  const view = useMemo(() => specView(app.state, now, pick), [app.state, now, pick]);
  const plan = useMemo(() => (pick.length ? planFor(app.state, now, pick, setting, weeks) : null), [app.state, now, pick, setting, weeks]);
  const bounds = weekBounds(app.state, now);

  /* leaving halfway through costs nothing: what is on the screen is written as a draft */
  const leave = () => {
    if (!live && pick.length) void app.replaceState((st) => saveDraft(st, Date.now(), { step: at, pick, setting, weeks, touched: true }));
    onBack();
  };
  const toggle = (m: string) => {
    setPick((p) => (p.includes(m) ? p.filter((x) => x !== m) : p.length >= 2 ? p : [...p, m]));
    setMsg("");
  };
  const go = (d: 1 | -1) => { setMsg(""); setAt((i) => Math.max(0, Math.min(steps.length - 1, i + d))); };

  /* ------------------------------------------------------------- a block already running */
  if (live) {
    const sum = live.summary || {};
    return (
      <ScrollView style={{ flex: 1, backgroundColor: E.bg }} contentContainerStyle={{ paddingBottom: tabInset }} testID="spec-dash">
        <BackBar title={live.names.join(" and ")} onBack={onBack} />
        <View style={{ paddingHorizontal: ED.gutter }}>
          <Note>{`${live.names.join(" and ")} on ${live.settingLabel}, ${live.weeks} weeks, cycle ${live.cyclesDone + 1} of ${live.cyclesPlanned}.${live.paused ? " Paused." : ""}`}</Note>
          {live.muscles.map((m) => {
            const p = ((sum.per || {})[m]) || {};
            return (
              <View key={m} testID={`spec-live-${m}`} style={s.row}>
                <Text style={ETYPE.bodyStrong}>{String(sum.muscles ? "" : "")}{live.names[live.muscles.indexOf(m)]}</Text>
                <Text style={ETYPE.label}>{`started at ${p.start ?? 0} sets a week, peak ${p.peak ?? p.start ?? 0}`}</Text>
              </View>
            );
          })}
          <View style={{ marginTop: SP.xl }}>
            {live.paused
              ? <Button testID="spec-resume" title="Carry on with the block" onPress={() => { void app.replaceState((st) => resumeBlock(st, Date.now())); say("The block is running again"); }} />
              : <Button testID="spec-pause" kind="quiet" title="Pause the block" onPress={() => { void app.replaceState((st) => pauseBlock(st, Date.now(), "paused by hand")); say("Paused. Nothing is lost; it picks up where it left off"); }} />}
            <Button testID="spec-end" kind="danger" title="End the block" onPress={() => { void app.replaceState((st) => endBlock(st, Date.now(), "ended by hand")); say("Block ended. What it taught the app about you is kept"); onBack(); }} />
          </View>
          {msg ? <Text testID="spec-msg" accessibilityLiveRegion="polite" style={[ETYPE.callout, { marginTop: SP.md }]}>{msg}</Text> : null}
        </View>
      </ScrollView>
    );
  }

  /* --------------------------------------------------------------------------- setup */
  const head = (title: string, sub?: string) => (
    <>
      <BackBar title={title} onBack={leave} />
      <View style={{ paddingHorizontal: ED.gutter }}>
        <Text testID="spec-step" style={[ETYPE.label, { marginBottom: SP.sm }]}
          accessibilityRole="progressbar" accessibilityValue={{ min: 1, max: steps.length, now: Math.min(at, steps.length - 1) + 1 }}>
          Step {Math.min(at, steps.length - 1) + 1} of {steps.length}
        </Text>
        {sub ? <Note>{sub}</Note> : null}
      </View>
    </>
  );
  let body: Any = null;
  if (step === "pick") {
    body = (
      <>
        {head("Which muscles?", "Pick one, or two that can share the room. Everything else trains at a level you choose next.")}
        <View style={{ paddingHorizontal: ED.gutter }}>
          {view.shared ? <Note>{view.shared}</Note> : null}
          {view.rows.map((r) => <Opt key={r.m} testID={`spec-pick-${r.m}`} title={r.name} say={r.say} on={pick.includes(r.m)} thin={!r.ok} onPress={() => toggle(r.m)} />)}
          {view.pair && view.pair.why ? <Text testID="spec-pair-why" style={[ETYPE.callout, { marginTop: SP.sm }]}>{String(view.pair.why)}</Text> : null}
        </View>
      </>
    );
  } else if (step === "eligible") {
    const gaps = eligibleGaps(app.state, now, pick);
    body = (
      <>
        {head("Not quite yet", "A block reads a muscle's own history to decide what to do next, so it needs some. These are what is missing.")}
        <View style={{ paddingHorizontal: ED.gutter }}>
          {gaps.map((g) => (
            <View key={g.m} testID={`spec-gap-${g.m}`} style={s.row}>
              <Text style={ETYPE.bodyStrong}>{g.name}</Text>
              {g.miss.map((x, i) => <Text key={i} style={[ETYPE.callout, { marginTop: SP.xs }]}>{x.say}</Text>)}
            </View>
          ))}
        </View>
      </>
    );
  } else if (step === "check") {
    const pre = preChecks(app.state, now, pick);
    body = (
      <>
        {head("Before you start", pre.length ? undefined : "Nothing in the way. Your sleep, your effort and your recovery all read well enough to push something.")}
        <View style={{ paddingHorizontal: ED.gutter }}>
          {pre.map((x, i) => <View key={x.k + i} testID={`spec-pre-${x.k}`} style={s.row}><Text style={ETYPE.callout}>{x.say}</Text></View>)}
        </View>
      </>
    );
  } else if (step === "rest") {
    const rows = settingRows(app.state, now, pick);
    const chosen = setting || defaultSetting(app.state, now, pick);
    body = (
      <>
        {head("And everything else?", "A block is a choice about where the room goes. This is what each answer does to the rest of your week.")}
        <View style={{ paddingHorizontal: ED.gutter }}>
          {rows.map((r) => (
            <Opt key={r.setting} testID={`spec-set-${r.setting}`} title={r.label} on={chosen === r.setting} thin={!r.ok}
              say={`${Math.round(r.from)} sets a week becomes ${Math.round(r.to)}, ${pct(r.pct)}.${r.ok ? "" : " " + r.why.join("; ") + "."}`}
              onPress={() => { setSetting(r.setting); setMsg(r.ok ? "" : "That one asks a lot of your recovery right now."); }} />
          ))}
          <Text style={[ETYPE.label, { marginTop: SP.md }]}>How long</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: SP.xs }}>
            {Array.from({ length: bounds.max - bounds.min + 1 }, (_, i) => bounds.min + i).map((w) => (
              <Mini key={w} testID={`spec-weeks-${w}`} title={`${w} weeks`} label={`${w} weeks`} selected={weeks === w} onPress={() => setWeeks(w)} />
            ))}
          </View>
        </View>
      </>
    );
  } else if (step === "plan") {
    body = (
      <>
        {head("What this asks of you", plan ? `${plan.settingLabel}, ${plan.weeks} weeks. ${plan.othersDown} other muscle${plan.othersDown === 1 ? " comes" : "s come"} down to make the room.` : undefined)}
        <View style={{ paddingHorizontal: ED.gutter }}>
          {(plan ? plan.rows : []).map((r) => (
            <View key={r.m} testID={`spec-plan-${r.m}`} style={s.row}>
              <Text style={ETYPE.bodyStrong}>{r.name}</Text>
              <Text style={[ETYPE.callout, { marginTop: SP.xs }]}>
                {`${r.baseline} sets a week now, starting at ${r.start}, across ${r.sessions} session${r.sessions === 1 ? "" : "s"}. Its ceiling is ${r.mrv}.`}
              </Text>
              {r.days.length ? <Text style={[ETYPE.label, { marginTop: SP.xs }]}>
                {`Room for it on ${r.days.map((d: Any) => String(d.name)).join(" and ")}.`}</Text> : null}
            </View>
          ))}
          {plan && plan.pairWarns.length ? plan.pairWarns.map((w, i) => <Text key={i} testID={`spec-warn-${i}`} style={[ETYPE.callout, { marginTop: SP.sm }]}>{w}</Text>) : null}
          {plan && plan.blocked ? <Text testID="spec-blocked" style={[ETYPE.callout, { marginTop: SP.sm, color: E.danger }]}>{plan.pairWhy}</Text> : null}
        </View>
      </>
    );
  } else {
    body = (
      <>
        {head("Ready?", plan ? `${plan.rows.map((r) => r.name).join(" and ")} for ${plan.weeks} weeks, everything else on ${plan.settingLabel}. The block can be paused or ended at any point, and what it teaches the app about you is kept either way.` : undefined)}
      </>
    );
  }

  const last = step === "confirm";
  const blocked = !!(plan && plan.blocked);
  const nextOff = (step === "pick" && !pick.length) || (last && (!plan || blocked));
  return (
    <ScrollView style={{ flex: 1, backgroundColor: E.bg }} contentContainerStyle={{ paddingBottom: tabInset }} testID="spec-setup">
      {body}
      <View style={{ paddingHorizontal: ED.gutter, marginTop: SP.xl }}>
        {msg ? <Text testID="spec-msg" accessibilityLiveRegion="polite" style={[ETYPE.callout, { marginBottom: SP.md }]}>{msg}</Text> : null}
        <Button testID="spec-next" title={last ? "Start the block" : "Next"} disabled={nextOff}
          onPress={() => {
            if (!last) { go(1); return; }
            const r = startBlock(app.state, Date.now(), pick, setting, weeks);
            if (!r.ok) { say("That pair cannot be run together. Pick one, or pair it with something cheaper."); return; }
            void app.replaceState(() => r.state);
            say(`${pick.length === 1 ? "The block" : "The block"} has started. Your plan changes from the next session on`);
          }} />
        {at > 0 ? <Button testID="spec-back" kind="quiet" title="Back" onPress={() => go(-1)} /> : null}
        <Button testID="spec-quit" kind="quiet" title="Not now" onPress={leave} />
        {!live && (draft || pick.length) ? (
          <Button testID="spec-forget" kind="quiet" title="Forget this draft"
            onPress={() => { void app.replaceState((st) => clearDraft(st, Date.now())); setPick([]); setSetting(null); setAt(0); say("Draft forgotten"); }} />
        ) : null}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  opt: { flexDirection: "row", alignItems: "center", minHeight: 56, paddingVertical: SP.md, paddingHorizontal: SP.lg,
    borderRadius: R.inner, borderCurve: "continuous", borderWidth: StyleSheet.hairlineWidth, borderColor: E.hair },
  row: { paddingVertical: SP.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: E.hair },
});
