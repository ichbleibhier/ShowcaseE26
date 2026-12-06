/* TODAY. The day's workout from the shared schedule (core.todaysWorkoutId, the web's own
   rule), under the original pre-rendered glass for that day (D-017). */
import { ScrollView, Text, View } from "react-native";
import { useRef, useCallback } from "react";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { dayName, todayStr, todaysWorkoutId } from "@element26/core";
import { useApp } from "../../state/AppState";
import { planFor } from "../../lib/workout";
import { Hero } from "../../ui/Hero";
import { GLASS_DAY } from "../../ui/heroes";
import { CycleStrip } from "../../ui/today/CycleStrip";
import { Button, Card, Label, Row } from "../../ui/kit";
import { C, T } from "../../ui/theme";
import { announce, joinLabel, repsSpoken } from "../../ui/a11y";

export default function Today() {
  const { state, active, begin } = useApp();
  const insets = useSafeAreaInsets();
  const hasPlan = !!state.program && Object.keys(state.program as object).length > 0;
  const wid = hasPlan ? todaysWorkoutId(state as any) : undefined;
  const done = (state.sessions || []).find((s) => s.date === todayStr() && (!wid || s.workoutId === wid));
  const plan = wid ? planFor(state, wid) : [];
  const name = wid ? dayName(state as any, wid) : "";
  const status = done ? "Done today" : active ? "In progress" : "Today";
  /* back from Workout the card's state may have changed: say it once (not the exercise list) */
  const seen = useRef<string | null>(null);
  useFocusEffect(useCallback(() => {
    if (hasPlan && seen.current !== null && seen.current !== status) announce(joinLabel([status, name]), { queue: true });
    seen.current = status;
  }, [status, hasPlan, name]));
  const word = wid ? name.toLowerCase() + "." : "today.";
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={{ paddingTop: insets.top }}>
        <Hero art={wid ? GLASS_DAY[wid] : null} word={word} height={wid && GLASS_DAY[wid] ? 520 : 220} />
      </View>
      {!hasPlan ? (
        <Card>
          <Text style={T.h2}>No plan on this phone yet</Text>
          <Text style={[T.body, { color: C.dim, marginTop: 6 }]}>
            Sign in with your Element 26 account in Settings to bring your plan and history across, or build one in the web app.
          </Text>
        </Card>
      ) : (
        <Card>
          <Label>{status}</Label>
          <Text style={T.h2} testID="today-day">{name}</Text>
          <Text style={[T.small, { marginBottom: 8 }]}>{plan.length} exercises</Text>
          {plan.slice(0, 8).map((e, i) => (
            <Row key={i} left={e.name} right={[e.sets && e.sets + " sets", e.reps].filter(Boolean).join(" · ")}
              label={joinLabel([e.name, e.sets && `${e.sets} sets`, repsSpoken(e.reps)])} />
          ))}
          <Button testID="start" title={active ? "Carry on" : done ? "Train again" : "Start workout"}
            onPress={async () => { if (!active && wid) await begin(wid); router.push("/workout"); }} />
        </Card>
      )}
      {hasPlan ? <CycleStrip state={state} /> : null}
    </ScrollView>
  );
}
