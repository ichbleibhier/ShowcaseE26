/* THE FIRST RUN (lane G). Shown while AppState.onboarding is true: the app is open and there
   is no profile and nothing logged (index.html needsOnboarding). As on the web it owns the
   whole screen and has no way out but a plan: the web's "Onboarding owns the whole screen,
   tab bar included".

   The steps, in the web's order:
   1. "Pounds or kilos?" after creating an account or choosing this phone only (index.html
      viewAccount "units"; signing in skips it, as on the web);
   2. the importer's opening screen, "Bring in your plan" (aiHeroHTML), with its "Build me
      a plan". Reading a plan from a file is not on the phone yet (a later lane), so its
      upload and paste parts are left out and one line says where it is;
   3. the builder (Builder.tsx) and "Use this plan": the engine's adoptBuiltPlan writes the
      plan, the profile and the cycle starting today at day one. The profile turns
      onboarding off, so the app's routes put Today on screen. The web lands on its importer
      again at that point (OB is never cleared after a built plan; handoff/lanes/G.md);
      Today is where the phone goes, as the web's own "Your first session is waiting on the
      Today tab" says.

   Route: app/onboarding.tsx re-exports this (the lead adds it with its Stack.Screen). */
import { useState } from "react";
import * as buzz from "../../lib/haptics";
import { useEffect } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../../state/AppState";
import { Rise } from "../kit";
import { E, ETYPE } from "../theme";
import { PrimaryButton, ScreenHead } from "../editorial";
import { ChoiceRow } from "./choice";
import { announce, joinLabel, useFocusOnChange } from "../a11y";
import { Builder } from "./Builder";
import { adoptOnto, setUnits, unitsOf, type Preview } from "./flow";

import { DANGER_INK, ED, SP } from "../tokens";
/* index.html viewAccount "units" */
const UNITS = [
  { v: "lb" as const, big: "lb", name: "Pounds", sub: "45 lb bar, 5 lb jumps" },
  { v: "kg" as const, big: "kg", name: "Kilos", sub: "20 kg bar, 2.5 kg jumps" },
];


export default function Onboarding({ now = Date.now }: { now?: () => number }) {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<"units" | "plan" | "build">(app.firstRun === "units" ? "units" : "plan");
  const [err, setErr] = useState("");
  const head = useFocusOnChange(step);

  if (step === "build") {
    return <Builder state={app.state} now={now} onClose={() => setStep("plan")}
      onAdopt={async (p: Preview) => {
        setErr("");
        let ok = false;
        await app.replaceState((s) => { const next = adoptOnto(s, p, now()); ok = !!next; return next || s; });
        if (ok) announce("Your plan is ready", { queue: true });
        else { setErr("That did not work. The plan is unchanged"); setStep("plan"); }
      }} />;
  }

  const units = unitsOf(app.state);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: E.bg }} contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
      {/* GLASS SLOT: empty until the shapes lane sends the first-run shapes */}
      <ScreenHead topInset={insets.top} title="Element 26" meta="getting started" word={step === "units" ? "units" : "plan"} size="l" height={170} />
      {step === "units" ? <Rise key="units"><View style={s.pad}>
        <Text ref={head} accessibilityRole="header" style={[ETYPE.title, { marginBottom: SP.sm }]}>Pounds or kilos?</Text>
        <Text style={[ETYPE.callout, { marginBottom: SP.lg }]}>Whatever your gym labels its plates in. This is what Element 26 will call every load it shows you, and it decides how big a sensible jump looks.</Text>
        <View accessibilityRole="radiogroup" style={{ borderTopWidth: ED.hair, borderTopColor: E.hair, marginBottom: SP.xl }}>
          {UNITS.map((u) => (
            <ChoiceRow key={u.v} testID={`ob-units-${u.v}`} title={u.name} sub={u.sub} on={units === u.v} spoken={joinLabel([u.name, u.sub])}
              lead={<Text style={[ETYPE.numS, { width: 64 }, units !== u.v && { color: E.ink3 }]} maxFontSizeMultiplier={1.3}>{u.big}</Text>}
              onPress={buzz.withSelect(() => { if (units !== u.v) app.replaceState((s) => setUnits(s, u.v)); })} />
          ))}
        </View>
        <PrimaryButton title="Continue" testID="ob-units-go" block onPress={async () => {
          /* the web's profile always carries its units; an untouched choice is the one shown */
          if (!((app.state as any).prefs && (app.state as any).prefs.units)) await app.replaceState((s) => setUnits(s, units));
          setStep("plan");
        }} />
        <Text style={[ETYPE.label, { marginTop: SP.md, textAlign: "center" }]}>Change it any time in Settings.</Text>
      </View></Rise> : <Rise key="plan"><View style={s.pad}>
        <Text ref={head} accessibilityRole="header" style={s.h}>Bring in your plan</Text>
        <Text style={[ETYPE.body, { color: E.ink2, marginBottom: SP.xl }]}>{"Element 26 runs the plan you already have: a coach's PDF, a spreadsheet, or a photo of the sheet in your gym bag. Add it and we'll do the setup. No plan yet? It can write you one."}</Text>
        <PrimaryButton arrow block title="Build me a plan" testID="ob-build" onPress={() => setStep("build")} />
        <Text style={[ETYPE.label, { marginTop: SP.sm, marginBottom: SP.lg, marginHorizontal: SP.sm }]}>Eight short questions. No document needed.</Text>
        <Text style={[ETYPE.label, { color: E.ink3 }]}>{app.cred
          ? "Bringing in a plan from a file is in the web app for now. Add it there, signed in to this account, and it comes across."
          : "Bringing in a plan from a file is in the web app for now."}</Text>
        {err ? <Text accessibilityRole="alert" style={[ETYPE.body, { color: DANGER_INK, marginTop: SP.md }]}>{err}</Text> : null}
      </View></Rise>}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  pad: { paddingHorizontal: ED.gutter },
  h: { fontFamily: "InterDisplay-ExtraBold", fontSize: 30, lineHeight: 34, letterSpacing: -1.6, color: E.ink, marginBottom: SP.md },
});
