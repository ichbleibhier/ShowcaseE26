/* "SHARE WITH A COACH", the sheet (lane CS). A read-only link to a snapshot of the plan and what was done against it,
   opened in a browser by whoever has it (owner decision 6). Same behaviour as the web's Share screen (index.html D6):
   thirty days unless changed, four extras OFF until switched on, a read-back before anything leaves the phone,
   a list of live links and a confirmed revoke. Editorial look: hairline rows, one cream button.
   Sheet: no route is added. The network lives in ./client (mocked in the tests). */
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, ScrollView, Share, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import * as buzz from "../../lib/haptics";
import { useApp } from "../../state/AppState";
import { PressableScale, Sheet, Toggle } from "../kit";
import { PrimaryButton, SecondaryButton, HairlineRow, SectionLabel } from "../editorial";
import { E, ETYPE } from "../theme";
import { ED, HIT, R, SP } from "../tokens";
import { announce, joinLabel, useFocusNow, useLargeText } from "../a11y";
import {
  SAY, SHARE_EXTRAS, SHARE_WINDOWS, createShare, daysWord, expiryWord, listShares, revokeShare, shareOptsOf, shareUrlFor as shareUrl, withShareOpt,
  type LiveShare, type Made,
} from "./client";

type Say = { text: string; bad: boolean } | null;

export function ShareSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const app = useApp();
  const large = useLargeText();
  const { height } = useWindowDimensions();
  const opts = shareOptsOf(app.state);
  const signedIn = !!app.cred;
  const [live, setLive] = useState<LiveShare[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<Extract<Made, { ok: true }> | null>(null);
  const [say, setSay] = useState<Say>(null);
  const { ref: sayRef, focus: focusSay } = useFocusNow();
  const said = useRef("");
  useEffect(() => {
    if (!say || say.text === said.current) return;
    said.current = say.text;
    announce(say.text, { queue: true, priority: "high" });
    if (say.bad) focusSay();
  }, [say]); // eslint-disable-line react-hooks/exhaustive-deps

  const online = async () => { try { return (await NetInfo.fetch()).isConnected !== false; } catch { return true; } };
  const refresh = useCallback(async (quiet = false) => {
    if (!app.cred) { setLive(null); return; }
    if (!(await online())) { setLive((l) => l || []); setSay({ text: SAY.offline, bad: true }); return; }
    const r = await listShares(app.cred);
    if (r.ok) { setLive(r.shares); if (!quiet) setSay(null); }
    else { setLive((l) => l || []); setSay({ text: r.message, bad: true }); }
  }, [app.cred]);
  useEffect(() => { if (visible) { setMade(null); setSay(null); void refresh(true); } }, [visible, refresh]);

  const setOpt = (k: "days" | "body" | "sleep" | "injuries" | "notes", v: boolean | number) => { void app.replaceState((s) => withShareOpt(s, k, v)); };

  const make = () => {
    const on = SHARE_EXTRAS.filter((x) => opts[x.k]);
    Alert.alert("Make a share link?",
      "Anybody with the link can read your plan, your weekly volume, your lifts, your records and your weeks on target. "
      + (on.length ? "It will also include: " + on.map((x) => x.t.toLowerCase()).join(", ") + ". " : "None of the optional contents are included. ")
      + `It stops working after ${daysWord(opts.days)}, and you can revoke it sooner.`,
      [{ text: "Not now", style: "cancel" },
       { text: "Make the link", onPress: async () => {
         setBusy(true); setSay(null);
         if (!(await online())) { setBusy(false); setSay({ text: SAY.offline, bad: true }); return; }
         const r = await createShare(app.cred, app.state, opts, Date.now(), "");
         setBusy(false);
         if (!r.ok) { setSay({ text: r.message, bad: true }); return; }
         buzz.success();
         setMade(r); setSay({ text: "Link ready.", bad: false });
         void refresh(true);
       } }]);
  };
  const send = async (url: string) => {
    try { await Share.share({ message: url }); } catch { setSay({ text: "The share sheet would not open. Press and hold the link to copy it.", bad: true }); }
  };
  const revoke = (x: LiveShare) => Alert.alert("Revoke this link?",
    "It stops working immediately, for everyone who has it. Anybody you sent it to will see that it has expired. This cannot be undone. You can always make a new one.",
    [{ text: "Keep it", style: "cancel" },
     { text: "Revoke it", style: "destructive", onPress: async () => {
       setBusy(true);
       const r = await revokeShare(app.cred, x.token);
       setBusy(false);
       if (!r.ok) { setSay({ text: r.message, bad: true }); return; }
       if (made && made.token === x.token) setMade(null);
       setLive((l) => (l || []).filter((y) => y.token !== x.token));
       setSay({ text: "Link revoked.", bad: false });
       void refresh(true);
     } }]);

  return (
    <Sheet visible={visible} onClose={onClose} title="Share with a coach" testID="share-sheet"
      sub="A coach sees your plan, your weekly volume, your lifts and records. They can read it and nothing else: no changes, no account.">
      <ScrollView style={{ maxHeight: Math.max(280, height * 0.62) }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {!signedIn ? (
          <View testID="share-signedout" accessible accessibilityLabel={SAY.account + " Sign in from Settings, then come back here."}>
            <Text style={ETYPE.body}>{SAY.account}</Text>
            <Text style={[ETYPE.callout, { marginTop: SP.sm }]}>The link is made against your account. That is what lets you revoke it later.</Text>
          </View>
        ) : (<>
          <SectionLabel first>How long it lasts</SectionLabel>
          <View accessibilityRole="radiogroup" accessibilityLabel="How long the link lasts" style={[st.wins, large && { flexDirection: "column" }]}>
            {SHARE_WINDOWS.map((d) => {
              const on = opts.days === d;
              return (
                <PressableScale key={d} testID={"share-days-" + d} accessibilityRole="radio" accessibilityState={{ selected: on, checked: on }}
                  accessibilityLabel={daysWord(d)} feel="select" onPress={() => setOpt("days", d)}
                  style={{ flex: large ? 0 : 1 }} contentStyle={[st.win, on && { backgroundColor: E.ink, borderColor: E.ink }]}>
                  <Text style={[ETYPE.bodyStrong, on && { color: E.bg }]}>{daysWord(d)}</Text>
                </PressableScale>);
            })}
          </View>
          <Text style={[ETYPE.label, { marginHorizontal: ED.gutter, marginTop: SP.sm }]}>Thirty days unless you change it. A link that never expires is one you forget about.</Text>

          <SectionLabel>Four things that stay out unless you say</SectionLabel>
          {SHARE_EXTRAS.map((x, i) => {
            const on = !!opts[x.k];
            return (
              <View key={x.k} style={[st.extra, i === SHARE_EXTRAS.length - 1 && { borderBottomWidth: 0 }]}>
                <View style={{ flex: 1, paddingRight: SP.md }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <Text style={ETYPE.body}>{x.t}</Text>
                  <Text style={ETYPE.label}>{x.s} {on ? "In the link." : "Not in the link."}</Text>
                </View>
                <Toggle testID={"share-extra-" + x.k} value={on} onValueChange={(v) => setOpt(x.k, v)}
                  label={joinLabel([x.t, on ? "in the link" : "not in the link"], ", ")} />
              </View>);
          })}

          <View style={{ marginHorizontal: ED.gutter, marginTop: SP.xl }}>
            <PrimaryButton testID="share-make" title={busy ? "Working…" : "Make a link"} disabled={busy} onPress={make} />
          </View>
        </>)}

        {say ? (
          <Text ref={sayRef} testID="share-say" accessible accessibilityRole={say.bad ? "alert" : undefined}
            style={[ETYPE.callout, { marginHorizontal: ED.gutter, marginTop: SP.md }, say.bad && { color: E.danger }]}>{say.text}</Text>
        ) : null}

        {made ? (
          <View style={{ marginHorizontal: ED.gutter, marginTop: SP.lg }} testID="share-made">
            <Text accessibilityRole="header" style={ETYPE.title}>Your link</Text>
            <Text style={[ETYPE.label, { marginTop: SP.xs }]}>Opens in a browser, for anybody who has it, until {new Date(made.expiresAt).toLocaleDateString(undefined, { day: "numeric", month: "long" })}.</Text>
            <Text selectable testID="share-url" accessibilityLabel={"Your link, " + made.url} style={[ETYPE.body, st.url]}>{made.url}</Text>
            <SecondaryButton testID="share-send" title="Send or copy the link" onPress={() => send(made.url)} />
          </View>
        ) : null}

        {signedIn ? (<>
          <SectionLabel right={live ? String(live.length) : undefined}>Live links</SectionLabel>
          {live == null ? <Text style={[ETYPE.callout, { marginHorizontal: ED.gutter }]} testID="share-loading">Looking for your live links…</Text>
            : live.length === 0 ? <Text style={[ETYPE.callout, { marginHorizontal: ED.gutter }]} testID="share-none">No live links. Nothing of yours is being shared.</Text>
            : live.map((x, i) => (
              <View key={x.token} testID={"share-live-" + i}>
                <HairlineRow label={"Made " + new Date(x.at).toLocaleDateString(undefined, { day: "numeric", month: "short" })} sub={expiryWord(x.expiresAt)} last />
                <View style={[st.liveBtns, i < live.length - 1 && { borderBottomWidth: ED.hair, borderBottomColor: E.hair }]}>
                  <SecondaryButton testID={"share-copy-" + i} title="Send or copy" onPress={() => send(shareUrl(x.token))} />
                  <PressableScale testID={"share-revoke-" + i} accessibilityRole="button" accessibilityLabel={"Revoke the link. " + expiryWord(x.expiresAt)} feel="warn" disabled={busy}
                    onPress={() => revoke(x)} contentStyle={st.revoke}>
                    <Text style={[ETYPE.button, { color: E.danger }]}>Revoke</Text>
                  </PressableScale>
                </View>
              </View>))}
          <View style={{ marginHorizontal: ED.gutter }}><SecondaryButton testID="share-refresh" title="Refresh" disabled={busy} onPress={() => refresh(false)} /></View>
        </>) : null}

        <Text style={[ETYPE.label, { marginHorizontal: ED.gutter, marginTop: SP.xl, marginBottom: SP.lg }]}>
          Never shared, whatever you turn on: your account ID, your recovery key and anything that could sign in as you.
        </Text>
        <View style={{ marginHorizontal: ED.gutter, marginBottom: SP.lg }}><SecondaryButton testID="share-close" title="Done" onPress={onClose} /></View>
      </ScrollView>
    </Sheet>
  );
}
const st = StyleSheet.create({
  wins: { flexDirection: "row", gap: SP.sm, marginHorizontal: ED.gutter, marginTop: SP.sm },
  win: { minHeight: HIT, borderRadius: R.pill, borderCurve: "continuous", borderWidth: 1, borderColor: E.hair, alignItems: "center", justifyContent: "center", paddingHorizontal: SP.lg },
  extra: { flexDirection: "row", alignItems: "center", paddingVertical: ED.rowPad, borderBottomWidth: ED.hair, borderBottomColor: E.hair, marginHorizontal: ED.gutter },
  liveBtns: { marginHorizontal: ED.gutter, flexDirection: "row", gap: SP.md, flexWrap: "wrap" },
  url: { marginTop: SP.sm, paddingVertical: SP.md, paddingHorizontal: SP.lg, borderRadius: R.inner, borderWidth: 1, borderColor: E.hair, backgroundColor: E.raise },
  revoke: { minHeight: HIT, justifyContent: "center", paddingHorizontal: SP.lg, borderRadius: R.pill, borderWidth: 1, borderColor: E.danger, alignItems: "center", marginVertical: SP.sm },
});
