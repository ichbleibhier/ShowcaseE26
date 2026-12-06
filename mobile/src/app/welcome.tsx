/* FIRST RUN. Sign in with an existing ID + key (the same account as the web app), create
   one, or keep everything on this phone. No email, no password: the account model is the
   Worker's (proxy/accountworker.js), unchanged. */
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../state/AppState";
import { Hero } from "../ui/Hero";
import { Button, Card, Label } from "../ui/kit";
import { C, FONT, T } from "../ui/theme";

const input = { fontFamily: FONT, fontSize: 17, color: C.text, backgroundColor: C.card2, borderRadius: 12, padding: 14, marginBottom: 10,
  borderWidth: 1, borderColor: C.line } as const;

export default function Welcome() {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<"start" | "signin" | "create" | "made">("start");
  const [id, setId] = useState(""), [key, setKey] = useState(""), [name, setName] = useState("");
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const [made, setMade] = useState<{ id: string; key: string } | null>(null);
  const run = async (f: () => Promise<void>) => { setBusy(true); setErr(""); try { await f(); } catch (e: any) { setErr(e.message || String(e)); } setBusy(false); };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Hero word="element 26." height={240} />
        {step === "start" && <Card>
          <Text style={[T.body, { marginBottom: 10 }]}>Already training with Element 26? Sign in with your ID and recovery key and your plan and history come across.</Text>
          <Button testID="go-signin" title="Sign in" onPress={() => setStep("signin")} />
          <Button kind="quiet" title="Create an account" onPress={() => setStep("create")} />
          <Button kind="quiet" title="Use on this phone only" onPress={() => run(app.useOnThisPhone)} />
        </Card>}
        {step === "signin" && <Card>
          <Label>Sign in</Label>
          <TextInput testID="in-id" style={input} placeholder="E26-XXXX-XXXX" placeholderTextColor={C.faint} autoCapitalize="characters" autoCorrect={false} value={id} onChangeText={setId} accessibilityLabel="Account ID" />
          <TextInput testID="in-key" style={input} placeholder="Recovery key" placeholderTextColor={C.faint} autoCapitalize="none" autoCorrect={false} secureTextEntry value={key} onChangeText={setKey} accessibilityLabel="Recovery key" />
          <Button testID="do-signin" title={busy ? "Checking…" : "Sign in"} disabled={busy} onPress={() => run(() => app.signIn(id, key))} />
          <Button kind="quiet" title="Back" onPress={() => setStep("start")} />
        </Card>}
        {step === "create" && <Card>
          <Label>Create an account</Label>
          <TextInput style={input} placeholder="Your first name (optional)" placeholderTextColor={C.faint} value={name} onChangeText={setName} maxLength={32} accessibilityLabel="Name" />
          <Text style={[T.small, { marginBottom: 8 }]}>You get an ID and a recovery key. They are the only way back in: there is no email and no reset.</Text>
          <Button title={busy ? "Creating…" : "Create"} disabled={busy} onPress={() => run(async () => { setMade(await app.createAccount(name)); setStep("made"); })} />
          <Button kind="quiet" title="Back" onPress={() => setStep("start")} />
        </Card>}
        {step === "made" && made && <Card>
          <Label>Write these down now</Label>
          <Text style={[T.h2, { marginBottom: 4 }]} selectable>{made.id}</Text>
          <Text style={[T.body, { marginBottom: 10 }]} selectable>{made.key}</Text>
          <Text style={T.small}>Anyone with both can open your account. Lose both and it cannot be recovered.</Text>
          <Button testID="made-continue" title="I have written them down" onPress={app.enter} />
        </Card>}
        {err ? <Text style={[T.body, { color: C.bad, marginHorizontal: 20 }]} accessibilityLiveRegion="polite">{err}</Text> : null}
        <View style={{ height: 20 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
