/* THE QUESTIONS TODAY ASKS BELOW THE HERO (lane TODAY), the web's words and the web's two answers each:
   "Was this a normal session?" (index.html openInjuryAsk), "Before this app, how long had you been training?"
   (openPriorTrainingAsk), a week of the streak (streakChipHTML, openStreakWeek) and "Want a nudge?" (openPushSheet).
   Every rule is the engine's, through ./model.ts. Each sheet is a kit Sheet and nothing here touches the hero. */
import { useState } from "react";
import { Text, View } from "react-native";
import type { State } from "@element26/core";
import { Button, Chip, PressableScale, Sheet } from "../kit";
import { ACCENT, E, TYPE } from "../theme";
import { HIT, R, SP } from "../tokens";
import { turnOn } from "../reminders";
import { writePushFlags } from "./flags";
import {
  answerInjury, answerPrior, declinePrior, fmtSessionDate, injuryDayName, INJURY_NO, INJURY_YES, markWeek, priorChoices,
  priorToast, PUSH_BODY, PUSH_TITLE, STREAK_WORD, streakChipText, streakSummary, weekSay, type InjuryAsk, type StreakView, type StreakWeek,
} from "./model";

export type Commit = (fn: (s: State) => State, message?: string) => void;

const Link = ({ title, onPress, testID }: { title: string; onPress: () => void; testID: string }) => (
  <PressableScale testID={testID} accessibilityRole="button" accessibilityLabel={title} onPress={onPress} feel="tap"
    contentStyle={{ minHeight: HIT, justifyContent: "center", alignItems: "center", paddingHorizontal: SP.md }}>
    <Text style={[TYPE.callout, { color: ACCENT.ink }]}>{title}</Text>
  </PressableScale>
);

/* ---- "Was this a normal session?" ---- */
export function InjuryAskSheet({ ask, state, commit, now, onClose }:
  { ask: InjuryAsk | null; state: State; commit: Commit; now: Date; onClose: () => void }) {
  if (!ask) return null;
  const answer = (marked: boolean) => { commit((s) => answerInjury(s, now, ask, marked), marked ? INJURY_YES : INJURY_NO); onClose(); };
  return (
    <Sheet visible onClose={onClose} title="Was this a normal session?" testID="injury-sheet"
      sub={fmtSessionDate(ask.date) + ", " + injuryDayName(state, now, ask.dayId)}>
      <Text testID="injury-says" style={[TYPE.callout, { marginBottom: SP.md }]}>
        Your note says {"\u201c"}{ask.say}{"\u201d"}. Element 26 has already stopped using this session to lower any of your loads, just in case. It keeps showing everywhere it did before.
      </Text>
      <Text style={[TYPE.body, { marginBottom: SP.md }]}>Mark it as a session not to learn from?</Text>
      <Button testID="injury-yes" title="Yes, mark it" onPress={() => answer(true)} />
      <Button testID="injury-no" kind="quiet" title="No, it was a normal session" onPress={() => answer(false)} />
    </Sheet>
  );
}

/* ---- "Before this app, how long had you been training?" ---- */
export function PriorAskSheet({ open, state, commit, now, onClose }:
  { open: boolean; state: State; commit: Commit; now: Date; onClose: () => void }) {
  if (!open) return null;
  const pick = (w: number) => {
    /* the level the toast names is the engine's, read from the answer on a copy, so it is true when it is said */
    const r = answerPrior(state, now, w);
    commit((s) => answerPrior(s, now, w).state, priorToast(r.level));
    onClose();
  };
  return (
    <Sheet visible onClose={onClose} testID="prior-sheet" title="Before this app, how long had you been training?">
      <Text style={[TYPE.callout, { marginBottom: SP.lg }]}>
        Element 26 works out your volume targets partly from how long you have trained, and until now it could only count the sessions logged here. Answering this stops it treating years of training as though they never happened.
      </Text>
      {priorChoices(state, now).map((c) => (
        <PressableScale key={c.w} testID={"prior-" + c.w} accessibilityRole="button" accessibilityLabel={c.t + ". " + c.d} feel="tap" onPress={() => pick(c.w)}
          contentStyle={{ minHeight: HIT, justifyContent: "center", paddingVertical: SP.md, paddingHorizontal: SP.md, marginBottom: SP.sm, borderRadius: R.control, borderWidth: 1, borderColor: E.hair }}>
          <Text style={TYPE.body}>{c.t}</Text>
          <Text style={[TYPE.caption, { marginTop: SP.xs }]}>{c.d}</Text>
        </PressableScale>
      ))}
      <Link testID="prior-skip" title="Rather not say" onPress={() => { commit((s) => declinePrior(s, now)); onClose(); }} />
    </Sheet>
  );
}

/* ---- the streak: the chip on Today, the strip behind it, one week behind that ---- */
const TILE: Record<string, { bg: string; line: string; style?: "dashed" | "dotted" }> = {
  hit: { bg: ACCENT.soft, line: ACCENT.solid },
  graced: { bg: ACCENT.soft, line: ACCENT.solid, style: "dashed" },
  frozen: { bg: E.hair, line: E.hair, style: "dashed" },
  miss: { bg: "transparent", line: E.hair },
  live: { bg: "transparent", line: ACCENT.solid, style: "dotted" },
};
export function StreakRow({ view, commit, now }: { view: StreakView | null; commit: Commit; now: Date }) {
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState<string | null>(null);
  if (!view || !view.chip) return null;
  const close = () => { setOpen(false); setKey(null); };
  const week: StreakWeek | undefined = key ? view.weeks.find((w) => w.key === key) : undefined;
  const mark = key ? view.marks[key] : undefined;
  const go = (kind: "ill" | "away" | null) => { commit((s) => markWeek(s, now, key as string, kind)); close(); };
  return (
    <>
      <View style={{ alignSelf: "flex-start", marginLeft: SP.lg, marginTop: SP.md }}>
        <Chip big testID="streak-chip" tone="accent" label={"Your weekly streak, " + streakChipText(view)} onPress={() => setOpen(true)}>{streakChipText(view)}</Chip>
      </View>
      <Sheet visible={open} onClose={close} testID="streak-sheet" title={week ? "Week of " + week.title : "Weeks on target"}>
        {week ? (
          <>
            <Text testID="streak-week-say" style={[TYPE.callout, { marginBottom: SP.md }]}>{weekSay(week)}</Text>
            {week.state === "graced" ? (
              <Text style={[TYPE.callout, { marginBottom: SP.md }]}>A grace week covered this one, so your run carried on. That is what they are for.</Text>
            ) : null}
            <Text style={[TYPE.callout, { marginBottom: SP.md }]}>Was there a reason? Element 26 cannot tell a holiday from a quiet fortnight, and it will not guess.</Text>
            <Button testID="streak-ill" kind="secondary" title={(mark === "ill" ? "\u2713 " : "") + "I was ill"} onPress={() => go(mark === "ill" ? null : "ill")} />
            <Button testID="streak-away" kind="secondary" title={(mark === "away" ? "\u2713 " : "") + "I was away"} onPress={() => go(mark === "away" ? null : "away")} />
            {mark ? <Button testID="streak-clear" kind="quiet" title="Neither, actually" onPress={() => go(null)} /> : null}
            <Button testID="streak-close" kind="quiet" title="Close" onPress={close} />
          </>
        ) : (
          <>
            <Text style={[TYPE.callout, { marginBottom: SP.md }]}>
              A week counts when you do the sessions your plan asks for and most of the sets with them. Deload weeks count. Weeks you were ill or away are paused rather than lost.
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm, marginBottom: SP.md }}>
              {view.weeks.map((w) => {
                const t = TILE[w.state] || TILE.live;
                return (
                  <PressableScale key={w.key} testID={"streak-week-" + w.key} accessibilityRole="button" feel="select" onPress={() => setKey(w.key)}
                    accessibilityLabel={"Week of " + w.title + ", " + (STREAK_WORD[w.state] || "this week")}
                    contentStyle={{ width: HIT, minHeight: HIT, alignItems: "center", justifyContent: "center", borderRadius: R.control, borderWidth: 1, borderColor: t.line, borderStyle: t.style || "solid", backgroundColor: t.bg }}>
                    <Text style={[TYPE.caption, w.state === "hit" || w.state === "graced" ? { color: ACCENT.ink } : null]}>{w.day}</Text>
                  </PressableScale>
                );
              })}
            </View>
            <Text style={[TYPE.caption, { marginBottom: SP.md }]}>on target, ill or away, grace week, under</Text>
            <Text testID="streak-summary" style={[TYPE.callout, { marginBottom: SP.md }]}>{streakSummary(view)}</Text>
            <Button testID="streak-done" kind="quiet" title="Close" onPress={close} />
          </>
        )}
      </Sheet>
    </>
  );
}

/* ---- "Want a nudge?" ---- */
export function PushSheet({ open, state, replaceState, now, onClose, onSay }:
  { open: boolean; state: State; replaceState: (fn: (s: State) => State) => Promise<void>; now: Date; onClose: () => void; onSay: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  if (!open) return null;
  /* the web's "Not today" ends nothing (asked is a date, so it lasts a day); "Don't ask again" is permanent */
  const yes = async () => {
    setBusy(true);
    let ok = false;
    try { ok = (await turnOn(replaceState, state, now.getTime())).status === "granted"; } catch { ok = false; }
    setBusy(false);
    onSay(ok ? "Reminders on" : "Couldn't turn those on. Try Settings");
    onClose();
  };
  return (
    <Sheet visible onClose={onClose} testID="push-sheet" title={PUSH_TITLE}>
      <Text testID="push-says" style={[TYPE.callout, { marginBottom: SP.lg }]}>{PUSH_BODY}</Text>
      <Button testID="push-yes" disabled={busy} title={busy ? "Setting that up\u2026" : "Turn on reminders"} onPress={yes} />
      <View style={{ flexDirection: "row", justifyContent: "center" }}>
        <Link testID="push-later" title="Not today" onPress={onClose} />
        <Link testID="push-never" title="Don't ask again" onPress={() => {
          void writePushFlags({ never: true });
          onSay("Won't ask again. They're in Settings if you change your mind.");
          onClose();
        }} />
      </View>
    </Sheet>
  );
}
