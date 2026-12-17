/* The two sheets the Body tab opens: a muscle's detail (the web's openGroupDetail) and the
   weigh-in (openBodyLog). Both are the kit's glass Sheet (redesign RB2): a spring up, a flick down to close, the form
   scrolling inside it. A sheet keeps its last content while it closes, so it leaves smoothly. Every figure is the engine's. */
import { useRef, useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { E, ETYPE } from "../theme";
import { Button, Field, Label, PressableScale, Sheet } from "../kit";
import { joinLabel } from "../a11y";
import {
  MEAS_ALL, MEAS_FIELDS, MEAS_LEGACY, bandKey, dayList, fmtW, gName, hmNow, hmOk, lastTrained, lenWord, pendingDays, plain, r1,
  stateText, word, type BodyView, type WeighInput, BAND_COLOR,
} from "./model";

import { R, SP } from "../tokens";
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

export function BodySheet({ open, onClose, title, children, testID }: { open: boolean; onClose: () => void; title: string; children: ReactNode; testID?: string }) {
  const h = useWindowDimensions().height;
  return (
    <Sheet visible={open} onClose={onClose} title={title} testID={testID}>
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets showsVerticalScrollIndicator={false} style={{ maxHeight: Math.round(h * 0.68) }}>{children}</ScrollView>
    </Sheet>
  );
}
/* what a sheet shows while it closes: the last thing it was asked to show */
export function useHeld<T>(v: T | null): T | null { const r = useRef<T | null>(v); if (v) r.current = v; return v || r.current; }

export const Line = ({ k, v, color }: { k: string; v: string; color?: string }) => (
  <View accessible accessibilityLabel={joinLabel([k, v])} style={s.line}>
    <Text style={[ETYPE.body, { flex: 1 }]}>{k}</Text>
    <Text style={[ETYPE.body, { color: color || E.ink2, flexShrink: 1, textAlign: "right" }]}>{v}</Text>
  </View>
);

/* MUSCLE DETAIL ---------------------------------------------------------------------- */
export function MuscleSheet({ g: gNow, view, onClose, onRegion, onChain, onEditor }:
  { g: string | null; view: BodyView; onClose: () => void; onRegion?: (key: string) => void; onChain?: (g: string) => void; onEditor?: (exName: string) => void }) {
  const g = useHeld(gNow);
  if (!g) return null;
  const { A, now } = view, e = view.e;
  const L = A.lm[g] || { mev: 0, mav: 0, mrv: 0 };
  const o = A.wk[g] || {};
  const gr = A.grow[g] || {};
  const inj = A.inj[g] || { score: 0 };
  const queuedSets = (A.cyc.pending || {})[g] || 0;
  const days = pendingDays(A, g);
  const exs = Object.keys(o.exs || {}).sort((a, b) => o.exs[b] - o.exs[a]);
  const enough = view.hasHistory;
  const mine = enough ? (A.weak || []).filter((w: Any) => w.muscle === g) : [];
  let conf: Any = null;
  try { conf = e.landmarkConfidence(g); } catch { conf = null; }
  const col = BAND_COLOR[bandKey(A, g)];
  const heads: string[] = (e.GROUP_REGIONS && e.GROUP_REGIONS[g]) || [];
  const tile = (k: string, v: string, say: string, c?: string) => (
    <View accessible accessibilityLabel={joinLabel([k, v, say])} style={s.tile} key={k}>
      <Text style={ETYPE.label}>{k}</Text>
      <Text style={[ETYPE.title, c ? { color: c } : null]}>{v}</Text>
      <Text style={ETYPE.label}>{say}</Text>
    </View>);
  const grTxt = gr.score == null ? "-" : gr.isNew ? "new" : (gr.strP >= 0 ? "+" : "") + Math.round(gr.strP * 100) + "%";
  const grSay = gr.score == null ? "no recent data" : gr.isNew ? "first block" : gr.strP > 0.02 ? "strength rising" : gr.strP < -0.02 ? "strength dipping" : "holding steady";
  return (
    <BodySheet open={!!gNow} onClose={onClose} title={gName(g)} testID="muscle-sheet">
      <Line k="Right now" v={stateText(A, g) + "."} color={col} />
      <Label>{`Your ${gName(g).toLowerCase()}, ${A.win.short}`}</Label>
      <Line k="Hard sets" v={`${r1(o.sets || 0)} of ${L.mav} target`} color={col} />
      <Line k="Your range" v={`MEV ${L.mev}, MAV ${L.mav}, MRV ${L.mrv}`} />
      {conf ? <Line k="Where the range comes from" v={plain(conf.label)} /> : null}
      {conf ? <Text style={[ETYPE.callout, { marginBottom: SP.sm }]}>{plain(conf.note)}</Text> : null}
      {conf && onChain ? <Button testID="muscle-chain" kind="quiet" title="How these numbers are worked out" onPress={() => onChain(g)} /> : null}
      <Line k="Trained" v={`${lastTrained(o, now)}, ${o.days || 0} ${(o.days || 0) === 1 ? "session" : "sessions"}`} />
      {queuedSets > 0 ? <Line k="Still scheduled" v={`${r1(queuedSets)} sets on ${dayList(days)}`} /> : null}
      <View style={s.tiles}>
        {tile("How tired", A.fat[g] + "%", word(A.fat[g], [35, 65], ["fresh", "getting tired", "very tired"]))}
        {tile("Recovered", A.rec[g] + "%", word(A.rec[g], [50, 80], ["still recovering", "partly recovered", "ready to train"]))}
        {tile("Injury risk", inj.score + "%", word(inj.score, [35, 65], ["low", "worth watching", "high"]))}
        {tile("Growth", grTxt, grSay)}
      </View>
      {(inj.flags || []).map((f: Any, i: number) => <Text key={i} style={[ETYPE.callout, { marginBottom: SP.xs }]}>{plain(f.t)}</Text>)}
      <Label>What is feeding it</Label>
      {exs.length
        ? exs.map((n) => onEditor
          /* a movement opens the editor for which muscles it trains (index.html openMuscleEditor) */
          ? <PressableScale key={n} testID={`muscle-ex-${n}`} accessibilityRole="button" accessibilityHint="Change what it trains" scale={false}
              accessibilityLabel={joinLabel([n, `${r1(o.exs[n])} sets`])} onPress={() => onEditor(n)} contentStyle={s.line}>
              <Text style={[ETYPE.body, { flex: 1 }]}>{n}</Text>
              <Text style={[ETYPE.body, { color: E.ink2 }]}>{`${r1(o.exs[n])} sets`}</Text>
            </PressableScale>
          : <Line key={n} k={n} v={`${r1(o.exs[n])} sets`} />)
        : <Text style={ETYPE.callout}>{`Nothing in ${plain(A.win.label)}.`}</Text>}
      {onRegion && heads.length ? <Label>Its parts</Label> : null}
      {onRegion ? heads.map((k) => (
        <PressableScale key={k} testID={`region-${k}`} accessibilityRole="button" accessibilityHint="Opens this part of the muscle" scale={false}
          accessibilityLabel={joinLabel([e.REGIONS[k].name, `${Math.round(((A.rwk.share || {})[k] || 0) * 100)}% of your ${gName(g).toLowerCase()}`])}
          onPress={() => onRegion(k)} contentStyle={s.line}>
          <Text style={[ETYPE.body, { flex: 1 }]}>{e.REGIONS[k].name}</Text>
          <Text style={[ETYPE.body, { color: E.ink2 }]}>{`${Math.round(((A.rwk.share || {})[k] || 0) * 100)}%`}</Text>
        </PressableScale>)) : null}
      {mine.length ? <Label>Flagged</Label> : null}
      {mine.map((w: Any, i: number) => (
        <View key={i} accessible accessibilityLabel={joinLabel([w.act, w.detail], ". ")} style={{ marginBottom: SP.sm }}>
          <Text style={ETYPE.bodyStrong}>{plain(w.act)}</Text>
          <Text style={ETYPE.callout}>{plain(w.detail)}</Text>
        </View>))}
      <Button testID="muscle-done" kind="quiet" title="Done" onPress={onClose} />
    </BodySheet>
  );
}

/* WEIGH-IN --------------------------------------------------------------------------- */
export function WeighSheet({ day: dayNow, view, state, onSave, onDelete, onClose }:
  { day: string | null; view: BodyView; state: Any; onSave: (day: string, input: WeighInput) => void; onDelete: (day: string) => void; onClose: () => void }) {
  const day = useHeld(dayNow);
  if (!day) return null;
  const rec = state.bodyLog && state.bodyLog[day] || {};
  const last = view.list.filter((x) => x.w > 0)[0];
  const has = MEAS_ALL.some((f) => rec[f.k] > 0);
  return <WeighForm key={day} open={!!dayNow} day={day} view={view} rec={rec} last={last} has={has} state={state} onSave={onSave} onDelete={onDelete} onClose={onClose} />;
}
function WeighForm({ open, day, view, rec, last, has, state, onSave, onDelete, onClose }: Any) {
  /* what is typed lives in a ref and the inputs are uncontrolled, so a keystroke never re-renders
     the form and Save always reads what is on screen */
  const vals = useRef<Record<string, string>>({
    w: rec.w != null ? String(rec.w) : "", t: rec.t || hmNow(view.now),
    ...Object.fromEntries(MEAS_ALL.map((f) => [f.k, rec[f.k] != null ? String(rec[f.k]) : ""])),
  });
  const [t, setT] = useState<string>(vals.current.t);
  const [showTape, setShowTape] = useState(has);
  const [confirm, setConfirm] = useState(false);
  const len = lenWord(state);
  const fields = [...MEAS_FIELDS, ...MEAS_LEGACY.filter((f) => rec[f.k] > 0)];
  const input = (label: string, key: string, ph = "", kb: "decimal-pad" | "numbers-and-punctuation" = "decimal-pad", error?: string) => (
    <Field key={key} testID={`weigh-${key}`} label={label} defaultValue={vals.current[key]} placeholder={ph} error={error}
      onChangeText={(v) => { vals.current[key] = v; if (key === "t") setT(v); }} keyboardType={kb} style={{ marginTop: SP.md, marginBottom: 0 }} />);
  const timeBad = !!t && !hmOk(t);
  return (
    <BodySheet open={open} onClose={onClose} title="Weigh-in" testID="weigh-sheet">
      <Text style={ETYPE.callout}>
        {last && last.d !== day ? `You were ${fmtW(last.w, view.unit)} on ${last.d}.` : "Same scale, same time of day, and the number is worth something."}
      </Text>
      {input(`Bodyweight (${view.unit})`, "w", last ? String(last.w) : "e.g. 180")}
      {input("Time of day (24 hour, like 07:30)", "t", "", "numbers-and-punctuation", timeBad ? "Use hours and minutes, like 07:30. The time is left off until it is." : undefined)}
      <PressableScale testID="weigh-tape-toggle" accessibilityRole="button" accessibilityState={{ expanded: showTape }} onPress={() => setShowTape(!showTape)} scale={false} contentStyle={s.toggle}>
        <Text style={[ETYPE.bodyStrong, { color: E.ink }]}>Tape measurements <Text style={[ETYPE.callout, { color: E.ink2 }]}>{has ? "filled in" : "optional"}</Text></Text>
      </PressableScale>
      {showTape ? <View>
        {fields.map((f) => input(`${f.t} (${len})`, f.k))}
        <Text style={[ETYPE.callout, { marginTop: SP.sm }]}>
          {`Same spot every time. A tape moved ${len === "cm" ? "a couple of centimetres" : "an inch"} up your arm is worth more than a month of training, and the app cannot see that it moved. Left and right are asked for separately because the gap between them is worth knowing.`}
        </Text>
      </View> : null}
      <Button testID="weigh-save" title="Save" onPress={() => {
        const v = vals.current;
        onSave(day, { w: v.w, t: hmOk(v.t) ? v.t : "", tape: Object.fromEntries(MEAS_ALL.map((f) => [f.k, v[f.k] || ""])) });
      }} />
      {(rec.w > 0 || has) ? (confirm
        ? <View><Text style={[ETYPE.callout, { marginVertical: SP.sm }]}>Your bodyweight trend is worked out again without it.</Text>
            <Button testID="weigh-delete-yes" kind="danger" title="Delete entry" onPress={() => onDelete(day)} />
            <Button testID="weigh-delete-no" kind="quiet" title="Keep it" onPress={() => setConfirm(false)} /></View>
        : <Button testID="weigh-delete" kind="danger" title="Delete this entry" onPress={() => setConfirm(true)} />) : null}
      <Button kind="quiet" title="Cancel" onPress={onClose} />
    </BodySheet>
  );
}

/* SOMETHING HURT ---------------------------------------------------------------------
   index.html openHurt. Pick the movement, where it is and how bad, and say it. When one is
   already open on that movement the same sheet updates it, and offers the two ways out the
   web offers: SETTLED, which is the honest end of a real niggle and keeps the record while
   releasing the weight, and REMOVE, which is for one logged by mistake and takes the entry
   with it. Both exist because they are different things.

   The app is a training log and not a clinician, and the sheet says so, because a screen
   that collects where it hurts and how bad owes the reader that sentence. */
export function HurtSheet({ open, exName, options, current, onLog, onSettle, onRemove, onClose }:
  { open: boolean; exName: string | null; options: Any; current: Any;
    onLog: (exName: string, where: string, level: string, note: string) => void;
    onSettle: (id: Any, exName: string) => void; onRemove: (id: Any, exName: string) => void; onClose: () => void }) {
  const held = useHeld(open ? { exName, current } : null);
  const [ex, setEx] = useState<string | null>(exName);
  const [where, setWhere] = useState<string | null>((current && current.where) || null);
  const [level, setLevel] = useState<string | null>((current && current.level) || null);
  const [note, setNote] = useState<string>((current && current.note) || "");
  const [confirm, setConfirm] = useState(false);
  const cur = held && held.current;
  const name = ex || (held && held.exName) || null;
  const names: string[] = (options && options.names) || [];
  const areas: Any[] = (options && options.areas) || [];
  const levels: Any[] = (options && options.levels) || [];
  return (
    <BodySheet open={open} onClose={onClose} title="Something hurt" testID="hurt-sheet">
      {name
        ? <Text style={ETYPE.callout}>{`On ${name}. ${cur
            ? "You already have this logged. Saying it again updates it."
            : "Element 26 will hold the weight here until you say it has settled."}`}</Text>
        : <Text style={ETYPE.callout}>Which movement was it?</Text>}
      {!name || !exName ? <View style={s.wrap}>
        {names.slice(0, 40).map((n) => (
          <PressableScale key={n} testID={`hurt-ex-${n}`} accessibilityRole="button"
            accessibilityState={{ selected: ex === n }} onPress={() => setEx(n)} scale={false}
            contentStyle={[s.pick, ex === n && s.pickOn]}>
            <Text style={[ETYPE.body, ex === n && { color: E.bg }]}>{n}</Text>
          </PressableScale>))}
      </View> : null}

      <Label>Where</Label>
      <View style={s.wrap}>
        {areas.map((a) => (
          <PressableScale key={a.k} testID={`hurt-where-${a.k}`} accessibilityRole="button"
            accessibilityLabel={a.t} accessibilityState={{ selected: where === a.k }}
            onPress={() => setWhere(a.k)} scale={false} contentStyle={[s.pick, where === a.k && s.pickOn]}>
            <Text style={[ETYPE.body, where === a.k && { color: E.bg }]}>{a.t}</Text>
          </PressableScale>))}
      </View>

      <Label>How bad</Label>
      {levels.map((l) => (
        <PressableScale key={l.k} testID={`hurt-level-${l.k}`} accessibilityRole="button"
          accessibilityLabel={joinLabel([l.t, l.d])} accessibilityState={{ selected: level === l.k }}
          onPress={() => setLevel(l.k)} scale={false} contentStyle={[s.level, level === l.k && s.levelOn]}>
          <Text style={ETYPE.bodyStrong}>{l.t}</Text>
          <Text style={ETYPE.callout}>{l.d}</Text>
        </PressableScale>))}

      <Field testID="hurt-note" label="Anything to add? Optional" defaultValue={note}
        placeholder="e.g. only on the way down" onChangeText={setNote} style={{ marginTop: SP.md }} />

      <Button testID="hurt-save" title={cur ? "Update it" : "Log it"} disabled={!name || !where || !level}
        onPress={() => { if (name && where && level) onLog(name, where, level, note); }} />

      {cur ? (confirm
        ? <View>
            <Text style={[ETYPE.callout, { marginVertical: SP.sm }]}>On {name}. The record goes with it.</Text>
            <Button testID="hurt-remove-yes" kind="danger" title="Remove note" onPress={() => { setConfirm(false); onRemove(cur.id, name as string); }} />
            <Button testID="hurt-remove-no" kind="quiet" title="Keep it" onPress={() => setConfirm(false)} />
          </View>
        : <View>
            <Button testID="hurt-settled" kind="quiet" title="It has settled" onPress={() => onSettle(cur.id, name as string)} />
            <Button testID="hurt-remove" kind="quiet" title="Remove this note" onPress={() => setConfirm(true)} />
          </View>) : null}

      <Text style={[ETYPE.label, { marginTop: SP.md, color: E.ink3 }]}>
        {`${cur ? "Settled keeps the record and releases the weight. Remove deletes it, for one logged by mistake. " : ""}Element 26 is a training log, not a clinician. It can hold a weight down and remind you, but it cannot tell you what is wrong.`}
      </Text>
      <Button kind="quiet" title="Cancel" onPress={onClose} />
    </BodySheet>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: SP.sm, marginTop: SP.sm, marginBottom: SP.md },
  pick: { minHeight: 44, justifyContent: "center", paddingHorizontal: SP.md, borderRadius: R.inner, borderWidth: 1, borderColor: E.hair, borderCurve: "continuous" },
  pickOn: { backgroundColor: E.ink, borderColor: E.ink },
  level: { minHeight: 56, justifyContent: "center", paddingHorizontal: SP.md, paddingVertical: SP.sm, marginTop: SP.sm, borderRadius: R.inner, borderWidth: 1, borderColor: E.hair, borderCurve: "continuous" },
  levelOn: { borderColor: E.ink, borderWidth: 2 },
  line: { flexDirection: "row", alignItems: "center", gap: SP.md, paddingVertical: SP.sm, borderBottomWidth: 1, borderBottomColor: E.hair },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: SP.sm, marginVertical: SP.md },
  tile: { flexGrow: 1, flexBasis: "46%", borderRadius: R.inner, borderWidth: 1, borderColor: E.hair, padding: SP.md, borderCurve: "continuous" },
  toggle: { minHeight: 48, justifyContent: "center", marginTop: SP.md },
});
