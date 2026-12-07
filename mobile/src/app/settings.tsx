/* SETTINGS. The account (ID shown, key behind a tap), sync status and Sync now, and the two
   ways out: sign out of this phone, and delete the account itself, inside the app, as
   Apple guideline 5.1.1(v) and Google Play's account-deletion policy require. */
import { useEffect, useRef, useState } from "react";
import { Alert, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import Constants from "expo-constants";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as buzz from "../lib/haptics";
import { useApp } from "../state/AppState";
import { unitsOf } from "../lib/workout";
import { GlassHero } from "../ui/glass/GlassHero";
import { ReportProblem, type Sender } from "../ui/settings/ReportProblem";
import { REPORT_WHY, sendReport } from "../lib/api";
import { clearProblems, problems } from "../lib/diagnostics";
import { unitsLine } from "../ui/settings/units";
import { UnitSwitch } from "../ui/settings/UnitSwitch";
import { Button, PressableScale, Rise } from "../ui/kit";
import { DisplayWord, HairlineRow, SectionLabel } from "../ui/editorial";
import { router } from "expo-router";
import { DevKitLink } from "../ui/dev/DevKitLink";
import { TrainingPrefs } from "../ui/settings/TrainingPrefs";
import { RestTimer } from "../ui/settings/RestTimer";
import { Gyms } from "../ui/settings/Gyms";
import { Help, Licensing } from "../ui/settings/LicenceHelp";
import { prefsOf } from "../ui/settings/prefs";
import { Tile, type SetIcon } from "../ui/settings/Tiles";
import { E, ETYPE } from "../ui/theme";
import { announce, useFocusNow } from "../ui/a11y";

import { ED, HIT, SP } from "../ui/tokens";
const ago = (t: number) => { const d = Date.now() - t; return d < 60e3 ? "just now" : d < 3600e3 ? Math.round(d / 60e3) + " min ago" : d < 864e5 ? Math.round(d / 3600e3) + "h ago" : Math.round(d / 864e5) + " days ago"; };

/* The pages behind Settings, in the web's order and words (index.html setGroups). Shown in this
   screen with a way back, so no route is added. */
type Page = "training" | "rest" | "gyms" | "licence" | "help";
const PAGES: { k: Page; title: string; word: string; sub: string; icon: SetIcon }[] = [
  { k: "training", word: "training", title: "Training preferences", sub: "Your goal, progression, warm-ups and how sets are rated.", icon: "repeat" },
  { k: "rest", word: "rest timer", title: "Rest timer", sub: "How long to rest, the alert when it is up, and the buzz.", icon: "timer" },
  { k: "gyms", word: "gyms", title: "Gyms and equipment", sub: "Where you train, and the bar, plates and machines there.", icon: "barbell" },
  { k: "licence", word: "licensing", title: "Licensing", sub: "What Element 26 is built on, and under what terms.", icon: "book" },
  { k: "help", word: "help", title: "Help", sub: "Contact support and the version.", icon: "life" },
];

/* what each tile says it is set to NOW, in the web's words (index.html setGroups, "val") */
const clockMin = (sec: number) => Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
function tileValue(k: Page, st: any, unit: string, version: string): string {
  const p = prefsOf(st);
  if (k === "training") return p.progression === "auto" ? "weights go up on their own" : p.progression === "hold" ? "you manage the weights" : "asks before adding weight";
  if (k === "rest") return p.restDefault ? clockMin(Number(p.restDefault)) : "automatic";
  if (k === "gyms") return (unit === "kg" ? "kilograms" : "pounds") + (p.barWeight ? " · " + p.barWeight + " " + unit + " bar" : "");
  if (k === "help") return "v" + version;
  return "open source";
}
export default function Settings() {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const [showKey, setShowKey] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState<Page | null>(null);
  const m = app.meta;
  const { ref: msgRef, focus: focusMsg } = useFocusNow();
  /* a result is said once, when it appears: "Synced." / a failure (focused) / a deletion error */
  const said = useRef("");
  useEffect(() => {
    if (!msg || msg === said.current) return;
    said.current = msg;
    announce(msg, { queue: true, priority: "high" });
    if (msg !== "Synced.") focusMsg();
  }, [msg]); // eslint-disable-line react-hooks/exhaustive-deps
  const ul = unitsLine(app.state, unitsOf(app.state));
  /* the web's buildReport(): version, system, a few settings, the recent (masked) errors.
     The web's "I need help" is the service's "other". */
  const report: Sender = async ({ kind, text }) => {
    const st: any = app.state;
    const r = await sendReport(app.cred, {
      kind: kind === "help" ? "other" : kind, text,
      app: String(Constants.expoConfig?.version || ""), sw: "native",
      ua: (Platform.OS + " " + String(Platform.Version)).slice(0, 300), installed: true, tab: "settings",
      diag: { sessions: (st.sessions || []).length, split: String(st.splitId || ""), units: unitsOf(st),
        progression: String(st.prefs?.progression || ""), cloud: !!app.cred, platform: Platform.OS },
      errors: problems().slice(-5).map((p) => ({ msg: p.msg, src: p.where || "", line: 0, stack: "", at: p.at })),
    });
    if (r.ok) clearProblems();
    return { ok: r.ok, why: r.why ? REPORT_WHY[r.why] : undefined };
  };
  const status = !app.cred ? "Stored on this phone only. Nothing is backed up."
    : m.dirtyAt > m.lastOkAt ? (m.lastError ? "Not synced yet: " + m.lastError : "Changes waiting to sync.")
    : m.lastOkAt ? "Synced " + ago(m.lastOkAt) + "." : "Not synced yet.";

  const confirmDelete = () => Alert.alert("Delete your account?",
    "This deletes your account, all of its training data and every share link from the account service, and erases this phone's copy. There is no undo and no recovery.",
    [{ text: "Keep my account", style: "cancel" },
     { text: "Delete everything", style: "destructive", onPress: async () => {
       setBusy(true);
       try { await app.deleteAccount(); } catch (e: any) { setMsg(e.message || "The account could not be deleted."); }
       setBusy(false);
     } }]);
  const confirmSignOut = () => Alert.alert(app.cred ? "Sign out of this phone?" : "Erase this phone's data?",
    app.cred ? "Your account and its data stay on the account service. This phone's copy is erased; sign in again with your ID and key to bring it back."
             : "Everything on this phone is erased. It is not backed up anywhere.",
    [{ text: "Cancel", style: "cancel" }, { text: app.cred ? "Sign out" : "Erase", style: "destructive", onPress: () => app.signOut() }]);

  const open = page ? PAGES.find((x) => x.k === page)! : null;
  const ver = String(Constants.expoConfig?.version || "");
  if (open) return (
    <ScrollView style={{ flex: 1, backgroundColor: E.bg }} contentContainerStyle={{ paddingBottom: SP.huge }} testID={"page-" + open.k}>
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: ED.gutter, paddingBottom: SP.md }}>
        <PressableScale testID="page-back" accessibilityRole="button" accessibilityLabel="Back to Settings" onPress={() => { setPage(null); announce("Settings", { queue: true }); }}
          style={{ alignSelf: "flex-start" }} contentStyle={s.backPill}>
          <Text style={s.backChev}>‹</Text><Text style={ETYPE.bodyStrong}>Settings</Text>
        </PressableScale>
        <Rise><View style={{ marginTop: SP.xl }}>
          <DisplayWord word={open.word} size="m" label={open.title} />
          <Text style={[ETYPE.callout, { marginTop: SP.md }]}>{open.sub}</Text>
        </View></Rise>
      </View>
      {open.k === "training" ? <TrainingPrefs /> : open.k === "rest" ? <RestTimer /> : open.k === "gyms" ? <Gyms />
        : open.k === "licence" ? <Licensing /> : <Help />}
    </ScrollView>
  );

  const unit = unitsOf(app.state);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: E.bg }} contentContainerStyle={{ paddingBottom: SP.huge }}>
      {/* the top line: a back chevron on the left, the version on the right; then "settings." with the glass behind it */}
      <View style={{ paddingTop: insets.top + SP.sm, paddingHorizontal: ED.gutter, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <PressableScale testID="settings-back" accessibilityRole="button" accessibilityLabel="Today" hitSlop={8} feel="none"
          onPress={() => { buzz.tap(); router.canGoBack() ? router.back() : router.replace("/"); }}
          contentStyle={s.backPill}>
          <Text style={s.backChev} accessible={false}>‹</Text>
        </PressableScale>
        <Text style={ETYPE.meta} accessible={false}>v{ver}</Text>
      </View>
      <Rise>
        <View style={s.band}>
          {/* GLASS SLOT: the live settings glass (D-020) stays here until the shapes lane sends the interlocking rings; its figure is empty so the display word below is the one word */}
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <View style={{ flex: 1, overflow: "hidden" }}><View style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}><GlassHero scene="settings" text="" label="settings" /></View></View>
          </View>
          <View style={{ paddingHorizontal: ED.gutter }}><DisplayWord word="settings" size="l" /></View>
        </View>
      </Rise>
      <SectionLabel first>More settings</SectionLabel>
      <View>
        {PAGES.map((x, i) => <Tile key={x.k} testID={"open-" + x.k} icon={x.icon} title={x.title} sub={tileValue(x.k, app.state, unit, ver)} hint={x.sub}
          last={i === PAGES.length - 1} onPress={() => setPage(x.k)} />)}
      </View>
      <SectionLabel>Account</SectionLabel>
      {app.cred ? (<>
        <HairlineRow label="ID" value={app.cred.id} />
        <HairlineRow label="Recovery key" value={showKey ? app.cred.key : "••••••••"}
          spoken={showKey ? `Recovery key, shown: ${app.cred.key.split("").join(" ")}` : "Recovery key, hidden"} />
        <View style={s.pad}>
          <PressableScale testID="key-toggle" accessibilityRole="button" accessibilityLabel={showKey ? "Hide key" : "Show key"}
            accessibilityHint="Showing the key puts it on screen where others could see it." accessibilityState={{ expanded: showKey }}
            onPress={() => { const v = !showKey; setShowKey(v); announce(v ? "Recovery key shown on screen" : "Recovery key hidden", { queue: true }); }}
            style={{ alignSelf: "flex-start" }} contentStyle={s.keyBtn}>
            <Text style={ETYPE.bodyStrong}>{showKey ? "Hide key" : "Show key"}</Text>
          </PressableScale>
          <Text style={[ETYPE.label, { marginTop: SP.sm }]}>Your ID and key are the only way into your account. There is no email reset: keep them somewhere safe.</Text>
        </View>
      </>) : <View style={s.pad}><Text style={ETYPE.body}>No account. This phone's data is not backed up.</Text></View>}
      <SectionLabel>Sync</SectionLabel>
      <View style={s.pad}>
        <Text style={[ETYPE.body, !app.cred ? null : m.dirtyAt > m.lastOkAt ? { color: E.ink2 } : null]} testID="sync-status" accessibilityLabel={"Sync status. " + status}>{status}</Text>
        {app.cred ? <View style={{ alignSelf: "flex-start", marginTop: SP.sm }}><Button kind="quiet" title={busy ? "Syncing…" : "Sync now"} disabled={busy} onPress={async () => {
          setBusy(true); const r = await app.syncNow(); setMsg(r.ok ? "Synced." : r.why); setBusy(false);
        }} /></View> : null}
        {msg ? <Text ref={msgRef} accessible accessibilityRole={msg === "Synced." ? undefined : "alert"} style={[ETYPE.label, { marginTop: SP.sm }]}>{msg}</Text> : null}
      </View>
      <SectionLabel>Training</SectionLabel>
      <HairlineRow label="Units" value={unit === "kg" ? "Kilograms" : "Pounds"} sub="Switching converts everything you have logged." />
      <View style={s.pad}>
        <Text style={[ETYPE.label, { marginTop: SP.sm }]} testID="units-line" accessibilityLabel={"Units. " + ul.heading + " " + ul.says}>{ul.heading} {ul.says}</Text>
        <UnitSwitch />
      </View>
      <ReportProblem onSend={report} />
      <SectionLabel>Leave</SectionLabel>
      <View style={s.pad}>
        <Button kind="quiet" title={app.cred ? "Sign out of this phone" : "Erase this phone's data"} onPress={confirmSignOut} />
        {app.cred ? <Button testID="delete-account" kind="danger" title="Delete account" disabled={busy} onPress={confirmDelete} /> : null}
      </View>
      <Text style={[ETYPE.label, { textAlign: "center", marginTop: SP.xl }]}>Element 26 {ver} · native preview</Text>
      {__DEV__ ? <DevKitLink /> : null}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  backPill: { minHeight: HIT, minWidth: HIT, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: SP.sm, paddingHorizontal: SP.md, borderRadius: HIT, borderCurve: "continuous", borderWidth: 1, borderColor: E.hair },
  backChev: { ...ETYPE.title, fontSize: 24, lineHeight: 26, marginTop: -2 },
  band: { height: 260, justifyContent: "flex-end", paddingTop: SP.sm, paddingBottom: ED.headGap },
  pad: { paddingHorizontal: ED.gutter },
  keyBtn: { minHeight: HIT, borderRadius: HIT, borderCurve: "continuous", alignItems: "center", justifyContent: "center", paddingHorizontal: SP.xl, borderWidth: 1, borderColor: E.hair },
});
