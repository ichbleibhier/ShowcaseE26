/* THE WORKOUT. One card per exercise, a row per set: load, reps, RPE, and a tick. Saved to
   the phone after every change, so a closed app or a dead battery loses nothing. Finish
   writes a session in the web app's shape (lib/workout.ts). */
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { dayName } from "@element26/core";
import { useApp } from "../state/AppState";
import { unitsOf } from "../lib/workout";
import { Button, Card, Label } from "../ui/kit";
import { C, FONT, T } from "../ui/theme";

const cell = { fontFamily: FONT, fontSize: 17, color: C.text, backgroundColor: C.card2, borderRadius: 10, paddingVertical: 10,
  paddingHorizontal: 8, textAlign: "center", minWidth: 64, minHeight: 44 } as const;

export default function Workout() {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const a = app.active;
  if (!a) return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 40 }}>
      <Card><Text style={T.body}>No workout in progress.</Text><Button title="Back" onPress={() => router.back()} /></Card>
    </View>);
  const unit = unitsOf(app.state);
  const doneCount = a.entries.reduce((t, e) => t + e.sets.filter((s) => s.done).length, 0);
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <View style={{ paddingHorizontal: 20, marginBottom: 12 }}>
          <Text style={T.hero} accessibilityRole="header">{dayName(app.state as any, a.workoutId).toLowerCase()}.</Text>
          <Text style={T.small}>{doneCount} sets done</Text>
        </View>
        {a.entries.map((e, ei) => (
          <Card key={ei}>
            <Label>{[e.plan.reps && e.plan.reps + " reps", e.plan.rpe && "RPE " + e.plan.rpe].filter(Boolean).join(" · ")}</Label>
            <Text style={[T.h2, { marginBottom: 8 }]}>{e.name}</Text>
            <View style={{ flexDirection: "row", gap: 8, marginBottom: 4 }}>
              <Text style={[T.label, { width: 28 }]}>#</Text>
              <Text style={[T.label, { minWidth: 64, textAlign: "center" }]}>{unit}</Text>
              <Text style={[T.label, { minWidth: 64, textAlign: "center" }]}>reps</Text>
              <Text style={[T.label, { minWidth: 64, textAlign: "center" }]}>rpe</Text>
            </View>
            {e.sets.map((s, si) => (
              <View key={si} style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <Text style={[T.body, { width: 28, color: C.faint }]}>{si + 1}</Text>
                <TextInput testID={`w-${ei}-${si}`} style={cell} keyboardType="decimal-pad" value={s.weight} accessibilityLabel={`${e.name} set ${si + 1} load`}
                  onChangeText={(v) => app.setSet(ei, si, { weight: v.replace(",", ".") })} />
                <TextInput testID={`r-${ei}-${si}`} style={cell} keyboardType="number-pad" value={s.reps} accessibilityLabel={`${e.name} set ${si + 1} reps`}
                  onChangeText={(v) => app.setSet(ei, si, { reps: v.replace(/[^0-9]/g, "") })} />
                <TextInput testID={`p-${ei}-${si}`} style={cell} keyboardType="decimal-pad" value={s.rpe} accessibilityLabel={`${e.name} set ${si + 1} RPE`}
                  onChangeText={(v) => app.setSet(ei, si, { rpe: v.replace(",", ".") })} />
                <Pressable testID={`d-${ei}-${si}`} accessibilityRole="checkbox" accessibilityState={{ checked: s.done }} accessibilityLabel={`${e.name} set ${si + 1} done`}
                  hitSlop={8} onPress={() => { if (!s.done) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); app.setSet(ei, si, { done: !s.done }); }}
                  style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center",
                    backgroundColor: s.done ? C.ok : C.card2, borderWidth: 1, borderColor: s.done ? C.ok : C.line }}>
                  <Text style={{ color: C.text, fontSize: 18 }}>{s.done ? "✓" : ""}</Text>
                </Pressable>
              </View>
            ))}
          </Card>
        ))}
        <View style={{ paddingHorizontal: 16 }}>
          <Button testID="finish" title="Finish workout" onPress={async () => {
            await app.finish();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            router.back();
          }} />
          <Button kind="quiet" title="Close (keeps your progress)" onPress={() => router.back()} />
          <Button kind="danger" title="Discard workout" onPress={() => Alert.alert("Discard this workout?", "Nothing from it is saved.", [
            { text: "Keep it", style: "cancel" }, { text: "Discard", style: "destructive", onPress: async () => { await app.discard(); router.back(); } }])} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
