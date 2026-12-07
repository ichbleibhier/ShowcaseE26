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
import { Hero } from "../Hero";
import { Button, GlassCard as Card, PressableScale } from "../kit";
import { ACCENT, C, ELEV, FONT, GLASS, T, TYPE } from "../theme";
import { announce, joinLabel, useFocusOnChange } from "../a11y";
import { Builder } from "./Builder";
import { adoptOnto, setUnits, unitsOf, type Preview } from "./flow";

import { DANGER_INK, GAP, GUTTER, R, SP } from "../tokens";
import { AView, useEnter, useReduceMotion } from "../anim";
/* index.html viewAccount "units" */
const UNITS = [
  { v: "lb" as const, big: "lb", name: "Pounds", sub: "45 lb bar, 5 lb jumps" },
  { v: "kg" as const, big: "kg", name: "Kilos", sub: "20 kg bar, 2.5 kg jumps" },
];

/* the panel rises in once (spring; fade only under Reduce Motion) */
function Rise({ children }: { children: React.ReactNode }) {
  const reduce = useReduceMotion();
  const [on, setOn] = useState(false);
  useEffect(() => { const t = setTimeout(() => setOn(true), 30); return () => clearTimeout(t); }, []);
  return <AView style={useEnter(on, 16, "liquid", reduce)}>{children}</AView>;
}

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
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + 40 }}>
      <View>
        <Hero word={step === "units" ? "units." : "plan."} height={200} />
        <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 12, paddingHorizontal: 20, flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
          <Text style={{ fontFamily: FONT, fontSize: 17, fontWeight: "600", color: C.text }}>element 26</Text>
          <Text style={{ fontFamily: FONT, fontSize: 14, color: C.dim }}>getting started</Text>
        </View>
      </View>
      {step === "units" ? <Rise key="units"><Card>
        <Text ref={head} accessibilityRole="header" style={[TYPE.title, { marginBottom: SP.sm }]}>Pounds or kilos?</Text>
        <Text style={[TYPE.callout, { marginBottom: SP.xl }]}>Whatever your gym labels its plates in. This is what Element 26 will call every load it shows you, and it decides how big a sensible jump looks.</Text>
        <View style={{ flexDirection: "row", gap: SP.md, marginBottom: SP.sm }}>
          {UNITS.map((u) => (
            <PressableScale key={u.v} testID={`ob-units-${u.v}`} accessibilityRole="radio" accessibilityState={{ selected: units === u.v }} feel="none"
              accessibilityLabel={joinLabel([u.name, u.sub])} style={{ flex: 1 }}
              onPress={buzz.withSelect(() => { if (units !== u.v) app.replaceState((s) => setUnits(s, u.v)); })}
              contentStyle={[s.unit, units === u.v && s.unitOn]}>
              <Text style={[TYPE.numeral, { fontSize: 44, lineHeight: 48 }, units === u.v && { color: ACCENT.ink }]} maxFontSizeMultiplier={1.3}>{u.big}</Text>
              <Text style={[TYPE.bodyStrong, { marginTop: SP.sm }]}>{u.name}</Text>
              <Text style={TYPE.caption}>{u.sub}</Text>
            </PressableScale>
          ))}
        </View>
        <Button title="Continue" testID="ob-units-go" onPress={async () => {
          /* the web's profile always carries its units; an untouched choice is the one shown */
          if (!((app.state as any).prefs && (app.state as any).prefs.units)) await app.replaceState((s) => setUnits(s, units));
          setStep("plan");
        }} />
        <Text style={[TYPE.caption, { marginTop: SP.sm, textAlign: "center" }]}>Change it any time in Settings.</Text>
      </Card></Rise> : <Rise key="plan"><View style={{ paddingHorizontal: 20 }}>
        <Text ref={head} accessibilityRole="header" style={[TYPE.display, { marginBottom: SP.md }]}>Bring in your plan</Text>
        <Text style={[TYPE.body, { color: C.dim, marginBottom: SP.xl }]}>{"Element 26 runs the plan you already have: a coach's PDF, a spreadsheet, or a photo of the sheet in your gym bag. Add it and we'll do the setup. No plan yet? It can write you one."}</Text>
        <Button hero block title="Build me a plan" testID="ob-build" onPress={() => setStep("build")} />
        <Text style={[TYPE.caption, { marginBottom: SP.lg, marginHorizontal: SP.sm }]}>Eight short questions. No document needed.</Text>
        <Text style={[TYPE.caption, { color: C.faint }]}>{app.cred
          ? "Bringing in a plan from a file is in the web app for now. Add it there, signed in to this account, and it comes across."
          : "Bringing in a plan from a file is in the web app for now."}</Text>
        {err ? <Text accessibilityRole="alert" style={[T.body, { color: DANGER_INK, marginTop: SP.md }]}>{err}</Text> : null}
      </View></Rise>}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  unit: { backgroundColor: GLASS.thin.tint, borderRadius: R.inner, borderCurve: "continuous", borderWidth: 1, borderColor: GLASS.regular.border, padding: SP.lg, minHeight: 132 },
  unitOn: { borderColor: ACCENT.line, backgroundColor: ACCENT.soft, boxShadow: ELEV.glow("rgba(124,147,255,.25)") },
});
