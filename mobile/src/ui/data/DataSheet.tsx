/* "YOUR DATA" (lane DT, owner decision 10): save a backup file, export the history CSV, and
   restore from a backup file carefully. A full-screen sheet; Settings opens it (the lead adds
   that row). No GitHub.

   Restore, step by step: pick a file -> read and check it as the web's importJSON does (a
   wrong or broken file is refused in plain words, nothing changes) -> a preview of what is in
   it and what will change -> on "Restore", a safety copy of everything on this phone is
   written first (its own key, safety.ts); if that cannot be written, nothing is restored ->
   the restore goes through AppState.replaceState, so it is saved and synced like any change
   -> Undo, right there and for as long as the app stays open (the copy itself stays on the
   phone until the next restore or sign-out).

   Signed in: the web's rule (index.html adoptBackup: save(); queueSync()). The restored state
   is stamped now, so it is the newest copy and goes up to the account as it is; the account
   does not overwrite it, and it overwrites the account. The preview says so. A merge keeps
   both; a replace also replaces the account's copy, which is why Replace asks twice. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Alert, Modal, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../../state/AppState";
import { E, ETYPE } from "../theme";
import { ED, SP } from "../tokens";
import { announce, joinLabel, useFocusOnChange } from "../a11y";
import { Segmented } from "../kit";
import { DisplayWord, DoneCheck, HairlineRow, PrimaryButton, SecondaryButton, SectionLabel, StatTriplet } from "../editorial";
import { Mini } from "../plan/parts";
import { backupFile, badRecords, csvFile, exportSummary, previewOf, readBackup, restoreFrom, safetyOf, undoRestore, type Mode, type Preview } from "./model";
import { pickBackup, PickError, shareFile } from "./files";
import { loadSafety, saveSafety } from "./safety";
import { BwFixSheet } from "../workout/BwFixSheet";
import { bwFixDo, bwFixFacts, bwFixPreview } from "../workout/barkit";
import { unitsOf } from "../../lib/workout";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
type Step = "home" | "preview" | "done";

/* The last restore made while the app has been open: Undo stays on offer until the app is
   closed, even after this sheet is. Reset by a restart (and by undoing it). */
let lastRestore: { at: number; said: string; account: string | null } | null = null;
export const _resetDataSession = () => { lastRestore = null; };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const dayText = (d: string | null): string => {
  const m = d && /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : "";
};
const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const clock = (ms: number) => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };

export interface DataSheetProps { visible: boolean; onClose: () => void; now?: () => number }
export function DataSheet({ visible, onClose, now = Date.now }: DataSheetProps) {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const acct = app.cred ? app.cred.id : null;
  const [step, setStep] = useState<Step>("home");
  const [busy, setBusy] = useState<"" | "backup" | "csv" | "pick" | "restore" | "undo">("");
  const [msg, setMsg] = useState("");
  const [file, setFile] = useState<{ name: string; data: Any; preview: Preview } | null>(null);
  const [mode, setMode] = useState<Mode>("merge");
  const [said, setSaid] = useState("");
  const [undone, setUndone] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  /* COUNTING YOURSELF IN, AFTER THE FACT (index.html openBwFix). A dip or a pull-up logged as only
     what was on the belt has read low ever since, and the fix is a correction to the log, which is
     where corrections to the log belong. */
  const [bwFix, setBwFix] = useState(false);
  const scroll = useRef<Any>(null);
  const head = useFocusOnChange(step);
  const say = (m: string) => { setMsg(m); if (m) announce(m, { queue: true }); };
  const go = (s: Step) => { setMsg(""); setStep(s); scroll.current?.scrollTo?.({ y: 0, animated: false }); };
  useEffect(() => { if (visible) setCanUndo(!!lastRestore && lastRestore.account === acct); }, [visible, acct]);

  const reset = () => { setStep("home"); setMsg(""); setFile(null); setMode("merge"); setSaid(""); setUndone(false); };
  const close = () => { if (busy) return; onClose(); reset(); };
  const sum = exportSummary(app.state);
  /* THE RECORDS THAT COULD NOT BE READ (index.html badRecordsReport). The row appears only when
     there is something set aside, because a row for nothing is a worry for nothing. */
  const bad = badRecords(app.state, app.active, now());

  /* nothing acts on the state before the app has loaded it (Settings only opens once it has) */
  const notReady = app.mode !== "ready";
  const out = async (kind: "backup" | "csv") => {
    if (busy || notReady) return;
    setBusy(kind); say("");
    try {
      const f = kind === "backup" ? backupFile(app.state, app.meta.name, now()) : csvFile(app.state, app.meta.name, now());
      const r = await shareFile(f);
      say(r === "unavailable" ? "This phone can't open the share sheet, so the file could not be handed over." : "");
    } catch {
      say(kind === "backup" ? "Couldn't make the backup file. Nothing was changed." : "Couldn't make the CSV. Nothing was changed.");
    } finally { setBusy(""); }
  };

  const pick = async () => {
    if (busy || notReady) return;
    if (app.active) { say("Finish or discard the workout in progress first."); return; }
    setBusy("pick"); say("");
    try {
      const got = await pickBackup();
      if (!got) return;
      const r = readBackup(got.text);
      if (!r.ok) { say(r.why); return; }
      const preview = previewOf(r.data, app.state, now());
      setFile({ name: got.name, data: r.data, preview });
      setMode("merge");
      go("preview");
    } catch (e) {
      say(e instanceof PickError ? e.message : "Couldn't read that file.");
    } finally { setBusy(""); }
  };

  const doRestore = async () => {
    if (!file || busy || notReady) return;
    if (app.active) { say("Finish or discard the workout in progress first."); return; }
    setBusy("restore");
    try {
      const at = now();
      /* the safety copy first; no copy, no restore */
      try { await saveSafety(acct, safetyOf(app.state, mode, file.name, at)); }
      catch { say("Couldn't keep a copy of what's on this phone, so nothing was restored."); return; }
      let text = "";
      await app.replaceState((s) => { const r = restoreFrom(s, file.data, mode, at); text = r.said; return r.state; });
      lastRestore = { at, said: text, account: acct };
      setCanUndo(true); setUndone(false); setSaid(text);
      go("done");
      announce(text, { queue: true });
    } catch (e: Any) {
      say("The restore failed: " + ((e && e.message) || "unknown error") + ". Nothing was changed.");
    } finally { setBusy(""); }
  };
  const restore = () => {
    if (!file || busy) return;
    const p = file.preview;
    if (mode === "replace" && p.have) {
      Alert.alert(`Replace all ${plural(p.have, "workout")}?`,
        `Everything on this phone${app.cred ? " and in your account" : ""} is replaced by the file's ${plural(p.sessions, "workout")}. A copy of what's here now is kept on this phone, so you can undo.`,
        [{ text: "Cancel", style: "cancel" }, { text: "Replace everything", style: "destructive", onPress: () => { void doRestore(); } }]);
      return;
    }
    void doRestore();
  };

  const undo = async () => {
    if (busy || notReady) return;
    if (app.active) { say("Finish or discard the workout in progress first."); return; }
    setBusy("undo");
    try {
      const b = await loadSafety(acct);
      const was = undoRestore(app.state, b);
      if (!b || !was) { say("The copy from before the restore can't be read, so nothing was changed."); return; }
      /* what the restore brought in is kept as the copy in turn, so undoing loses nothing either */
      try { await saveSafety(acct, safetyOf(app.state, b.mode, b.file, now())); }
      catch { say("Couldn't keep a copy of what's on this phone, so nothing was changed."); return; }
      await app.replaceState(() => was);
      lastRestore = null;
      setCanUndo(false); setUndone(true);
      const n = Array.isArray((was as Any).sessions) ? (was as Any).sessions.length : 0;
      say(`Put back. ${plural(n, "workout")}, as before the restore.`);
    } catch (e: Any) {
      say("Undo failed: " + ((e && e.message) || "unknown error") + ". Nothing was changed.");
    } finally { setBusy(""); }
  };

  const title = (word: string, label: string) => (
    <View ref={head} accessible accessibilityRole="header" accessibilityLabel={label} style={{ marginHorizontal: ED.gutter, marginTop: SP.lg }}>
      <DisplayWord word={word} size="m" testID={`dt-title-${step}`} />
    </View>
  );
  const undoRow = canUndo && lastRestore ? (
    <>
      <SectionLabel>Last restore</SectionLabel>
      <HairlineRow label="Undo the restore" value={clock(lastRestore.at)} sub={`${lastRestore.said}. Puts back what was here before; workouts logged since are kept.`}
        onPress={undo} testID="dt-undo-row" last />
    </>
  ) : null;

  let body: ReactNode = null;
  if (step === "home") {
    body = (
      <>
        {title("your data", "Your data")}
        <Text style={[ETYPE.callout, { marginHorizontal: ED.gutter, marginTop: SP.md }]} testID="dt-summary">
          {plural(sum.sessions, "workout")} on this phone{sum.rest ? `, ${plural(sum.rest, "rest day")}` : ""}. A backup file opens in the web app too.
        </Text>
        <View style={{ marginHorizontal: ED.gutter, marginTop: SP.xl }}>
          <PrimaryButton title={busy === "backup" ? "Making the file…" : "Save a backup file"} onPress={() => out("backup")} disabled={!!busy} testID="dt-backup" block />
          <Text style={[ETYPE.label, { marginTop: SP.sm }]}>Everything you've logged and set, in the web's backup format. Your sign-in is not in it. Save it to Files, AirDrop or mail it.</Text>
        </View>
        <SectionLabel>More</SectionLabel>
        <HairlineRow label={busy === "csv" ? "Making the CSV…" : "Export history as CSV"} sub="One row per exercise, one column per set, for a spreadsheet."
          onPress={() => out("csv")} testID="dt-csv" />
        <HairlineRow label={busy === "pick" ? "Reading the file…" : "Restore from a file"} sub="Pick a backup. You see what's in it before anything changes."
          onPress={pick} testID="dt-restore" />
        {/* index.html openBwFix: the sets that are missing you, put right with your weight on the day */}
        <HairlineRow label="Count yourself in" sub="Dips and pull-ups logged as only what was on the belt. Adds your weight on the day to those sets."
          onPress={() => setBwFix(true)} testID="dt-bwfix" last={!bad} />
        {bad ? <HairlineRow testID="dt-setaside" label="Send the records that could not be read"
          sub={`${plural(bad.sessions, "workout")} with something set aside. Just those records, so you can send it without reading it first.`}
          last onPress={async () => {
            try { const r = await shareFile(bad.file); if (r !== "shared") say("Sharing is not available on this device."); }
            catch { say("Couldn't write the file. Try again."); }
          }} /> : null}
        {undoRow}
      </>
    );
  } else if (step === "preview" && file) {
    const p = file.preview;
    const range = p.first && p.last ? (p.first === p.last ? dayText(p.first) : `${dayText(p.first)} to ${dayText(p.last)}`) : "no dates";
    const what = mode === "merge"
      ? `The file's workouts join the ${plural(p.have, "workout")} already here; the same workout in both keeps the copy finished last. The plan and settings come from the file.`
      : `Everything on this phone is replaced by the file: its ${plural(p.sessions, "workout")}, its plan and its settings. The ${plural(p.have, "workout")} here now go.`;
    body = (
      <>
        {title("restore", "Restore from a file")}
        <Text style={[ETYPE.callout, { marginHorizontal: ED.gutter, marginTop: SP.md }]} numberOfLines={3}>{file.name}</Text>
        <View style={{ marginTop: SP.xl }}>
          <StatTriplet testID="dt-stats" items={[{ value: p.sessions, caption: p.sessions === 1 ? "workout in the file" : "workouts in the file" },
            { value: p.have, caption: "here now" }]} />
        </View>
        <SectionLabel>In the file</SectionLabel>
        <HairlineRow label="Workouts" value={range} testID="dt-range" />
        <HairlineRow label="Plan" value={p.plan || "none"} testID="dt-plan" />
        <HairlineRow label="Made by" value={p.version ? `Element 26, ${p.version}` : "an older version"} sub={p.exportedAt ? `Saved ${dayText(new Date(p.exportedAt).toISOString().slice(0, 10))}` : undefined} testID="dt-version" last />
        {p.have ? (
          <>
            <SectionLabel>How</SectionLabel>
            <View style={{ marginHorizontal: ED.gutter }}>
              <Segmented value={mode} items={[
                { id: "merge", label: "Add to mine", onPress: () => setMode("merge"), testID: "dt-mode-merge" },
                { id: "replace", label: "Replace everything", onPress: () => setMode("replace"), testID: "dt-mode-replace" },
              ]} />
            </View>
          </>
        ) : null}
        <SectionLabel>What happens</SectionLabel>
        <View style={{ marginHorizontal: ED.gutter }} accessible testID="dt-what"
          accessibilityLabel={joinLabel([p.have ? what : `The file's ${plural(p.sessions, "workout")}, its plan and its settings come onto this phone.`,
            "A copy of what's here now is kept on this phone first, so you can undo.", app.cred ? "You're signed in, so your account gets this too; your other devices pick it up when they next sync." : ""], " ")}>
          <Text style={ETYPE.body}>{p.have ? what : `The file's ${plural(p.sessions, "workout")}, its plan and its settings come onto this phone.`}</Text>
          <Text style={[ETYPE.callout, { marginTop: SP.sm }]}>A copy of what's here now is kept on this phone first, so you can undo.</Text>
          {app.cred ? <Text style={[ETYPE.callout, { marginTop: SP.sm }]} testID="dt-signed-in">You're signed in, so your account gets this too; your other devices pick it up when they next sync.</Text> : null}
        </View>
        <View style={{ marginHorizontal: ED.gutter, marginTop: SP.xl }}>
          <PrimaryButton title={busy === "restore" ? "Restoring…" : mode === "replace" && p.have ? "Replace with the file" : p.have ? `Add ${plural(p.sessions, "workout")}` : "Restore"}
            onPress={restore} disabled={!!busy} testID="dt-go" block />
          <View style={{ marginTop: SP.sm }}><SecondaryButton title="Pick another file" onPress={pick} disabled={!!busy} testID="dt-repick" /></View>
          <View style={{ marginTop: SP.sm }}><SecondaryButton title="Cancel" onPress={() => { setFile(null); go("home"); }} disabled={!!busy} testID="dt-cancel" /></View>
        </View>
      </>
    );
  } else if (step === "done") {
    body = (
      <>
        {title(undone ? "put back" : "restored", undone ? "Put back" : "Restored")}
        <View style={{ marginHorizontal: ED.gutter, marginTop: SP.xl, flexDirection: "row", alignItems: "center", gap: SP.md }}>
          <DoneCheck done={!undone} size={44} label={undone ? "Restore undone" : "Restore done"} testID="dt-done-check" />
          <Text style={[ETYPE.body, { flex: 1 }]} testID="dt-said">{undone ? "Your data is as it was before the restore." : said + "."}</Text>
        </View>
        <View style={{ marginHorizontal: ED.gutter, marginTop: SP.xl }}>
          <PrimaryButton title="Done" onPress={close} testID="dt-finish" block />
          {canUndo ? <View style={{ marginTop: SP.sm }}><SecondaryButton title={busy === "undo" ? "Putting it back…" : "Undo"} onPress={undo} disabled={!!busy} testID="dt-undo" /></View> : null}
        </View>
      </>
    );
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close} presentationStyle="fullScreen">
      <View style={{ flex: 1, backgroundColor: E.bg }} testID="dt-sheet">
        <View style={{ paddingTop: insets.top + SP.sm, paddingHorizontal: ED.gutter, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={ETYPE.meta}>{step === "preview" ? "Check before you restore" : step === "done" ? (undone ? "Undone" : "Restored") : "Settings"}</Text>
          <Mini title="Close" label="Close your data" onPress={close} disabled={!!busy} testID="dt-close" />
        </View>
        <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: insets.bottom + 48, paddingTop: SP.sm }}>
          {body}
          {msg ? <Text style={[ETYPE.callout, { marginTop: SP.lg, marginHorizontal: ED.gutter, color: E.ink }]} accessibilityLiveRegion="polite" testID="dt-msg">{msg}</Text> : null}
        </ScrollView>
        {bwFix ? <BwFixSheet facts={bwFixFacts(app.state, now())}
          preview={(keys) => bwFixPreview(app.state, now(), keys)}
          fmt={(n) => `${Math.round(n * 10) / 10} ${unitsOf(app.state)}`}
          dateWord={(d) => dayText(d)}
          onGo={(keys) => { const r = bwFixDo(app.state, now(), keys); setBwFix(false);
            void app.replaceState(() => r.state); say(r.said); }}
          onClose={() => setBwFix(false)} /> : null}
      </View>
    </Modal>
  );
}
