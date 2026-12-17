/* THE SHEETS THAT OPEN FROM A MUSCLE, A WEAK POINT OR THE LOG (RB lane BODY). Each is the kit's
   Sheet through BodySheet, with its words copied from the web function it ports and every figure
   read through fixes.ts, which reads the shared engine. State lives in BodyScreen and the
   writers are fixes.ts functions the screen commits with replaceState, exactly as HurtSheet is. */
import { useRef, useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { E, ETYPE } from "../theme";
import { Button, Label, PressableScale, ProgressTrack, Segmented } from "../kit";
import { joinLabel } from "../a11y";
import { toneOfColor } from "../scales";
import { R, SP } from "../tokens";
import { BodySheet, Line, useHeld } from "./BodySheets";
import { gName, plain, r1, type BodyView } from "./model";
import {
  chainView, declineView, editorStart, logFixView, nextWeight, ownFixView, regionView, weakPointView, weightWord,
  type LogFixScope,
} from "./fixes";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/* a boxed block on a sheet, with a small heading: the web's .wd-apply */
function Block({ title, children, testID }: { title: string; children: ReactNode; testID?: string }) {
  return (
    <View testID={testID} style={s.block}>
      <Text style={ETYPE.bodyStrong}>{title}</Text>
      {children}
    </View>
  );
}
const Para = ({ children, strong }: { children: ReactNode; strong?: boolean }) => (
  <Text style={[strong ? ETYPE.bodyStrong : ETYPE.callout, { marginTop: SP.sm }]}>{children}</Text>
);
const Feeding = ({ exs }: { exs: { name: string; sets: number }[] }) => (
  <View>{exs.map((x) => <Line key={x.name} k={x.name} v={`${r1(x.sets)} sets`} />)}</View>
);

/* A HEAD OF A MUSCLE (index.html openMuscleDetail) -------------------------------------- */
export function RegionSheet({ k: kNow, view, onBack, onClose }: { k: string | null; view: BodyView; onBack: (g: string) => void; onClose: () => void }) {
  const k = useHeld(kNow);
  const v = k ? regionView(view, k) : null;
  if (!k || !v) return null;
  const win = view.A.win, group = v.group.toLowerCase();
  return (
    <BodySheet open={!!kNow} onClose={onClose} title={v.name} testID="region-sheet">
      <Line k="What it is" v={`Part of your ${group}. Also called the ${v.tech}.`} />
      <Line k="Where" v={`${v.where}.`} />
      <Line k="How to train it" v={v.cue} />
      {v.heads.length > 1 ? (
        <View testID="region-share">
          <Label>{`Its share of your ${group}`}</Label>
          {v.heads.map((h) => <Line key={h.key} k={`${h.name}${h.on ? " (this one)" : ""}`} v={`${Math.round(h.share * 100)}%`} color={h.on ? E.ink : undefined} />)}
          <Text style={[ETYPE.callout, { marginTop: SP.sm }]}>{`${v.verdict} An even split would be about ${Math.round(v.fair * 100)}% each.`}</Text>
        </View>) : null}
      <Label>{`What is feeding it, ${win.short}`}</Label>
      {v.exs.length ? <Feeding exs={v.exs} /> : <Text style={ETYPE.callout}>{`Nothing in ${plain(win.label)}.`}</Text>}
      <Button testID="region-back" kind="secondary" title={`Back to ${v.group}`} onPress={() => onBack(v.g)} />
      <Button testID="region-done" kind="quiet" title="Done" onPress={onClose} />
    </BodySheet>
  );
}

/* A WEAK POINT AND THE CASE FOR IT (index.html openWeakPoint) ---------------------------- */
export function WeakSheet({ idx: idxNow, view, onClose, onApply, onEnd, onQuiet, onDecline, onOwn, onOpenMuscle }: {
  idx: number | null; view: BodyView; onClose: () => void; onApply: (idx: number) => void; onEnd: (g: string) => void;
  onQuiet: (idx: number) => void; onDecline: (g: string, idx: number) => void; onOwn: (idx: number) => void; onOpenMuscle: (g: string) => void;
}) {
  /* held in a box: index 0 is a real finding, and useHeld treats a falsy value as "closed" */
  const held = useHeld(idxNow != null ? { i: idxNow } : null);
  const idx = held ? held.i : null;
  const v = idx != null ? weakPointView(view, idx) : null;
  if (idx == null || !v) return null;
  const { w, g, L } = v, A = view.A, win = A.win, mn = v.name.toLowerCase();
  const shortfall = w.kind === "under" || w.kind === "balance" || w.kind === "none";
  return (
    <BodySheet open={idxNow != null} onClose={onClose} title={plain(w.act)} testID="weak-sheet">
      <Text style={ETYPE.bodyStrong}>{`${plain(w.title)}.`}</Text>
      <Text style={[ETYPE.callout, { marginTop: SP.xs }]}>{plain(w.why)}</Text>

      <Label>Where it sits</Label>
      <View accessible accessibilityLabel={joinLabel([`${r1(v.sets)} sets`, `MEV ${L.mev}, MAV ${L.mav}, MRV ${L.mrv}`], ". ")} style={{ gap: SP.sm }}>
        <ProgressTrack testID="weak-meter" value={v.pos} tone={toneOfColor(v.color)} />
        <View style={s.marks}>
          <Text style={ETYPE.label}>0</Text><Text style={ETYPE.label}>{`MEV ${L.mev}`}</Text><Text style={ETYPE.label}>{`MAV ${L.mav}`}</Text><Text style={ETYPE.label}>{`MRV ${L.mrv}`}</Text>
        </View>
        <Text style={ETYPE.bodyStrong}>{`${r1(v.sets)} sets`}</Text>
      </View>
      <Text style={[ETYPE.label, { color: E.ink3 }]}>{`Counted over ${plain(win.label)}, with the thresholds scaled to match.`}</Text>

      <Label>{`What is feeding it, ${win.short}`}</Label>
      {v.exs.length ? (
        <View>
          <Feeding exs={v.exs} />
          <Text style={[ETYPE.callout, { marginTop: SP.sm }]}>Notice the fractions: a set is not worth the same to every muscle it touches.</Text>
        </View>) : <Text style={ETYPE.callout}>{`Nothing at all over ${plain(win.label)}, which is the finding.`}</Text>}

      <Label>Why this matters</Label>
      <Text style={ETYPE.callout}>{plain(w.detail)}</Text>

      {/* ACTED ON, AND THE NUMBER HAS NOT CAUGHT UP YET: said before the buttons, because the first
          question somebody who already pressed one has is "why is this still here" */}
      {v.acted.length ? (
        <Block testID="weak-acted" title={v.untested ? "You have changed the plan. It has not been tested yet" : "You have already changed the plan"}>
          {v.acted.map((l, i) => <Text key={i} style={ETYPE.callout}>{plain(l)}</Text>)}
          {v.untested ? <Para>{`You have not trained ${mn} since you made that change, so nothing here has been put to the test yet. This reading counts the sets you have logged, ${win.short}. It cannot move until the days carrying the new work come round and you do them. Nothing is wrong; it is waiting for evidence.`}</Para> : null}
          <Para>{shortfall && !v.answered
            ? "Your programme is closer and still short of this on paper, so the finding stands. Element 26 caps one edit at a sensible step rather than closing a gap like this in a single jump. Open the fix again next cycle and it takes the next one."
            : `This reading counts sets you have logged, ${win.short}, so a change to the plan does not move it until you have trained it. Run the days that carry the new work and it falls away on its own.`}</Para>
        </Block>) : null}

      {/* THE FINDING, CARRIED OUT: the exact before-and-afters first, because an app that edits your
          training plan owes you the diff */}
      {v.already ? (
        <Block testID="weak-eased" title="Already easing off">
          <Para>{`${v.name} sets are reduced and the effort target is capped for another ${v.already.daysLeft} day${v.already.daysLeft === 1 ? "" : "s"}. Your saved plan is untouched. This lifts on its own.`}</Para>
          <Button testID="weak-undo" kind="quiet" title="End it now" onPress={() => onEnd(g)} />
        </Block>)
        : v.plan ? (
          <Block testID="weak-plan" title="Do it for me">
            <Para>{plain(v.plan.does)}</Para>
            {(v.plan.list || []).map((x: string, i: number) => <Text key={i} style={[ETYPE.callout, { color: E.ink }]}>{plain(x)}</Text>)}
            <Button testID="weak-apply" title={plain(v.plan.label)} onPress={() => onApply(idx)} />
          </Block>)
          : (
            <Block testID="weak-manual" title="Doing it">
              <Para>{`This one isn't something the app can change for you. It's about which sessions you actually get to, or it needs a movement choosing. Open ${v.name} below, or edit the day in Plan.`}</Para>
            </Block>)}

      {/* AND THE OTHER WAYS: the app's suggestion is a default, not the only answer */}
      {v.canOwn ? (
        <Block testID="weak-own" title="Or fix it your way">
          <Para>Add a movement of your own, put the sets on one lift you choose, spread them across your cycle, or swap something out for a better fit. Whichever you pick, it says what it would do to the number before anything is written.</Para>
          <Button testID="weak-options" kind="secondary" title="Show me the options" onPress={() => onOwn(idx)} />
        </Block>) : null}

      {/* NOT NOW: said with its terms before it is pressed, because a mute with undisclosed terms is a mute you stop trusting */}
      <Block testID="weak-quiet" title="Not now?">
        <Para>{`Put this finding down until it matters more. ${v.backSoon
          ? `There is nothing above worth doing soon, so this one stays down for the ${v.quietDays} days and then says itself once more.`
          : `It comes back the moment Element 26 moves it past ${v.sevWord}, and in any case after ${v.quietDays} days.`} ${v.name} carries on being tracked, drawn and trained exactly as it is. This hides one line, nothing else.`}</Para>
        <Button testID="weak-quiet-go" kind="quiet" title="Don't flag this until it's important" onPress={() => onQuiet(idx)} />
      </Block>

      {v.canDecline ? (
        <Block testID="weak-decline" title="Not for you?">
          <Para>{`Plenty of people never train ${mn} and that is a choice you get to make. Turn this off and it stops appearing here. ${v.name} carries on being tracked and stays in the exercise library if you change your mind.`}</Para>
          <Button testID="weak-decline-go" kind="quiet" title={`Don't flag ${mn} again`} onPress={() => onDecline(g, idx)} />
        </Block>) : null}

      <Button testID="weak-open-muscle" kind="secondary" title={`Open ${v.name}`} onPress={() => onOpenMuscle(g)} />
      <Button testID="weak-done" kind="quiet" title="Done" onPress={onClose} />
    </BodySheet>
  );
}

/* WHY A MUSCLE IS SAID TO BE DECLINING (index.html openDeclineCase) ------------------------ */
export function DeclineSheet({ g: gNow, view, onKeep, onDrop, onClose }: { g: string | null; view: BodyView; onKeep: () => void; onDrop: (g: string) => void; onClose: () => void }) {
  const g = useHeld(gNow);
  if (!g) return null;
  const C = declineView(view, g);
  return (
    <BodySheet open={!!gNow} onClose={onClose} title={plain(C.head)} testID="decline-sheet">
      <Text style={ETYPE.bodyStrong}>{gName(g)}</Text>
      <Text style={[ETYPE.callout, { marginTop: SP.sm }]}>{plain(C.body)}</Text>
      <Label>What it would actually cost you</Label>
      <Text style={ETYPE.callout}>{plain(C.cost)}</Text>
      <Button testID="decline-keep" title={plain(C.keep)} onPress={onKeep} />
      <Button testID="decline-drop" kind="quiet" title={plain(C.drop)} onPress={() => onDrop(g)} />
    </BodySheet>
  );
}

/* FIXING IT IN YOUR OWN WAY (index.html openOwnFix, its first page) ------------------------ */
export function OwnFixSheet({ idx: idxNow, view, onApply, onClose }: { idx: number | null; view: BodyView; onApply: (idx: number) => void; onClose: () => void }) {
  const held = useHeld(idxNow != null ? { i: idxNow } : null);
  const idx = held ? held.i : null;
  const v = idx != null ? ownFixView(view, idx) : null;
  if (idx == null || !v) return null;
  const g = v.gap, mn = v.name.toLowerCase(), top = Math.max(g.ceil, g.have, g.floor) || 1;
  const say = g.kind === "balance"
    ? `${plain(v.w.title)}. ${g.need} more set${g.need === 1 ? "" : "s"} of ${mn} a cycle takes it to ${r1(g.ratioAfter == null ? g.ratio : g.ratioAfter)}${g.levels ? ", which is level." : ". That is closer, and the rest is next cycle's edit."}`
    : g.kind === "none" ? `Nothing in your programme trains ${mn} at all.`
    : g.need > 0 ? `That is ${g.need} set${g.need === 1 ? "" : "s"} short of where ${mn} starts paying off.`
    : "You are inside the useful range already. Anything here adds on top.";
  const pr = v.projection, bal = v.balance;
  return (
    <BodySheet open={idxNow != null} onClose={onClose} title={v.name} testID="ownfix-sheet">
      {g.kind === "balance" && g.ratio != null ? (
        <Text testID="ownfix-n" style={ETYPE.title}>{`${r1(g.ratio)}  ${g.pair || "now"}, level starts at ${r1(g.ratioFloor || 0)}`}</Text>
      ) : (
        <View testID="ownfix-n" accessible accessibilityLabel={joinLabel([`${g.have} sets a cycle`, g.need > 0 ? `you need ${g.floor}` : "inside the useful range"], ", ")} style={{ gap: SP.sm }}>
          <Text style={ETYPE.title}>{`${g.have} sets a cycle`}</Text>
          <ProgressTrack value={Math.min(1, g.have / top)} mark={g.floor / top} tone={g.need > 0 ? "warn" : "good"} />
          <View style={s.marks}><Text style={ETYPE.label}>0</Text><Text style={ETYPE.label}>{`floor ${g.floor}`}</Text><Text style={ETYPE.label}>{`ceiling ${g.ceil}`}</Text></View>
        </View>)}
      <Text testID="ownfix-say" style={[ETYPE.body, { marginTop: SP.sm }]}>{plain(say)}</Text>

      {v.rec ? (
        <Block testID="ownfix-rec" title="What to do">
          <Text style={[ETYPE.title, { marginTop: SP.sm }]}>{plain(v.sentence)}</Text>
          {v.after != null ? <Para>{`Takes you to ${v.after} sets of ${mn} a cycle${v.after >= g.floor ? ", which clears the floor." : ". That is closer, and the rest is next cycle's."}`}</Para> : null}
          <Para>{`${v.rec.rawSets} more set${v.rec.rawSets === 1 ? "" : "s"} to do, and ${(v.rec.newExs || []).some((n: Any) => !n.mine) ? "one new movement" : "nothing new to learn"}.`}</Para>
          {v.list.map((x, i) => <Text key={i} style={[ETYPE.callout, { color: E.ink }]}>{plain(x)}</Text>)}
          <Para>{plain(v.why)}</Para>
          {pr ? <Para strong>{plain(bal ? bal.verdict : pr.verdict)}</Para> : null}
          {bal ? <Para>{plain(`${bal.line}. ${bal.band}.`)}</Para> : null}
          {v.held ? <Para>{`Deload week. Adding volume now is the one thing this week is for avoiding. Element 26 can hold this and offer it the moment the deload finishes: ${v.daysLeft <= 0 ? "from your next session" : v.daysLeft === 1 ? "tomorrow" : `in ${v.daysLeft} days`}.`}</Para> : null}
          {v.canApply
            ? <Button testID="ownfix-apply" title={v.held ? "Add it after the deload" : "Do this"} onPress={() => onApply(idx)} />
            : <Para>Element 26 cannot write this one for you. Choose the movement and the days in Plan.</Para>}
        </Block>)
        : <Block testID="ownfix-none" title="No plan of its own"><Para>Element 26 has no plan of its own here. Either everything that trains it is at its cap, or there is no room under the ceiling. Choose the movement, the days and the sets yourself in Plan.</Para></Block>}
      <Button testID="ownfix-close" kind="quiet" title="Not now" onPress={onClose} />
    </BodySheet>
  );
}

/* WHERE A MUSCLE'S THREE NUMBERS COME FROM (index.html openLandmarkChain) -------------------- */
export function ChainSheet({ g: gNow, view, onClose }: { g: string | null; view: BodyView; onClose: () => void }) {
  const g = useHeld(gNow);
  const v = g ? chainView(view, g) : null;
  if (!g || !v) return null;
  const { L, conf } = v;
  return (
    <BodySheet open={!!gNow} onClose={onClose} title={v.name} testID="chain-sheet">
      <Text style={ETYPE.callout}>Where these three numbers come from, in the order they are worked out.</Text>
      {conf ? <View testID="chain-conf" accessible accessibilityLabel={joinLabel([conf.label, conf.note], ". ")} style={{ marginTop: SP.sm }}>
        <Text style={ETYPE.bodyStrong}>{plain(conf.label)}</Text>
        <Text style={ETYPE.callout}>{plain(conf.note)}</Text>
      </View> : null}
      <View testID="chain-steps" style={{ marginTop: SP.md }}>
        <Line k="Base" v={`MEV ${L.base.mev}, MAV ${L.base.mav}, MRV ${L.base.mrv} sets a week, published figures for this muscle`} />
        {(L.why || []).map((w: Any, i: number) => (
          <View key={i} accessible accessibilityLabel={joinLabel([w.k, String(w.v), w.note], ". ")} style={s.step}>
            <Text style={ETYPE.body}>{plain(w.k)}</Text>
            <Text style={ETYPE.bodyStrong}>{plain(String(w.v))}</Text>
            <Text style={ETYPE.label}>{plain(w.note)}</Text>
          </View>))}
        <Line k="Yours" v={`${v.yours} sets a week`} color={E.ink} />
      </View>
      <Label>How precise that is</Label>
      {v.ranges.map((x) => <Line key={x.t} k={x.t} v={`${plain(x.v)}, somewhere around ${plain(x.range)} sets a week`} />)}
      <Text style={[ETYPE.label, { marginTop: SP.sm }]}>{`You are doing ${v.now} effective ${v.now === 1 ? "set" : "sets"} a week against these. The ranges are not error bars off your own log. They are how wide individual variation runs in the studies these figures come from, narrowed by however much Element 26 has learned about you.`}</Text>
      {v.hist.length ? (
        <View testID="chain-history">
          <Label>Every time one of them changed</Label>
          {v.hist.map((x, i) => (
            <View key={i} accessible accessibilityLabel={joinLabel([x.when, x.which, plain(x.text), plain(x.why)], ". ")} style={s.step}>
              <Text style={ETYPE.label}>{plain(x.when)}</Text>
              <Text style={ETYPE.body}>{`${x.which} ${plain(x.text)}`}</Text>
              <Text style={ETYPE.label}>{plain(x.why)}</Text>
            </View>))}
        </View>)
        : <Text testID="chain-nothing" style={[ETYPE.callout, { marginTop: SP.md }]}>Nothing has changed these yet. They are still the app's own figures, and every change from here is recorded here.</Text>}
      <Button testID="chain-done" title="Done" onPress={onClose} />
    </BodySheet>
  );
}

/* SWITCHING TAPE UNITS (index.html openTapeConvert) ------------------------------------------- */
export function TapeSheet({ to: toNow, count, onConvert, onLeave }: { to: "cm" | "in" | null; count: number; onConvert: () => void; onLeave: () => void }) {
  const held = useHeld(toNow ? { to: toNow, count } : null);
  if (!held) return null;
  const { to, count: n } = held, other = to === "cm" ? "inches" : "centimetres", word = to === "cm" ? "centimetres" : "inches";
  return (
    <BodySheet open={!!toNow} onClose={onLeave} title="Bring the old measurements over?" testID="tape-sheet">
      <Text style={ETYPE.callout}>{`You now measure in ${word}. ${n} measurement${n === 1 ? " is" : "s are"} still written in ${other}.`}</Text>
      <Text style={[ETYPE.callout, { marginVertical: SP.md }]}>{`Nothing about your body changes, only the number written for it. Left alone, your chart will read the switch as a sudden ${to === "cm" ? "gain" : "loss"}. Switch back and convert again and every figure returns.`}</Text>
      <Button testID="tape-go" title={`Convert ${n} measurement${n === 1 ? "" : "s"}`} onPress={onConvert} />
      <Button testID="tape-no" kind="quiet" title="Leave them alone" onPress={onLeave} />
    </BodySheet>
  );
}

/* BEEN LOGGING ONE SIDE OF THE BAR (index.html openLogFix) ------------------------------------- */
export function LogFixSheet({ open, state, now, onApply, onClose }: { open: boolean; state: Any; now: number; onApply: (scope: LogFixScope) => void; onClose: () => void }) {
  const [scope, setScope] = useState<LogFixScope>("smith");
  const held = useHeld(open ? { state } : null);
  if (!held) return null;
  const v = logFixView(open ? state : held.state, now, scope);
  const SC: { id: LogFixScope; label: string }[] = [{ id: "smith", label: "Smith machine" }, { id: "barbell", label: "Barbells" }, { id: "both", label: "Both" }];
  return (
    <BodySheet open={open} onClose={onClose} title="Been logging one side?" testID="logfix-sheet">
      <Text style={ETYPE.callout}>A barbell or Smith load is written as the whole thing, never as one end of it. If you have been typing what is on ONE side, every one of those sets is about half of what you actually lifted, and your estimated maxes have been reading low ever since. This finds them and puts them right.</Text>
      <View style={{ marginVertical: SP.md }}>
        <Segmented value={scope} items={SC.map((x) => ({ id: x.id, label: x.label, testID: `logfix-${x.id}`, onPress: () => setScope(x.id) }))} />
      </View>
      {v.n ? (
        <View>
          <Text testID="logfix-n" style={ETYPE.bodyStrong}>{`${v.n} set${v.n === 1 ? "" : "s"} across ${v.sessions} session${v.sessions === 1 ? "" : "s"}${v.planN ? `, and ${v.planN} weight${v.planN === 1 ? "" : "s"} in your plan` : ""}`}</Text>
          <View style={{ marginTop: SP.sm }}>
            {v.sample.map((c, i) => <Line key={i} k={c.name} v={`${plain(c.from)} to ${plain(c.to)}`} />)}
            {v.n > v.sample.length ? <Text style={ETYPE.label}>{`and ${v.n - v.sample.length} more`}</Text> : null}
          </View>
          <Text style={[ETYPE.label, { marginTop: SP.sm, color: E.ink3 }]}>{`You log ${v.mode}, so each one is doubled${v.total ? " and the bar added on top" : ""}. Change that under In the gym first if it is wrong.`}</Text>
          <Button testID="logfix-go" title={`Fix ${v.n} set${v.n === 1 ? "" : "s"}`} onPress={() => onApply(scope)} />
        </View>)
        : <Text testID="logfix-none" style={ETYPE.callout}>Nothing logged on that equipment yet, so there is nothing to change.</Text>}
      <Button testID="logfix-cancel" kind="quiet" title="Cancel" onPress={onClose} />
    </BodySheet>
  );
}

/* WHICH MUSCLES A MOVEMENT TRAINS (index.html openMuscleEditor) --------------------------------- */
export function EditorSheet({ name: nameNow, view, onSave, onClose }: { name: string | null; view: BodyView; onSave: (name: string, picked: Record<string, number>) => string | null; onClose: () => void }) {
  const name = useHeld(nameNow);
  if (!name) return null;
  return <EditorForm key={name} open={!!nameNow} name={name} view={view} onSave={onSave} onClose={onClose} />;
}
function EditorForm({ open, name, view, onSave, onClose }: { open: boolean; name: string; view: BodyView; onSave: (name: string, picked: Record<string, number>) => string | null; onClose: () => void }) {
  const start = useRef(editorStart(view, name)).current;
  const [picked, setPicked] = useState<Record<string, number>>(start.map);
  const [err, setErr] = useState("");
  const step = (k: string) => {
    const next = nextWeight(picked[k] || 0), p = { ...picked };
    if (next) p[k] = next; else delete p[k];
    setPicked(p); setErr("");
  };
  return (
    <BodySheet open={open} onClose={onClose} title={name} testID="editor-sheet">
      <Text style={ETYPE.callout}>{`What does this train? Tap once for main, again for assists, again for a little, again to clear. Its sets are shared out by those weights, which is how a compound counts differently from an isolation.${start.guessed ? " Element 26's best guess is filled in, but it wasn't sure." : ""}`}</Text>
      <View style={{ marginTop: SP.sm }}>
        {start.keys.map((k) => {
          const v = picked[k] || 0;
          return (
            <PressableScale key={k} testID={`editor-${k}`} accessibilityRole="button" accessibilityLabel={joinLabel([gName(k), weightWord(v)])}
              accessibilityHint="Taps through main, assists, a little, none" accessibilityState={{ selected: v > 0 }} onPress={() => step(k)} scale={false}
              contentStyle={[s.musrow, v > 0 && s.musrowOn]}>
              <Text style={[ETYPE.body, { flex: 1 }]}>{gName(k)}</Text>
              <Text style={[ETYPE.callout, v > 0 && { color: E.ink }]}>{v > 0 ? weightWord(v) : "-"}</Text>
            </PressableScale>);
        })}
      </View>
      {err ? <Text testID="editor-error" accessibilityRole="alert" style={[ETYPE.callout, { marginTop: SP.sm, color: E.danger }]}>{err}</Text> : null}
      <Button testID="editor-save" title="Save" onPress={() => { const m = onSave(name, picked); if (m) setErr(m); }} />
      <Button testID="editor-cancel" kind="quiet" title="Cancel" onPress={onClose} />
    </BodySheet>
  );
}

const s = StyleSheet.create({
  block: { marginTop: SP.lg, padding: SP.md, borderRadius: R.inner, borderWidth: 1, borderColor: E.hair, borderCurve: "continuous" },
  marks: { flexDirection: "row", justifyContent: "space-between" },
  step: { paddingVertical: SP.sm, borderBottomWidth: 1, borderBottomColor: E.hair },
  musrow: { flexDirection: "row", alignItems: "center", gap: SP.md, minHeight: 48, paddingHorizontal: SP.md, borderBottomWidth: 1, borderBottomColor: E.hair },
  musrowOn: { backgroundColor: E.hair },
});
