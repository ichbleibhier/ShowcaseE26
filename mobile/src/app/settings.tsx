/* SETTINGS. The account (ID shown, key behind a tap), sync status and Sync now, and the two
   ways out: sign out of this phone, and delete the account itself, inside the app, as
   Apple guideline 5.1.1(v) and Google Play's account-deletion policy require. */
import { useEffect, useRef, useState } from "react";
import { Alert, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import Constants from "expo-constants";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as buzz from "../lib/haptics";
import { useApp } from "../state/AppState";
import { versionText } from "../lib/version";
import { unitsOf } from "../lib/workout";
import { GlassHead } from "../ui/editorial/GlassHead";
import { ReportProblem, type Sender } from "../ui/settings/ReportProblem";
import { REPORT_WHY, sendReport } from "../lib/api";
import { clearProblems, problems } from "../lib/diagnostics";
import { unitsLine } from "../ui/settings/units";
import { UnitSwitch } from "../ui/settings/UnitSwitch";
import { Button, Card, GlassCard, Label, PressableScale, Row } from "../ui/kit";
import { router } from "expo-router";
import { DevKitLink } from "../ui/dev/DevKitLink";
import { TrainingPrefs } from "../ui/settings/TrainingPrefs";
import { WeekPrefs } from "../ui/settings/WeekPrefs";
import { schedSettings } from "../ui/today/sched";
import { RestTimer } from "../ui/settings/RestTimer";
import { Gyms } from "../ui/settings/Gyms";
import { Help, Licensing } from "../ui/settings/LicenceHelp";
import { Privacy } from "../ui/settings/Privacy";
import { WhatsNew } from "../ui/settings/WhatsNew";
import { RecordCheck } from "../ui/records/RecordCheck";
import { prefsOf } from "../ui/settings/prefs";
import { Tile, type SetIcon } from "../ui/settings/Tiles";
import { ShareSheet } from "../ui/shares";
import { RemindersSheet } from "../ui/reminders";
import { DataSheet } from "../ui/data";
import { HairlineRow } from "../ui/editorial";
import { ACCENT, C, FONT, GLASS, T, TYPE } from "../ui/theme";
import { announce, useFocusNow } from "../ui/a11y";

import { FS, GAP, GUTTER, HIT, R, SP } from "../ui/tokens";
import { plainFail } from "../lib/plainfail";
const ago = (t: number) => { const d = Date.now() - t; return d < 60e3 ? "just now" : d < 3600e3 ? Math.round(d / 60e3) + " min ago" : d < 864e5 ? Math.round(d / 3600e3) + "h ago" : Math.round(d / 864e5) + " days ago"; };

/* The pages behind Settings, in the web's order and words (index.html setGroups). Shown in this
   screen with a way back, so no route is added. */
type Page = "training" | "week" | "rest" | "gyms" | "licence" | "help" | "records" | "news" | "privacy";
const PAGES: { k: Page; title: string; sub: string; icon: SetIcon }[] = [
  { k: "training", title: "Training preferences", sub: "Your goal, progression, warm-ups and how sets are rated.", icon: "repeat" },
  /* lane AS */
  { k: "week", title: "Your week", sub: "Same days or in order, what happens to a missed workout, and how each muscle is covered.", icon: "repeat" },
  { k: "rest", title: "Rest timer", sub: "How long to rest, the alert when it is up, and the buzz.", icon: "timer" },
  { k: "gyms", title: "Gyms and equipment", sub: "Where you train, and the bar, plates and machines there.", icon: "barbell" },
  { k: "licence", title: "Licensing", sub: "What Element 26 is built on, and under what terms.", icon: "book" },
  { k: "help", title: "Help", sub: "Contact support and the version.", icon: "life" },
];

/* Owner, 18 Dec 2026: three more pages, reached from rows rather than tiles (the tile grid is
   the web's setGroups order): the records check, What's New and the privacy policy. */
const EXTRA: { k: Page; title: string; sub: string }[] = [
  { k: "records", title: "Check your records", sub: "Typos, impossible numbers and workouts saved twice, found and fixed." },
  { k: "news", title: "What changed", sub: "What is new in Element 26, newest first." },
  { k: "privacy", title: "Privacy policy", sub: "What Element 26 keeps, where, who else sees any of it, and how to delete it." },
];
/* what each tile says it is set to NOW, in the web's words (index.html setGroups, "val") */
const clockMin = (sec: number) => Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
function tileValue(k: Page, st: any, unit: string, version: string): string {
  const p = prefsOf(st);
  if (k === "training") return p.progression === "auto" ? "weights go up on their own" : p.progression === "hold" ? "you manage the weights" : "asks before adding weight";
  if (k === "week") { try { const v = schedSettings(st, new Date()); return (v.mode === "days" ? "same days" : "in order") + " · " + ({ ask: "asks", letgo: "lets go", fit: "fits it in" } as any)[v.habit]; } catch { return ""; } }
  if (k === "rest") return p.restDefault ? clockMin(Number(p.restDefault)) : "automatic";
  if (k === "gyms") return (unit === "kg" ? "kilograms" : "pounds") + (p.barWeight ? " · " + p.barWeight + " " + unit + " bar" : "");
  if (k === "help") return versionText(version);
  return "open source";
}
export default function Settings() {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const [showKey, setShowKey] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState<Page | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [remOpen, setRemOpen] = useState(false);
  const [dataOpen, setDataOpen] = useState(false);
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
       try { await app.deleteAccount(); } catch (e: any) { setMsg(plainFail(e, "The account could not be deleted.")); }
       setBusy(false);
     } }]);
  const confirmSignOut = () => Alert.alert(app.cred ? "Sign out of this phone?" : "Erase this phone's data?",
    app.cred ? "Your account and its data stay on the account service. This phone's copy is erased; sign in again with your ID and key to bring it back."
             : "Everything on this phone is erased. It is not backed up anywhere.",
    [{ text: "Cancel", style: "cancel" }, { text: app.cred ? "Sign out" : "Erase", style: "destructive", onPress: () => app.signOut() }]);

  const open = page ? [...PAGES, ...EXTRA].find((x) => x.k === page)! : null;
  if (open) return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: SP.huge }} testID={"page-" + open.k}>
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: GUTTER + SP.xs, paddingBottom: SP.md }}>
        <PressableScale testID="page-back" accessibilityRole="button" accessibilityLabel="Back to Settings" onPress={() => { setPage(null); announce("Settings", { queue: true }); }}
          style={{ alignSelf: "flex-start" }} contentStyle={s.backPill}>
          <Text style={s.backChev}>‹</Text><Text style={TYPE.bodyStrong}>Settings</Text>
        </PressableScale>
        <Text accessibilityRole="header" style={[TYPE.title, { marginTop: SP.lg }]}>{open.title}</Text>
        <Text style={[TYPE.callout, { marginTop: SP.xs }]}>{open.sub}</Text>
      </View>
      {open.k === "training" ? <TrainingPrefs /> : open.k === "week" ? <WeekPrefs /> : open.k === "rest" ? <RestTimer /> : open.k === "gyms" ? <Gyms />
        : open.k === "licence" ? <Licensing /> : open.k === "records" ? <RecordCheck /> : open.k === "news" ? <WhatsNew />
        : open.k === "privacy" ? <Privacy /> : <Help />}
    </ScrollView>
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: SP.huge }}>
      {/* the web's top bar: a back chevron and "settings", the version on the right; then the headline over the glass */}
      <View style={{ paddingTop: insets.top + SP.sm, paddingHorizontal: SP.lg, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <PressableScale testID="settings-back" accessibilityRole="button" accessibilityLabel="Today" hitSlop={8} feel="none"
          onPress={() => { buzz.tap(); router.canGoBack() ? router.back() : router.replace("/"); }}
          contentStyle={s.backPill}>
          <Text style={s.backChev} accessible={false}>‹</Text>
          <Text style={[TYPE.bodyStrong, { textTransform: "lowercase" }]}>settings</Text>
        </PressableScale>
        <Text style={[TYPE.caption, { color: C.faint }]} accessible={false}>{versionText()}</Text>
      </View>
      <GlassHead head="settings" label="settings" testID="glass-settings" />
      {/* the web's tiles in its order (training pages, then the app's own); one label, as the existing screen test expects */}
      <View style={{ paddingHorizontal: GUTTER + SP.xs, marginTop: GAP.group }}><Label>More settings</Label></View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", paddingHorizontal: GUTTER, gap: SP.md, marginBottom: GAP.group }}>
        {PAGES.map((x, i) => <Tile key={x.k} testID={"open-" + x.k} icon={x.icon} title={x.title} sub={tileValue(x.k, app.state, unitsOf(app.state), String(Constants.expoConfig?.version || ""))} hint={x.sub}
          wide={PAGES.length % 2 === 1 && i === PAGES.length - 1} onPress={() => setPage(x.k)} />)}
      </View>
      <HairlineRow testID="open-reminders" label="Reminders" sub="Notices on this phone for training days, bedtime and weigh-ins." onPress={() => setRemOpen(true)} />
      <RemindersSheet visible={remOpen} onClose={() => setRemOpen(false)} />
      <HairlineRow testID="open-data" label="Your data" sub="Save a backup file, export a CSV, or restore from a file." onPress={() => setDataOpen(true)} />
      <DataSheet visible={dataOpen} onClose={() => setDataOpen(false)} />
      <HairlineRow testID="open-share" label="Share with a coach" value={app.cred ? undefined : "needs an account"} sub="A read-only link to your plan and lifts, opened in a browser." onPress={() => setShareOpen(true)} />
      <ShareSheet visible={shareOpen} onClose={() => setShareOpen(false)} />
      {EXTRA.map((x, i) => <HairlineRow key={x.k} testID={"open-" + x.k} label={x.title} sub={x.sub} onPress={() => setPage(x.k)} last={i === EXTRA.length - 1} />)}
      <Card>
        <Label>Account</Label>
        {app.cred ? (<>
          <Row left="ID" right={app.cred.id} />
          <Row left="Recovery key" right={showKey ? app.cred.key : "••••••••"}
            label={showKey ? `Recovery key, shown: ${app.cred.key.split("").join(" ")}` : "Recovery key, hidden"} />
          <PressableScale testID="key-toggle" accessibilityRole="button" accessibilityLabel={showKey ? "Hide key" : "Show key"}
            accessibilityHint="Showing the key puts it on screen where others could see it." accessibilityState={{ expanded: showKey }}
            onPress={() => { const v = !showKey; setShowKey(v); announce(v ? "Recovery key shown on screen" : "Recovery key hidden", { queue: true }); }}
            style={{ marginVertical: SP.sm }} contentStyle={s.keyBtn}>
            <Text style={TYPE.bodyStrong}>{showKey ? "Hide key" : "Show key"}</Text>
          </PressableScale>
          <Text style={TYPE.caption}>Your ID and key are the only way into your account. There is no email reset: keep them somewhere safe.</Text>
        </>) : <Text style={T.body}>No account. This phone's data is not backed up.</Text>}
      </Card>
      <GlassCard tone={!app.cred ? "neutral" : m.dirtyAt > m.lastOkAt ? "warn" : m.lastOkAt ? "good" : "neutral"}>
        <Label>Sync</Label>
        <Text style={T.body} testID="sync-status" accessibilityLabel={"Sync status. " + status}>{status}</Text>
        {app.cred ? <Button kind="quiet" title={busy ? "Syncing…" : "Sync now"} disabled={busy} onPress={async () => {
          setBusy(true); const r = await app.syncNow(); setMsg(r.ok ? "Synced." : r.why); setBusy(false);
        }} /> : null}
        {msg ? <Text ref={msgRef} accessible accessibilityRole={msg === "Synced." ? undefined : "alert"} style={[T.small, { marginTop: SP.sm }]}>{msg}</Text> : null}
      </GlassCard>
      <Card>
        <Label>Training</Label>
        <Row left="Units" right={unitsOf(app.state) === "kg" ? "Kilograms" : "Pounds"} sub="Switching converts everything you have logged." />
        <Text style={[T.small, { marginTop: SP.sm }]} testID="units-line" accessibilityLabel={"Units. " + ul.heading + " " + ul.says}>{ul.heading} {ul.says}</Text>
        <UnitSwitch />
      </Card>
      <ReportProblem onSend={report} />
      <Card>
        <Label>Leave</Label>
        <Button kind="quiet" title={app.cred ? "Sign out of this phone" : "Erase this phone's data"} onPress={confirmSignOut} />
        {app.cred ? <Button testID="delete-account" kind="danger" title="Delete account" disabled={busy} onPress={confirmDelete} /> : null}
      </Card>
      <Text style={[TYPE.caption, { textAlign: "center", marginTop: SP.sm, color: C.faint }]}>Element 26 {Constants.expoConfig?.version} · native preview</Text>
      {__DEV__ ? <DevKitLink /> : null}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  backPill: { minHeight: HIT, flexDirection: "row", alignItems: "center", gap: SP.sm, paddingHorizontal: SP.lg, borderRadius: R.pill, borderCurve: "continuous", backgroundColor: GLASS.thin.tint, borderWidth: StyleSheet.hairlineWidth, borderColor: GLASS.regular.border },
  backChev: { fontFamily: FONT, fontSize: FS.title, color: ACCENT.ink, lineHeight: 26, marginTop: -2 },
  keyBtn: { minHeight: HIT + 4, borderRadius: R.pill, borderCurve: "continuous", alignItems: "center", justifyContent: "center", paddingHorizontal: SP.xl, backgroundColor: GLASS.regular.tint, borderWidth: 1, borderColor: GLASS.regular.border },
});
