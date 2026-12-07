/* SETTINGS > UNITS: the switch itself, as the web's Units page has it (index.html, the
   data-prefunits and data-unitundo handlers). With nothing logged it switches straight away.
   With anything logged it asks first, saves a backup, then converts every load (lib/unitswitch);
   if the backup cannot be saved nothing is changed. For 30 days "Undo the switch to ..." puts
   the old state back, keeping workouts logged since. Applied through AppState.replaceState. */
import { useCallback, useEffect, useState } from "react";
import * as buzz from "../../lib/haptics";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import type { State, Units } from "@element26/core";
import { useApp } from "../../state/AppState";
import {
  BACKUP_FAILED, confirmSwitchText, confirmUndoText, SWITCHED, switchUnits, undoButtonText, UNDO_FAILED, UNDONE,
  undoUnits, unitsIn, usableBackup, type UnitBackup,
} from "../../lib/unitswitch";
import { clearUnitBackup, loadUnitBackup, saveUnitBackup } from "../../lib/unitbackup";
import { Button, PressableScale } from "../kit";
import { announce } from "../a11y";
import { C, ELEV, FONT, GLASS, T, TYPE } from "../theme";

import { FS, R, SP } from "../tokens";
type Replace = (fn: (s: State) => State) => Promise<void>;
export interface SwitchDeps { state: State; accountId: string | null | undefined; replaceState: Replace; now: () => number }

/* The web's switchUnitsConverting(): {ok, n} or {ok:false, why:"backup"}. The backup is
   written before anything changes. Should the state move between the backup and the
   rewrite (a sync landing), the switch runs on the newer state and its backup is rewritten. */
export async function performSwitch(d: SwitchDeps, to: Units): Promise<{ ok: true; n: number } | { ok: false; why: "backup" }> {
  const snap = d.state;
  const first = switchUnits(snap, to, d.now());
  if (!first.backup) return { ok: true, n: 0 };
  try { await saveUnitBackup(d.accountId, first.backup); } catch { return { ok: false, why: "backup" }; }
  let used = first;
  await d.replaceState((s) => {
    if (s !== snap) used = switchUnits(s, to, d.now());
    return used.state;
  });
  if (used !== first && used.backup) { try { await saveUnitBackup(d.accountId, used.backup); } catch { /* the earlier backup stays */ } }
  return { ok: true, n: used.n };
}
/* The web's undoUnitSwitch(): true when the old state is back. */
export async function performUndo(d: SwitchDeps): Promise<boolean> {
  const b = usableBackup(await loadUnitBackup(d.accountId), d.now());
  if (!b || !undoUnits(d.state, b)) return false;
  let ok = true;
  await d.replaceState((s) => { const was = undoUnits(s, b); if (!was) { ok = false; return s; } return was; });
  if (ok) await clearUnitBackup(d.accountId);
  return ok;
}

export function UnitSwitch({ now = Date.now }: { now?: () => number }) {
  const app = useApp();
  const units = unitsIn(app.state);
  const acct = app.cred ? app.cred.id : null;
  const [backup, setBackup] = useState<UnitBackup | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  /* a result is spoken once as it appears */
  useEffect(() => { if (msg) announce(msg, { queue: true }); }, [msg]);
  const deps = (): SwitchDeps => ({ state: app.state, accountId: acct, replaceState: app.replaceState, now });

  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  useEffect(() => {
    let live = true;
    loadUnitBackup(acct).then((b) => { if (live) setBackup(usableBackup(b, now())); });
    return () => { live = false; };
  }, [acct, now, units, tick]);

  const convert = async (to: Units) => {
    setBusy(true);
    try {
      const r = await performSwitch(deps(), to);
      setMsg(r.ok ? SWITCHED(to) : BACKUP_FAILED);
    } finally { setBusy(false); reload(); }
  };
  const pick = async (to: Units) => {
    if (to === units || busy) return;
    /* The workout in progress is kept apart from the state on the phone, so a switch would
       leave its loads in the old unit. The web converts S.active; here it waits. */
    if (app.active) { setMsg("Finish or discard the workout in progress first, so its loads are converted too."); return; }
    const n = ((app.state as any).sessions || []).length;
    if (n === 0) {
      await app.replaceState((s) => ({ ...s, prefs: { ...((s as any).prefs || {}), units: to } } as State));
      setMsg(to === "kg" ? "Loads shown in kilos" : "Loads shown in pounds");
      return;
    }
    const t = confirmSwitchText(app.state, to);
    Alert.alert(t.title, t.body + "\n\n" + t.meta, [
      { text: t.no, style: "cancel" },
      { text: t.yes, onPress: () => { convert(to); } },
    ]);
  };
  const undo = () => {
    if (!backup || busy) return;
    const t = confirmUndoText(backup);
    Alert.alert(t.title, t.body, [
      { text: t.no, style: "cancel" },
      { text: t.yes, onPress: async () => {
        setBusy(true);
        try { setMsg(await performUndo(deps()) ? UNDONE(backup) : UNDO_FAILED); }
        finally { setBusy(false); reload(); }
      } },
    ]);
  };

  const opt = (v: Units, title: string, sub: string) => {
    const on = units === v;
    return (
      <PressableScale key={v} testID={"units-" + v} accessibilityRole="radio" accessibilityState={{ selected: on, checked: on, disabled: busy }} feel="none"
        accessibilityLabel={title + ". " + sub} disabled={busy} onPress={buzz.withSelect(() => { pick(v); })}
        style={{ flex: 1 }} contentStyle={[s.opt, on && s.optOn]}>
        <Text style={[s.optT, on && { color: C.bg }]}>{title}</Text>
        <Text style={[TYPE.caption, { marginTop: SP.xs }, on && { color: C.bg }]}>{sub}</Text>
      </PressableScale>
    );
  };
  return (
    <View>
      <View style={s.seg} accessibilityRole="radiogroup" accessibilityLabel="Units">
        {opt("lb", "Pounds", "Loads shown and entered in lb.")}
        {opt("kg", "Kilos", "Loads shown and entered in kg.")}
      </View>
      {backup ? <Button testID="units-undo" kind="quiet" title={undoButtonText(backup)} disabled={busy} onPress={undo} /> : null}
      {msg ? <Text style={[T.small, { marginTop: SP.sm }]} testID="units-msg" accessibilityLiveRegion="polite">{msg}</Text> : null}
    </View>
  );
}
const s = StyleSheet.create({
  seg: { flexDirection: "row", gap: SP.sm, marginTop: SP.sm },
  opt: { minHeight: 72, borderRadius: R.inner, borderCurve: "continuous", padding: SP.md, backgroundColor: GLASS.regular.tint, borderWidth: 1, borderColor: GLASS.regular.border },
  optOn: { backgroundColor: C.text, borderColor: C.text, boxShadow: ELEV.glow("rgba(233,230,225,.22)") },
  optT: { fontFamily: FONT, fontSize: FS.strong, fontWeight: "600", color: C.text },
});
