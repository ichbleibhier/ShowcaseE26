/* COMING BACK FROM A BREAK, ON THE PHONE.

   Three screens, the web's (index.html rmpAskStep, openRampWhy, rmpBannerHTML):

   * the offer, which arrives once per break and asks one question ("What kept you away?"),
     then shows what accepting would commit you to before you accept it. Both buttons are
     real answers: "Train normally" is not a dismissal, it is a no, and it is not asked
     again for this break.
   * "Why ease back in?", the only place the feature argues for itself, with the papers
     under it. Its paragraphs are word for word the web's, and
     __tests__/rampback.test.tsx reads index.html to prove they have not drifted.
   * the band, while a plan is running: which week it is, what this week asks for, and the
     way out.

   Every rule and every sentence about a plan comes from the engine through ./model.ts.
   Nothing here decides anything, and nothing here writes to a program or to a past log. */
import { useState } from "react";
import { Text, View } from "react-native";
import type { State } from "@element26/core";
import { Button, GlassCard, PressableScale, Sheet } from "../kit";
import { ACCENT, C, E, TYPE } from "../theme";
import { HIT, R, SP } from "../tokens";
import { rampAccept, rampDecline, rampEntryLine, rampGroups, rampNoBaseline, rampNow, rampPreview, rampStop, type RampOffer } from "./model";

export type Commit = (fn: (s: State) => State, message?: string) => void;

export const REASONS = [
  { k: "break", t: "Vacation, busy, just a break", d: "Nothing to work around." },
  { k: "sick", t: "I was ill", d: "Element 26 takes one step more carefully." },
  { k: "injured", t: "I was injured", d: "Pick what to leave out on the next screen." },
  { k: "unspecified", t: "Rather not say", d: "The plan is the same either way." },
];

/* Word for word index.html's openRampWhy. Kept here rather than in the engine because the
   web keeps them in its sheet too; the test holds the two copies together. */
export const WHY = [
  "A break of one to three weeks costs little or no measurable muscle or strength. Even a full week off in the middle of a programme did not reduce growth in a 2024 trial.",
  "What you do lose comes back fast. After ten weeks away, lifters were back to their pre-break numbers in about five weeks, and ended up where they would have been anyway.",
  "Losses speed up after about four weeks off, and they are larger with age, which is why the plan gets more careful the longer the break was.",
  "The real risk on the way back is doing too much too soon. Heavy soreness, and in rare cases worse, comes from jumping straight back onto your old numbers, not from the time off itself.",
];
export const WHY_PAPERS = "Hwang 2017, J Strength Cond Res \u00b7 Ogasawara 2011, Clin Physiol Funct Imaging \u00b7 Coleman 2024, PeerJ \u00b7 Jyv\u00e4skyl\u00e4 group 2024, Scand J Med Sci Sports \u00b7 Bosquet 2013, Scand J Med Sci Sports.";

const Link = ({ title, onPress, testID }: { title: string; onPress: () => void; testID: string }) => (
  <PressableScale testID={testID} accessibilityRole="button" accessibilityLabel={title} onPress={onPress} feel="tap"
    contentStyle={{ minHeight: HIT, justifyContent: "center", alignItems: "center", paddingHorizontal: SP.md }}>
    <Text style={[TYPE.callout, { color: ACCENT.ink }]}>{title}</Text>
  </PressableScale>
);

/* a choice in the "what kept you away" list */
const Choice = ({ t, d, onPress, testID }: { t: string; d: string; onPress: () => void; testID: string }) => (
  <PressableScale testID={testID} accessibilityRole="button" accessibilityLabel={t + ". " + d} onPress={onPress} feel="tap"
    contentStyle={{ minHeight: HIT, justifyContent: "center", paddingVertical: SP.md, paddingHorizontal: SP.md, marginBottom: SP.sm, borderRadius: R.control, borderWidth: 1, borderColor: E.hair }}>
    <Text style={TYPE.body}>{t}</Text>
    <Text style={[TYPE.caption, { marginTop: 2 }]}>{d}</Text>
  </PressableScale>
);

export function RampWhy({ open, onClose, backTo }: { open: boolean; onClose: () => void; backTo?: boolean }) {
  return (
    <Sheet visible={open} onClose={onClose} title="Why ease back in?" testID="ramp-why">
      {WHY.map((p, i) => <Text key={i} style={[TYPE.callout, { marginBottom: SP.md }]}>{p}</Text>)}
      <Text testID="ramp-why-papers" style={[TYPE.caption, { marginBottom: SP.lg }]}>{WHY_PAPERS}</Text>
      <Button testID="ramp-why-back" kind="quiet" title={backTo ? "Back" : "Close"} onPress={onClose} />
    </Sheet>
  );
}

/* THE OFFER. One question, then the preview, then two real answers. */
export function RampOfferSheet({ state, offer, commit, now, onClose }:
  { state: State; offer: RampOffer | null; commit: Commit; now: Date; onClose: () => void }) {
  const [reason, setReason] = useState<string | null>(null);
  const [asked, setAsked] = useState(false);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [why, setWhy] = useState(false);
  if (!offer) return null;
  const open = !why;
  const injuryStep = reason === "injured" && !asked;
  const groups = injuryStep ? rampGroups(state, now) : [];
  const preview = reason && !injuryStep ? rampPreview(state, now, reason, excluded) : "";
  const close = () => { setReason(null); setAsked(false); setExcluded([]); onClose(); };

  const body = !reason ? (
    <>
      <Text testID="ramp-lede" style={[TYPE.callout, { marginBottom: SP.lg }]}>{offer.lede} {offer.pitch}</Text>
      <Text accessibilityRole="header" style={[TYPE.caption, { marginBottom: SP.sm }]}>What kept you away?</Text>
      {REASONS.map((r) => <Choice key={r.k} testID={"ramp-reason-" + r.k} t={r.t} d={r.d} onPress={() => setReason(r.k)} />)}
      <Link testID="ramp-why-open" title="Why?" onPress={() => setWhy(true)} />
    </>
  ) : injuryStep ? (
    <>
      <Text style={[TYPE.callout, { marginBottom: SP.lg }]}>
        Follow your doctor&apos;s or physio&apos;s advice for the injured area. Anything you pick here keeps its normal
        targets and is left out of the plan. Nothing is hidden or deleted.
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm, marginBottom: SP.lg }}>
        {groups.map((g) => {
          const on = excluded.indexOf(g.g) > -1;
          return (
            <PressableScale key={g.g} testID={"ramp-group-" + g.g} accessibilityRole="button" feel="tap"
              accessibilityState={{ selected: on }} accessibilityLabel={g.name + (on ? ", left out" : "")}
              onPress={() => setExcluded(on ? excluded.filter((x) => x !== g.g) : excluded.concat(g.g))}
              contentStyle={{ minHeight: 40, justifyContent: "center", paddingHorizontal: SP.md, borderRadius: R.pill, borderWidth: 1, borderColor: on ? ACCENT.line : E.hair }}>
              <Text style={[TYPE.callout, on && { color: ACCENT.ink }]}>{g.name}</Text>
            </PressableScale>
          );
        })}
      </View>
      <Button testID="ramp-groups-on" title="Continue" onPress={() => setAsked(true)} />
    </>
  ) : (
    <>
      <Text testID="ramp-preview" style={[TYPE.callout, { marginBottom: SP.md }]}>{preview}</Text>
      {reason === "sick" ? (
        <Text testID="ramp-care" style={[TYPE.callout, { marginBottom: SP.md, borderLeftWidth: 2, borderLeftColor: ACCENT.line, paddingLeft: SP.md }]}>
          Make sure you are fully recovered first. Do not train with a fever.
        </Text>) : null}
      {excluded.length ? (
        <Text testID="ramp-left-out" style={[TYPE.callout, { marginBottom: SP.md }]}>
          Left out: {excluded.map((g) => groupName(state, now, g)).join(", ")}.
        </Text>) : null}
      <Text style={[TYPE.caption, { marginBottom: SP.lg }]}>
        Only the prefilled targets for your next sessions change. Your plan, your templates and everything already
        logged are untouched, and you can change any target as you go.
      </Text>
      <Button testID="ramp-go" title="Start Ramp-Back" onPress={() => {
        commit((s) => rampAccept(s, now, reason, excluded).state, "Ramp-Back started");
        close();
      }} />
      <View style={{ alignItems: "center", marginTop: SP.sm }}>
        <Link testID="ramp-no" title="Train normally" onPress={() => { commit((s) => rampDecline(s, now, offer.key)); close(); }} />
        <Link testID="ramp-why-open-2" title="Why?" onPress={() => setWhy(true)} />
      </View>
    </>
  );

  return (
    <>
      <Sheet visible={open} onClose={close} title={reason && !injuryStep ? "Your ramp-back" : injuryStep ? "What should Element 26 leave alone?" : "Welcome back"} testID="ramp-offer">
        {body}
      </Sheet>
      <RampWhy open={why} backTo onClose={() => setWhy(false)} />
    </>
  );
}

/* the app's own name for a muscle group, as the picker showed it */
function groupName(state: State, now: Date, g: string): string {
  const row = rampGroups(state, now).find((x) => x.g === g);
  return row ? row.name : g;
}

/* THE BAND, while a plan is running. */
export function RampBand({ state, commit, now }: { state: State; commit: Commit; now: Date }) {
  const [menu, setMenu] = useState(false);
  const [why, setWhy] = useState(false);
  const plan = rampNow(state, now);
  if (!plan) return null;
  const head = "Ramp-Back" + (plan.of > 1 ? " \u00b7 week " + plan.week + " of " + plan.of : "");
  return (
    <View style={{ marginHorizontal: SP.lg, marginTop: SP.lg }}>
      <GlassCard blur={false} testID="ramp-band">
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text accessibilityRole="header" style={[TYPE.caption, { color: ACCENT.ink }]}>{head}</Text>
          <Link testID="ramp-band-options" title="Options" onPress={() => setMenu(true)} />
        </View>
        <Text testID="ramp-band-say" style={[TYPE.callout, { color: C.dim }]}>{plan.preview}</Text>
      </GlassCard>
      <Sheet visible={menu} onClose={() => setMenu(false)} title={head} testID="ramp-options">
        <Text style={[TYPE.callout, { marginBottom: SP.lg }]}>{plan.preview}</Text>
        <Text style={[TYPE.caption, { marginBottom: SP.lg }]}>
          Stopping puts your usual targets back straight away. Nothing you have logged changes either way.
        </Text>
        <Button testID="ramp-stop" kind="quiet" title="Back to my usual weights" onPress={() => {
          commit((s) => rampStop(s, now), "Back to your usual weights");
          setMenu(false);
        }} />
        <View style={{ alignItems: "center", marginTop: SP.sm }}>
          <Link testID="ramp-options-why" title="Why?" onPress={() => { setMenu(false); setWhy(true); }} />
        </View>
      </Sheet>
      <RampWhy open={why} onClose={() => setWhy(false)} />
    </View>
  );
}

/* The target line on an exercise card, and the one word for an exercise the plan covers but
   has no pre-break number for. Both are quiet captions: they explain a number, they never
   take a tap. */
export function RampEntryLine({ state, now, entry, testID }: { state: State; now: Date; entry: any; testID?: string }) {
  const line = rampEntryLine(state, now, entry);
  if (line) return (
    <Text testID={testID || "ramp-line"} style={[TYPE.caption, { marginBottom: SP.sm }]}>
      <Text style={{ color: ACCENT.ink }}>{line.head} </Text>{line.say}
    </Text>
  );
  if (!rampNoBaseline(state, now, entry)) return null;
  return (
    <Text testID={(testID || "ramp-line") + "-none"} style={[TYPE.caption, { marginBottom: SP.sm, color: C.dim }]}>
      No pre-break data for this one, so it keeps its normal target.
    </Text>
  );
}
