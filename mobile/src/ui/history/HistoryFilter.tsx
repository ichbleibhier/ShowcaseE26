/* History search and workout filter. The lead mounts it in (tabs)/history.tsx:
     const f = useHistoryFilter(state);   // f.shown replaces the reversed list
     <FlatList data={f.shown} ListHeaderComponent={<>…<HistoryFilter {...f.props} /></>} />
   The web hides the search box until there are 10 sessions (viewHistoryBody); the same rule here. */
import { useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import type { Session, State } from "@element26/core";
import { ETYPE } from "../theme";
import { Chip, Field } from "../kit";
import { filterSessions, workoutsLogged } from "./model";

import { ED, SP } from "../tokens";
const GUTTER = ED.gutter;
export const SEARCH_MIN_SESSIONS = 10;

export function useHistoryFilter(state: State) {
  const [query, setQuery] = useState("");
  const [workout, setWorkout] = useState("");
  const total = (state.sessions || []).length;
  const shown = useMemo(() => filterSessions(state, query, workout), [state, query, workout]);
  const workouts = useMemo(() => workoutsLogged(state), [state]);
  return { shown, total, query, workout,
    props: { query, workout, onQuery: setQuery, onWorkout: setWorkout, total, shownCount: shown.length, workouts } as HistoryFilterProps };
}

export interface HistoryFilterProps {
  query: string; workout: string; onQuery: (q: string) => void; onWorkout: (id: string) => void;
  total: number; shownCount: number; workouts: { id: string; name: string }[];
}

export function HistoryFilter({ query, workout, onQuery, onWorkout, total, shownCount, workouts }: HistoryFilterProps) {
  if (!total) return null;
  const filtering = !!(query.trim() || workout);
  return (
    <View testID="history-filter" style={{ marginTop: SP.lg }}>
      {total >= SEARCH_MIN_SESSIONS ? (
        <View style={{ marginHorizontal: GUTTER }}>
          <Field testID="history-search" value={query} onChangeText={onQuery} accessibilityLabel="Find a session"
            placeholder="Find a session by day, date or exercise"
            autoCorrect={false} autoCapitalize="none" returnKeyType="search" clearButtonMode="while-editing" style={{ marginBottom: SP.sm }} />
        </View>
      ) : null}
      {workouts.length > 1 ? (
        /* one scrolling row of glass chips, not a wall of pills: it bleeds to the screen edge so it reads as scrollable */
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: GUTTER, gap: SP.sm, paddingBottom: SP.sm }}>
          {[{ id: "", name: "All" }, ...workouts].map((w) => (
            <Chip key={w.id || "all"} big on={workout === w.id} testID={`history-chip-${w.id || "all"}`} onPress={() => onWorkout(w.id)}
              label={w.id ? `Show only ${w.name}` : "Show every workout"}>{w.name}</Chip>
          ))}
        </ScrollView>
      ) : null}
      {filtering && !shownCount ? (
        <Text testID="history-nomatch" style={[ETYPE.callout, { marginHorizontal: GUTTER }]}>{query.trim() ? `Nothing matching “${query}”.` : "No sessions for that workout."}</Text>
      ) : (
        <Text testID="history-count" style={[ETYPE.label, { marginHorizontal: GUTTER }]}>{shownCount} of {total} session{total === 1 ? "" : "s"}</Text>
      )}
    </View>
  );
}

export type { Session };
