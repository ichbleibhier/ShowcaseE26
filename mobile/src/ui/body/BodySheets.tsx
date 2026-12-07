/* The two sheets the Body tab opens: a muscle's detail (the web's openGroupDetail) and the
   weigh-in (openBodyLog). Both are plain Modals. Every figure is the engine's. */
import { useRef, useState, type ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { C, FONT, T } from "../theme";
import { Button, Label } from "../kit";
import { joinLabel } from "../a11y";
import {
  MEAS_ALL, MEAS_FIELDS, MEAS_LEGACY, bandKey, dayList, fmtW, gName, hmNow, hmOk, lastTrained, lenWord, pendingDays, plain, r1,
  stateText, word, type BodyView, type WeighInput, BAND_COLOR,
} from "./model";

import { DANGER_INK, FS, R, SP } from "../tokens";
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

export function BodySheet({ open, onClose, title, children, testID }: { open: boolean; onClose: () => void; title: string; children: ReactNode; testID?: string }) {
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} accessibilityViewIsModal>
      <View style={s.wrap} testID={testID}>
        <Pressable style={s.back} onPress={onClose} accessible={false} importantForAccessibility="no" />
        <View style={s.sheet}>
          <Text accessibilityRole="header" style={T.h2}>{title}</Text>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ marginTop: SP.md }}>{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const Line = ({ k, v, color }: { k: string; v: string; color?: string }) => (
  <View accessible accessibilityLabel={joinLabel([k, v])} style={s.line}>
    <Text style={[T.body, { flex: 1 }]}>{k}</Text>
    <Text style={[T.body, { color: color || C.dim, flexShrink: 1, textAlign: "right" }]}>{v}</Text>
  </View>
);

/* MUSCLE DETAIL ---------------------------------------------------------------------- */
export function MuscleSheet({ g, view, onClose }: { g: string | null; view: BodyView; onClose: () => void }) {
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
      <Text style={T.small}>{k}</Text>
      <Text style={[T.h2, c ? { color: c } : null]}>{v}</Text>
      <Text style={T.small}>{say}</Text>
    </View>);
  const grTxt = gr.score == null ? "-" : gr.isNew ? "new" : (gr.strP >= 0 ? "+" : "") + Math.round(gr.strP * 100) + "%";
  const grSay = gr.score == null ? "no recent data" : gr.isNew ? "first block" : gr.strP > 0.02 ? "strength rising" : gr.strP < -0.02 ? "strength dipping" : "holding steady";
  return (
    <BodySheet open onClose={onClose} title={gName(g)} testID="muscle-sheet">
      <Line k="Right now" v={stateText(A, g) + "."} color={col} />
      <Label>{`Your ${gName(g).toLowerCase()}, ${A.win.short}`}</Label>
      <Line k="Hard sets" v={`${r1(o.sets || 0)} of ${L.mav} target`} color={col} />
      <Line k="Your range" v={`MEV ${L.mev}, MAV ${L.mav}, MRV ${L.mrv}`} />
      {conf ? <Line k="Where the range comes from" v={plain(conf.label)} /> : null}
      {conf ? <Text style={[T.small, { marginBottom: SP.sm }]}>{plain(conf.note)}</Text> : null}
      <Line k="Trained" v={`${lastTrained(o, now)}, ${o.days || 0} ${(o.days || 0) === 1 ? "session" : "sessions"}`} />
      {queuedSets > 0 ? <Line k="Still scheduled" v={`${r1(queuedSets)} sets on ${dayList(days)}`} /> : null}
      <View style={s.tiles}>
        {tile("How tired", A.fat[g] + "%", word(A.fat[g], [35, 65], ["fresh", "getting tired", "very tired"]))}
        {tile("Recovered", A.rec[g] + "%", word(A.rec[g], [50, 80], ["still recovering", "partly recovered", "ready to train"]))}
        {tile("Injury risk", inj.score + "%", word(inj.score, [35, 65], ["low", "worth watching", "high"]))}
        {tile("Growth", grTxt, grSay)}
      </View>
      {(inj.flags || []).map((f: Any, i: number) => <Text key={i} style={[T.small, { marginBottom: SP.xs }]}>{plain(f.t)}</Text>)}
      <Label>What is feeding it</Label>
      {exs.length
        ? exs.map((n) => <Line key={n} k={n} v={`${r1(o.exs[n])} sets`} />)
        : <Text style={T.small}>{`Nothing in ${plain(A.win.label)}.`}</Text>}
      {mine.length ? <Label>Flagged</Label> : null}
      {mine.map((w: Any, i: number) => (
        <View key={i} accessible accessibilityLabel={joinLabel([w.act, w.detail], ". ")} style={{ marginBottom: SP.sm }}>
          <Text style={T.body}>{plain(w.act)}</Text>
          <Text style={T.small}>{plain(w.detail)}</Text>
        </View>))}
      <Button testID="muscle-done" kind="quiet" title="Done" onPress={onClose} />
    </BodySheet>
  );
}

/* WEIGH-IN --------------------------------------------------------------------------- */
export function WeighSheet({ day, view, state, onSave, onDelete, onClose }:
  { day: string | null; view: BodyView; state: Any; onSave: (day: string, input: WeighInput) => void; onDelete: (day: string) => void; onClose: () => void }) {
  if (!day) return null;
  const rec = state.bodyLog && state.bodyLog[day] || {};
  const last = view.list.filter((x) => x.w > 0)[0];
  const has = MEAS_ALL.some((f) => rec[f.k] > 0);
  return <WeighForm key={day} day={day} view={view} rec={rec} last={last} has={has} state={state} onSave={onSave} onDelete={onDelete} onClose={onClose} />;
}
function WeighForm({ day, view, rec, last, has, state, onSave, onDelete, onClose }: Any) {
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
  const input = (label: string, key: string, ph = "", kb: "decimal-pad" | "numbers-and-punctuation" = "decimal-pad") => (
    <View style={{ marginTop: SP.md }} key={key}>
      <Text style={T.small}>{label}</Text>
      <TextInput testID={`weigh-${key}`} accessibilityLabel={label} defaultValue={vals.current[key]} placeholder={ph} placeholderTextColor={C.faint}
        onChangeText={(v) => { vals.current[key] = v; if (key === "t") setT(v); }} keyboardType={kb} style={s.input} />
    </View>);
  const timeBad = !!t && !hmOk(t);
  return (
    <BodySheet open onClose={onClose} title="Weigh-in" testID="weigh-sheet">
      <Text style={T.small}>
        {last && last.d !== day ? `You were ${fmtW(last.w, view.unit)} on ${last.d}.` : "Same scale, same time of day, and the number is worth something."}
      </Text>
      {input(`Bodyweight (${view.unit})`, "w", last ? String(last.w) : "e.g. 180")}
      {input("Time of day (24 hour, like 07:30)", "t", "", "numbers-and-punctuation")}
      {timeBad ? <Text style={[T.small, { color: DANGER_INK }]}>Use hours and minutes, like 07:30. The time is left off until it is.</Text> : null}
      <Pressable testID="weigh-tape-toggle" accessibilityRole="button" accessibilityState={{ expanded: showTape }} onPress={() => setShowTape(!showTape)} style={s.toggle}>
        <Text style={T.body}>Tape measurements <Text style={T.small}>{has ? "filled in" : "optional"}</Text></Text>
      </Pressable>
      {showTape ? <View>
        {fields.map((f) => input(`${f.t} (${len})`, f.k))}
        <Text style={[T.small, { marginTop: SP.sm }]}>
          {`Same spot every time. A tape moved ${len === "cm" ? "a couple of centimetres" : "an inch"} up your arm is worth more than a month of training, and the app cannot see that it moved. Left and right are asked for separately because the gap between them is worth knowing.`}
        </Text>
      </View> : null}
      <Button testID="weigh-save" title="Save" onPress={() => {
        const v = vals.current;
        onSave(day, { w: v.w, t: hmOk(v.t) ? v.t : "", tape: Object.fromEntries(MEAS_ALL.map((f) => [f.k, v[f.k] || ""])) });
      }} />
      {(rec.w > 0 || has) ? (confirm
        ? <View><Text style={[T.small, { marginVertical: SP.sm }]}>Your bodyweight trend is worked out again without it.</Text>
            <Button testID="weigh-delete-yes" kind="danger" title="Delete entry" onPress={() => onDelete(day)} />
            <Button testID="weigh-delete-no" kind="quiet" title="Keep it" onPress={() => setConfirm(false)} /></View>
        : <Button testID="weigh-delete" kind="danger" title="Delete this entry" onPress={() => setConfirm(true)} />) : null}
      <Button kind="quiet" title="Cancel" onPress={onClose} />
    </BodySheet>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, justifyContent: "flex-end" },
  back: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,.6)" },
  sheet: { backgroundColor: C.card, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: SP.xl, paddingBottom: 34, maxHeight: "88%", borderWidth: StyleSheet.hairlineWidth, borderColor: C.line },
  line: { flexDirection: "row", alignItems: "center", gap: SP.md, paddingVertical: SP.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.rule },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: SP.sm, marginVertical: SP.md },
  tile: { flexGrow: 1, flexBasis: "46%", backgroundColor: C.card2, borderRadius: R.control, padding: SP.md },
  input: { fontFamily: FONT, fontSize: FS.strong, color: C.text, minHeight: 48, borderRadius: R.control, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line, backgroundColor: C.card2, paddingHorizontal: SP.md, marginTop: SP.xs },
  toggle: { minHeight: 48, justifyContent: "center", marginTop: SP.md },
});
