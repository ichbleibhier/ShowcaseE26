/* History search and workout filter. The lead mounts it in (tabs)/history.tsx:
     const f = useHistoryFilter(state);   // f.shown replaces the reversed list
     <FlatList data={f.shown} ListHeaderComponent={<>…<HistoryFilter {...f.props} /></>} />
   The web hides the search box until there are 10 sessions (viewHistoryBody); the same rule here. */
import { useMemo, useState } from "react";
import * as buzz from "../../lib/haptics";
import { Pressable, Text, TextInput, View } from "react-native";
import type { Session, State } from "@element26/core";
import { C, FONT, T } from "../theme";
import { filterSessions, workoutsLogged } from "./model";

import { FS, R, SP } from "../tokens";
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
    <View testID="history-filter" style={{ paddingHorizontal: SP.lg, marginBottom: 0 }}>
      {total >= SEARCH_MIN_SESSIONS ? (
        <TextInput testID="history-search" value={query} onChangeText={onQuery} accessibilityLabel="Find a session"
          placeholder="Find a session by day, date or exercise" placeholderTextColor={C.faint}
          autoCorrect={false} autoCapitalize="none" returnKeyType="search" clearButtonMode="while-editing"
          style={{ fontFamily: FONT, fontSize: 16, color: C.text, backgroundColor: C.card2, borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingHorizontal: 16, paddingVertical: 12, minHeight: 48, marginBottom: SP.sm }} />
      ) : null}
      {workouts.length > 1 ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm, marginBottom: SP.sm }}>
          {[{ id: "", name: "All" }, ...workouts].map((w) => {
            const on = workout === w.id;
            return (
              <Pressable key={w.id || "all"} testID={`history-chip-${w.id || "all"}`} onPress={buzz.withSelect(() => onWorkout(w.id))}
                accessibilityRole="button" accessibilityState={{ selected: on }}
                accessibilityLabel={w.id ? `Show only ${w.name}` : "Show every workout"}
                style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: R.pill, justifyContent: "center",
                  backgroundColor: on ? C.text : "rgba(255,255,255,.04)", borderWidth: 1, borderColor: on ? C.text : "rgba(255,255,255,.10)" }}>
                <Text style={[T.small, { fontSize: 14, color: on ? C.bg : C.dim }]}>{w.name}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {filtering && !shownCount ? (
        <Text testID="history-nomatch" style={T.small}>{query.trim() ? `Nothing matching “${query}”.` : "No sessions for that workout."}</Text>
      ) : (
        <Text testID="history-count" style={[T.small, { marginHorizontal: 4 }]}>{shownCount} of {total} session{total === 1 ? "" : "s"}</Text>
      )}
    </View>
  );
}

export type { Session };
