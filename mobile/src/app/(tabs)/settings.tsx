/* SETTINGS. The account (ID shown, key behind a tap), sync status and Sync now, and the two
   ways out: sign out of this phone, and delete the account itself, inside the app, as
   Apple guideline 5.1.1(v) and Google Play's account-deletion policy require. */
import { useState } from "react";
import { Alert, Platform, ScrollView, Text, View } from "react-native";
import Constants from "expo-constants";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../../state/AppState";
import { unitsOf } from "../../lib/workout";
import { GlassHero } from "../../ui/glass/GlassHero";
import { ReportProblem, type Sender } from "../../ui/settings/ReportProblem";
import { REPORT_WHY, sendReport } from "../../lib/api";
import { clearProblems, problems } from "../../lib/diagnostics";
import { unitsLine } from "../../ui/settings/units";
import { UnitSwitch } from "../../ui/settings/UnitSwitch";
import { Button, Card, Label, Row } from "../../ui/kit";
import { C, T } from "../../ui/theme";

const ago = (t: number) => { const d = Date.now() - t; return d < 60e3 ? "just now" : d < 3600e3 ? Math.round(d / 60e3) + " min ago" : d < 864e5 ? Math.round(d / 3600e3) + "h ago" : Math.round(d / 864e5) + " days ago"; };

export default function Settings() {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const [showKey, setShowKey] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const m = app.meta;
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

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={{ paddingTop: insets.top }}><GlassHero scene="settings" text="settings." label="settings" /></View>
      <Card>
        <Label>Account</Label>
        {app.cred ? (<>
          <Row left="ID" right={app.cred.id} />
          <Row left="Recovery key" right={showKey ? app.cred.key : "••••••••"} />
          <Button kind="quiet" title={showKey ? "Hide key" : "Show key"} onPress={() => setShowKey(!showKey)} />
          <Text style={T.small}>Your ID and key are the only way into your account. There is no email reset: keep them somewhere safe.</Text>
        </>) : <Text style={T.body}>No account. This phone's data is not backed up.</Text>}
      </Card>
      <Card>
        <Label>Sync</Label>
        <Text style={T.body} testID="sync-status">{status}</Text>
        {app.cred ? <Button kind="quiet" title={busy ? "Syncing…" : "Sync now"} disabled={busy} onPress={async () => {
          setBusy(true); const r = await app.syncNow(); setMsg(r.ok ? "Synced." : r.why); setBusy(false);
        }} /> : null}
        {msg ? <Text style={[T.small, { marginTop: 6 }]}>{msg}</Text> : null}
      </Card>
      <Card>
        <Label>Training</Label>
        <Row left="Units" right={unitsOf(app.state) === "kg" ? "Kilograms" : "Pounds"} sub="Switching converts everything you have logged." />
        <Text style={[T.small, { marginTop: 6 }]} testID="units-line" accessibilityLabel={"Units. " + ul.heading + " " + ul.says}>{ul.heading} {ul.says}</Text>
        <UnitSwitch />
      </Card>
      <ReportProblem onSend={report} />
      <Card>
        <Label>Leave</Label>
        <Button kind="quiet" title={app.cred ? "Sign out of this phone" : "Erase this phone's data"} onPress={confirmSignOut} />
        {app.cred ? <Button testID="delete-account" kind="danger" title="Delete account" disabled={busy} onPress={confirmDelete} /> : null}
      </Card>
      <Text style={[T.small, { textAlign: "center", marginTop: 8 }]}>Element 26 {Constants.expoConfig?.version} · native preview</Text>
    </ScrollView>
  );
}
