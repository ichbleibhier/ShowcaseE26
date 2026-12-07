/* The two sheets the Body tab opens: a muscle's detail (the web's openGroupDetail) and the
   weigh-in (openBodyLog). Both are the kit's glass Sheet (redesign RB2): a spring up, a flick down to close, the form
   scrolling inside it. A sheet keeps its last content while it closes, so it leaves smoothly. Every figure is the engine's. */
import { useRef, useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { ACCENT, GLASS, INK, TYPE } from "../theme";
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
function useHeld<T>(v: T | null): T | null { const r = useRef<T | null>(v); if (v) r.current = v; return v || r.current; }

const Line = ({ k, v, color }: { k: string; v: string; color?: string }) => (
  <View accessible accessibilityLabel={joinLabel([k, v])} style={s.line}>
    <Text style={[TYPE.body, { flex: 1 }]}>{k}</Text>
    <Text style={[TYPE.body, { color: color || INK.two, flexShrink: 1, textAlign: "right" }]}>{v}</Text>
  </View>
);

/* MUSCLE DETAIL ---------------------------------------------------------------------- */
export function MuscleSheet({ g: gNow, view, onClose }: { g: string | null; view: BodyView; onClose: () => void }) {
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
  const tile = (k: string, v: string, say: string, c?: string) => (
    <View accessible accessibilityLabel={joinLabel([k, v, say])} style={s.tile} key={k}>
      <Text style={TYPE.caption}>{k}</Text>
      <Text style={[TYPE.title, c ? { color: c } : null]}>{v}</Text>
      <Text style={TYPE.caption}>{say}</Text>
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
      {conf ? <Text style={[TYPE.callout, { marginBottom: SP.sm }]}>{plain(conf.note)}</Text> : null}
      <Line k="Trained" v={`${lastTrained(o, now)}, ${o.days || 0} ${(o.days || 0) === 1 ? "session" : "sessions"}`} />
      {queuedSets > 0 ? <Line k="Still scheduled" v={`${r1(queuedSets)} sets on ${dayList(days)}`} /> : null}
      <View style={s.tiles}>
        {tile("How tired", A.fat[g] + "%", word(A.fat[g], [35, 65], ["fresh", "getting tired", "very tired"]))}
        {tile("Recovered", A.rec[g] + "%", word(A.rec[g], [50, 80], ["still recovering", "partly recovered", "ready to train"]))}
        {tile("Injury risk", inj.score + "%", word(inj.score, [35, 65], ["low", "worth watching", "high"]))}
        {tile("Growth", grTxt, grSay)}
      </View>
      {(inj.flags || []).map((f: Any, i: number) => <Text key={i} style={[TYPE.callout, { marginBottom: SP.xs }]}>{plain(f.t)}</Text>)}
      <Label>What is feeding it</Label>
      {exs.length
        ? exs.map((n) => <Line key={n} k={n} v={`${r1(o.exs[n])} sets`} />)
        : <Text style={TYPE.callout}>{`Nothing in ${plain(A.win.label)}.`}</Text>}
      {mine.length ? <Label>Flagged</Label> : null}
      {mine.map((w: Any, i: number) => (
        <View key={i} accessible accessibilityLabel={joinLabel([w.act, w.detail], ". ")} style={{ marginBottom: SP.sm }}>
          <Text style={TYPE.bodyStrong}>{plain(w.act)}</Text>
          <Text style={TYPE.callout}>{plain(w.detail)}</Text>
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
      <Text style={TYPE.callout}>
        {last && last.d !== day ? `You were ${fmtW(last.w, view.unit)} on ${last.d}.` : "Same scale, same time of day, and the number is worth something."}
      </Text>
      {input(`Bodyweight (${view.unit})`, "w", last ? String(last.w) : "e.g. 180")}
      {input("Time of day (24 hour, like 07:30)", "t", "", "numbers-and-punctuation", timeBad ? "Use hours and minutes, like 07:30. The time is left off until it is." : undefined)}
      <PressableScale testID="weigh-tape-toggle" accessibilityRole="button" accessibilityState={{ expanded: showTape }} onPress={() => setShowTape(!showTape)} scale={false} contentStyle={s.toggle}>
        <Text style={[TYPE.bodyStrong, { color: ACCENT.ink }]}>Tape measurements <Text style={[TYPE.callout, { color: INK.two }]}>{has ? "filled in" : "optional"}</Text></Text>
      </PressableScale>
      {showTape ? <View>
        {fields.map((f) => input(`${f.t} (${len})`, f.k))}
        <Text style={[TYPE.callout, { marginTop: SP.sm }]}>
          {`Same spot every time. A tape moved ${len === "cm" ? "a couple of centimetres" : "an inch"} up your arm is worth more than a month of training, and the app cannot see that it moved. Left and right are asked for separately because the gap between them is worth knowing.`}
        </Text>
      </View> : null}
      <Button testID="weigh-save" title="Save" onPress={() => {
        const v = vals.current;
        onSave(day, { w: v.w, t: hmOk(v.t) ? v.t : "", tape: Object.fromEntries(MEAS_ALL.map((f) => [f.k, v[f.k] || ""])) });
      }} />
      {(rec.w > 0 || has) ? (confirm
        ? <View><Text style={[TYPE.callout, { marginVertical: SP.sm }]}>Your bodyweight trend is worked out again without it.</Text>
            <Button testID="weigh-delete-yes" kind="danger" title="Delete entry" onPress={() => onDelete(day)} />
            <Button testID="weigh-delete-no" kind="quiet" title="Keep it" onPress={() => setConfirm(false)} /></View>
        : <Button testID="weigh-delete" kind="danger" title="Delete this entry" onPress={() => setConfirm(true)} />) : null}
      <Button kind="quiet" title="Cancel" onPress={onClose} />
    </BodySheet>
  );
}

const s = StyleSheet.create({
  line: { flexDirection: "row", alignItems: "center", gap: SP.md, paddingVertical: SP.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "rgba(255,255,255,.09)" },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: SP.sm, marginVertical: SP.md },
  tile: { flexGrow: 1, flexBasis: "46%", backgroundColor: GLASS.thin.tint, borderRadius: R.inner, borderWidth: StyleSheet.hairlineWidth, borderColor: GLASS.thin.border, padding: SP.md, borderCurve: "continuous" },
  toggle: { minHeight: 48, justifyContent: "center", marginTop: SP.md },
});
