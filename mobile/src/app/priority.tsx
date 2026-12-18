/* THE PRIORITY BLOCK (specialization): set up, then follow. The web's six-step page
   (index.html openSpecPage) in the editorial finish: pick one or two muscles, see what is
   missing, say what you are eating, choose how hard everything else keeps training, read
   the plan, start it. With a block running, this is its dashboard and the way to end it. */
import { useMemo, useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../state/AppState";
import { changeWith } from "../lib/engineops";
import { DisplayWord, HairlineRow, PrimaryButton, SectionLabel, BigNumber } from "../ui/editorial";
import { Chip } from "../ui/settings/controls";
import { PressableScale } from "../ui/kit";
import { announce } from "../ui/a11y";
import { E, ETYPE } from "../ui/theme";
import { ED, HIT, SP } from "../ui/tokens";
import { GOALS, SETTING_SAY, blockedPair, ineligible, pickRows, r1, specView, stepsFor, type Step } from "../ui/spec/model";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

export default function Priority() {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const [pick, setPick] = useState<string[]>([]);
  const [step, setStep] = useState<Step>("pick");
  const [setting, setSetting] = useState<string | null>(null);
  const [weeks, setWeeks] = useState<number | null>(null);
  const v = useMemo(() => specView(app.state), [app.state]);
  const { e, A, active } = v;
  const close = () => { router.canGoBack() ? router.back() : router.replace("/plan"); };
  const steps = stepsFor(e, A, pick);
  const at = Math.max(0, steps.indexOf(step));
  const next = () => { const n = steps[at + 1]; if (n) { setStep(n); announce("Step " + (at + 2) + " of " + steps.length, { queue: true }); } };
  const back = () => { const b = steps[at - 1]; if (b) setStep(b); };
  const msJoin = pick.map((m) => e.gName(m)).join(" and ");
  const goal = e.specNutritionGoal();

  const head = (word: string, sub?: string) => (
    <View style={{ paddingTop: insets.top + SP.sm, paddingHorizontal: ED.gutter }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: HIT }}>
        <PressableScale testID="spec-close" accessibilityRole="button" accessibilityLabel="Close" onPress={close}><Text style={ETYPE.button}>Close</Text></PressableScale>
        {active ? null : <Text style={ETYPE.meta}>{"Step " + (at + 1) + " of " + steps.length}</Text>}
      </View>
      <View style={{ marginTop: SP.lg }}><DisplayWord word={word} size="m" /></View>
      {sub ? <Text style={[ETYPE.callout, { marginTop: SP.sm }]}>{sub}</Text> : null}
    </View>
  );
  const foot = (title: string, onPress: () => void, off?: boolean, testID = "spec-next") => (
    <View style={{ paddingHorizontal: ED.gutter, marginTop: SP.xl, gap: SP.sm }}>
      <PrimaryButton testID={testID} title={title} onPress={onPress} disabled={off} block />
      {at > 0 && !active ? <Chip testID="spec-back" title="Back" onPress={back} /> : null}
    </View>
  );
  const wrap = (body: React.ReactNode) => (
    <ScrollView testID={"spec-" + (active ? "dash" : step)} style={{ flex: 1, backgroundColor: E.bg }} contentContainerStyle={{ paddingBottom: insets.bottom + SP.huge }}>{body}</ScrollView>
  );

  /* ---------- a block is running: its dashboard ---------- */
  if (active) {
    const b: Any = active;
    const left = Math.max(0, (b.cyclesPlanned || 0) - (b.cyclesDone || 0));
    const wk = Math.round(left * e.specCycleLen() / 7 * 10) / 10;
    const set = e.specSetting(b);
    const end = () => Alert.alert("End the block?", "Everything goes back to normal after one lighter cycle. What it has learned is kept.", [
      { text: "Keep going", style: "cancel" },
      { text: "End the block", style: "destructive", onPress: () => void app.replaceState((st) => changeWith(st, (x) => x.specEnd("ended by you")).state) }]);
    return wrap(<>
      {head(b.muscles.map((m: string) => e.gName(m)).join(" and "), wk + (wk === 1 ? " week" : " weeks") + " left" + (b.pausedAt ? " · paused" : ""))}
      <SectionLabel>Rest of your body</SectionLabel>
      <HairlineRow label={e.SPEC_SETTING_LABEL[set] || set} sub={e.specSettingLine(b)} />
      {b.muscles.map((m: string) => {
        const s: Any = b.per[m] || {};
        const act = e.specActualVsTarget(m);
        const ceil = s.ceiling > 0 ? s.ceiling : b.ceiling;
        const hist = (s.history || []).slice().reverse();
        return (
          <View key={m}>
            <SectionLabel right={"of " + r1(ceil) + " a week"}>{e.gName(m)}</SectionLabel>
            <View style={{ paddingHorizontal: ED.gutter }}>
              <BigNumber value={r1(s.target)} size="m" unit="sets a week" />
              {act ? <Text style={[ETYPE.callout, { marginTop: SP.xs }]}>{act.over ? "Actually logged: " + r1(act.actual) + ". That is what counts, and the next call reads it." : act.under ? "Logged so far: " + r1(act.actual) + " of " + r1(s.target) + "." : "On target at " + r1(act.actual) + "."}</Text> : null}
            </View>
            {hist.length ? hist.map((x: Any, i: number) => <HairlineRow key={i} label={e.specKindWord(x.k)} sub={(x.why || "") + " — " + r1(x.V) + " → " + r1(x.to)} />)
              : <HairlineRow label="Nothing decided yet" sub="The first call comes at the end of this cycle." />}
          </View>
        );
      })}
      <SectionLabel>Everything else</SectionLabel>
      {Object.keys(b.other || {}).filter((m) => b.other[m] > 0).map((m) => {
        const st = e.specOtherStatus(m, b);
        return <HairlineRow key={m} label={e.gName(m)} value={st.say} right={String(r1(b.other[m]))} />;
      })}
      {foot("Done", close, false, "spec-done")}
      <View style={{ paddingHorizontal: ED.gutter, marginTop: SP.sm }}><Chip testID="spec-end" title="End the block" onPress={end} /></View>
    </>);
  }

  /* ---------- step 1: which muscles ---------- */
  if (step === "pick") {
    const rows = pickRows(e, A);
    const pair = blockedPair(e, pick);
    const toggle = (m: string) => setPick((p) => p.includes(m) ? p.filter((x) => x !== m) : p.length >= 2 ? [p[1], m] : [...p, m]);
    return wrap(<>
      {head("Which muscles", "Pick one, or two that can share the room. Everything else trains at a level you choose next.")}
      <View style={{ marginTop: SP.lg }}>
        {rows.map((r, i) => <HairlineRow key={r.m} testID={"spec-pick-" + r.m} label={r.name} sub={r.why} right={pick.includes(r.m) ? "✓" : undefined} tone={pick.includes(r.m) ? "good" : "neutral"}
          spoken={r.name + (pick.includes(r.m) ? ", picked. " : ". ") + r.why} onPress={() => toggle(r.m)} last={i === rows.length - 1} />)}
      </View>
      {pair.warns.map((w, i) => <Text key={i} style={[ETYPE.callout, { paddingHorizontal: ED.gutter, marginTop: SP.sm }]}>{w}</Text>)}
      {pair.blocked ? <Text testID="spec-blocked" accessibilityRole="alert" style={[ETYPE.callout, { paddingHorizontal: ED.gutter, marginTop: SP.sm, color: E.ink }]}>{pair.why}</Text> : null}
      {foot("Next", next, !pick.length || pair.blocked)}
    </>);
  }
  /* ---------- step 2: what is missing ---------- */
  if (step === "eligible") {
    return wrap(<>
      {head("Not enough to go on yet", "A block decides from your own cycles, so it needs a couple of them first.")}
      {ineligible(e, A, pick).map((x) => (
        <View key={x.m}>
          <SectionLabel>{x.name}</SectionLabel>
          {x.el.miss.map((z, i) => <HairlineRow key={i} label={z.say} />)}
        </View>
      ))}
      <Text style={[ETYPE.callout, { paddingHorizontal: ED.gutter, marginTop: SP.md }]}>Two cycles of ordinary training with effort ratings on the working sets is all a volume reading takes. You can still carry on: the block starts from what it has.</Text>
      {foot("Carry on anyway", next)}
    </>);
  }
  /* ---------- step 3: what you are eating ---------- */
  if (step === "goal") {
    const setGoal = (k: string) => void app.replaceState((st) => ({ ...(st as Any), prefs: { ...((st as Any).prefs || {}), calGoal: k } }));
    return wrap(<>
      {head("What you are eating", "Volume is one input. Growing is harder in a deficit, and the block plans for it.")}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm, paddingHorizontal: ED.gutter, marginTop: SP.lg }}>
        {GOALS.map((g) => <Chip key={g.k} testID={"spec-goal-" + g.k} title={g.t} on={goal === g.k} onPress={() => setGoal(g.k)} />)}
      </View>
      {e.specPreCheck(pick, A).map((x, i) => <HairlineRow key={i} label={x.say} />)}
      {foot("Next", next)}
    </>);
  }
  /* ---------- step 4: the rest of your body ---------- */
  if (step === "rest") {
    const prev = e.specSettingPreview(pick, goal, A);
    const def = e.specDefaultSetting(pick.length, goal);
    const chosen = setting || def;
    return wrap(<>
      {head("The rest of your body", "Recovery is shared. How hard everything else keeps training decides how much is left for " + msJoin + ".")}
      <View style={{ marginTop: SP.lg }}>
        {prev.map((x) => <HairlineRow key={x.setting} testID={"spec-set-" + x.setting}
          label={(e.SPEC_SETTING_LABEL[x.setting] || x.setting) + (x.setting === def && x.ok ? " (recommended)" : "")}
          sub={x.ok ? SETTING_SAY[x.setting](msJoin) + " Others: " + (x.pct === 0 ? "no change" : (x.pct > 0 ? "+" : "") + x.pct + "%") + "." : "Not available: " + x.why.join("; ")}
          right={chosen === x.setting ? "✓" : undefined} tone={chosen === x.setting ? "good" : "neutral"}
          onPress={x.ok ? () => setSetting(x.setting) : undefined} />)}
      </View>
      {foot("Next", next)}
    </>);
  }
  /* ---------- step 5: the plan ---------- */
  const plan: Any = e.specPlan(pick, A, { setting: setting || undefined, weeks: weeks || undefined });
  if (step === "plan") {
    const others = Object.keys(plan.otherBase || {}).filter((m) => plan.otherBase[m] > 0)
      .map((m) => ({ m, from: plan.otherBase[m], to: plan.other[m] })).sort((a, b) => (b.from - b.to) - (a.from - a.to));
    return wrap(<>
      {head("The plan", "Everything here is a starting point. It moves with what you do.")}
      {plan.muscles.map((m: string) => {
        const s = plan.per[m];
        return (<View key={m}>
          <SectionLabel right={r1(s.baseline) + " → " + r1(s.start)}>{e.gName(m)}</SectionLabel>
          <Text style={[ETYPE.callout, { paddingHorizontal: ED.gutter }]}>{"Climbing " + r1(plan.step) + " a week while it keeps responding, to at most " + r1(plan.ceiling) + ". " + s.sessions + (s.sessions === 1 ? " session" : " sessions") + " a week, because " + e.SPEC_PER_SESSION_LIMIT + " hard sets in one is as much as the evidence supports."}</Text>
        </View>);
      })}
      <SectionLabel right={e.SPEC_SETTING_LABEL[plan.setting]}>Everything else</SectionLabel>
      {others.map((x) => <HairlineRow key={x.m} label={e.gName(x.m)} right={r1(x.from) + " → " + r1(x.to)} />)}
      <SectionLabel right={plan.weeks + " weeks"}>Length</SectionLabel>
      <View style={{ flexDirection: "row", gap: SP.sm, paddingHorizontal: ED.gutter }}>
        {[6, 8, 10].map((w) => <Chip key={w} testID={"spec-weeks-" + w} title={w + " weeks"} on={plan.weeks === w} onPress={() => setWeeks(w)} />)}
      </View>
      <Text style={[ETYPE.callout, { paddingHorizontal: ED.gutter, marginTop: SP.sm }]}>{"Then one lighter cycle and everything goes back to normal. " + e.gName(plan.muscles[0]) + " waits " + e.SPEC_COOLDOWN_WEEKS + " weeks before it can be the priority again."}</Text>
      {foot("Next", next)}
    </>);
  }
  /* ---------- step 6: confirm ---------- */
  const start = async () => {
    let ok = false;
    await app.replaceState((st) => { const r = changeWith(st, (x) => x.specStart(x.specPlan(pick, (() => { try { return x.computeBodyAnalysisAt(Date.now()); } catch { return null; } })(), { setting: setting || undefined, weeks: weeks || undefined }))); ok = !!r.out; return ok ? r.state : st; });
    announce(ok ? "Block started" : "The block could not start", { queue: true });
  };
  return wrap(<>
    {head("Ready", msJoin + " for " + plan.weeks + " weeks, everything else on " + (e.SPEC_SETTING_LABEL[plan.setting] || "") + ".")}
    <Text style={[ETYPE.callout, { paddingHorizontal: ED.gutter, marginTop: SP.md }]}>You can change the rest-of-body setting at any point, and end the block whenever you like. What it has learned is kept either way.</Text>
    {foot("Start block", start, false, "spec-start")}
  </>);
}
