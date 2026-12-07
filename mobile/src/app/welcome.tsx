/* FIRST RUN. Sign in with an existing ID + key (the same account as the web app), create
   one, or keep everything on this phone. No email, no password: the account model is the
   Worker's (proxy/accountworker.js), unchanged. */
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../state/AppState";
import { Button, Field, Label, Rise } from "../ui/kit";
import { E, ETYPE } from "../ui/theme";
import { HairlineRow, PrimaryButton, ScreenHead } from "../ui/editorial";
import { announce, focusElement, useFocusOnChange } from "../ui/a11y";

import { DANGER_INK, ED, SP } from "../ui/tokens";


export default function Welcome() {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<"start" | "signin" | "create" | "made">("start");
  const [id, setId] = useState(""), [key, setKey] = useState(""), [name, setName] = useState("");
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const [made, setMade] = useState<{ id: string; key: string } | null>(null);
  const run = async (f: () => Promise<void>) => { setBusy(true); setErr(""); try { await f(); } catch (e: any) { setErr(e.message || String(e)); } setBusy(false); };

  /* Panels replace one another in place: focus moves to the new panel's heading. The start panel
     has no title, so its first sentence is what focus lands on. After Create the secrets are NOT read
     out in an announcement, only that they are on screen. */
  const head = useFocusOnChange(step, step === "made" ? "Account created. Your ID and recovery key are on screen." : undefined);
  const errRef = useRef<any>(null);
  useEffect(() => {
    if (!err) return;
    announce(err, { priority: "high" });
    return focusElement(errRef.current);
  }, [err]);

  const WORD = { start: "hello", signin: "sign in", create: "create", made: "keys" } as const;
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: E.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ paddingBottom: SP.huge }} keyboardShouldPersistTaps="handled">
        {/* GLASS SLOT: empty until the shapes lane sends the welcome shapes (several meeting) */}
        <ScreenHead topInset={insets.top} title="Element 26" meta="welcome" word={WORD[step]} size="l" height={170} />
        {step === "start" && <Rise key="start"><View style={s.pad}>
          <Text ref={head} style={[ETYPE.body, { marginBottom: SP.lg }]}>Already training with Element 26? Sign in with your ID and recovery key and your plan and history come across.</Text>
          <PrimaryButton testID="go-signin" arrow block title="Sign in" onPress={() => setStep("signin")} />
        </View>
        <View style={{ marginTop: SP.xl }}>
          <HairlineRow label="Create an account" onPress={() => setStep("create")} />
          <HairlineRow label="Use on this phone only" onPress={() => run(app.useOnThisPhone)} last />
        </View></Rise>}
        {step === "signin" && <Rise key="signin"><View style={s.pad}>
          <Label focusRef={head}>Sign in</Label>
          <Field testID="in-id" placeholder="E26-XXXX-XXXX" placeholderTextColor={E.ink3} autoCapitalize="characters" autoCorrect={false} value={id} onChangeText={setId} accessibilityLabel="Account ID" />
          <Field testID="in-key" placeholder="Recovery key" placeholderTextColor={E.ink3} autoCapitalize="none" autoCorrect={false} secureTextEntry value={key} onChangeText={setKey} accessibilityLabel="Recovery key" />
          <PrimaryButton testID="do-signin" arrow block title={busy ? "Checking…" : "Sign in"} disabled={busy} onPress={() => run(() => app.signIn(id, key))} />
          <Button kind="quiet" title="Back" onPress={() => setStep("start")} />
        </View></Rise>}
        {step === "create" && <Rise key="create"><View style={s.pad}>
          <Label focusRef={head}>Create an account</Label>
          <Field placeholder="Your first name (optional)" placeholderTextColor={E.ink3} value={name} onChangeText={setName} maxLength={32} accessibilityLabel="Name" />
          <Text style={[ETYPE.label, { marginBottom: SP.md }]}>You get an ID and a recovery key. They are the only way back in: there is no email and no reset.</Text>
          <PrimaryButton arrow block title={busy ? "Creating…" : "Create"} disabled={busy} onPress={() => run(async () => { setMade(await app.createAccount(name)); setStep("made"); })} />
          <Button kind="quiet" title="Back" onPress={() => setStep("start")} />
        </View></Rise>}
        {step === "made" && made && <Rise key="made"><View style={s.pad}>
          <Label focusRef={head}>Write these down now</Label>
          <Text style={[ETYPE.numS, { marginBottom: SP.md }]} selectable>{made.id}</Text>
          <View style={s.keyTile}><Text style={ETYPE.bodyStrong} selectable>{made.key}</Text></View>
          <Text style={[ETYPE.label, { marginBottom: SP.lg }]}>Anyone with both can open your account. Lose both and it cannot be recovered.</Text>
          <PrimaryButton testID="made-continue" arrow block title="I have written them down" onPress={app.enter} />
        </View></Rise>}
        {err ? <Text ref={errRef} accessible accessibilityRole="alert" accessibilityLiveRegion="polite" style={[ETYPE.body, { color: DANGER_INK, marginHorizontal: ED.gutter, marginTop: SP.md }]}>{err}</Text> : null}
        <View style={{ height: 20 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  pad: { paddingHorizontal: ED.gutter },
  keyTile: { paddingVertical: SP.md, marginBottom: SP.md, borderTopWidth: ED.hair, borderBottomWidth: ED.hair, borderColor: E.hair },
});
