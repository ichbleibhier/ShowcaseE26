/* TESTING WEEKS: ADD, MOVE, REMOVE (index.html testWeeksCardHTML, openTestWeekEditor).
   A testing week is the week a plan tells you to go and find out what you can lift. The importer reads
   them out of a document; this is where they can be changed: a plan that never mentioned testing can have
   one added, a test that slipped a week can be moved, one somebody decided against can come off.
   Reading and writing are testweeks.ts's (the engine's testWeeksNow and saveTestWeek).

   <TestWeeksCard /> goes on the Plan tab. Its editor is a Sheet inside it. */
import { useMemo, useState } from "react";
import { Text, View } from "react-native";
import type { State } from "@element26/core";
import { useApp } from "../../state/AppState";
import { Button, Field, PressableScale, Sheet } from "../kit";
import { E, ETYPE } from "../theme";
import { ED, SP } from "../tokens";
import { SectionLabel } from "../editorial";
import { announce } from "../a11y";
import { Mini } from "./parts";
import { clearTestWeeks, removeTestWeekAt, saveTestWeekAt, testWeeks } from "./testweeks";

type Commit = (fn: (s: State) => State) => unknown;

export function TestWeeksCard() {
  const app = useApp();
  return <TestWeeksCardFor state={app.state as State} commit={(fn) => app.replaceState(fn)} now={Date.now()} />;
}

export function TestWeeksCardFor({ state, commit, now }: { state: State; commit: Commit; now: number }) {
  const t = useMemo(() => testWeeks(state, now), [state, now]);
  /* undefined is shut, null is a new one, a number is that row */
  const [edit, setEdit] = useState<number | null | undefined>(undefined);
  const [week, setWeek] = useState("");
  const [what, setWhat] = useState("");
  const [err, setErr] = useState("");

  const openEditor = (i: number | null) => {
    const cur = i != null ? t.list[i] : null;
    setWeek(cur ? cur.week : ""); setWhat(cur ? cur.instruction : ""); setErr(""); setEdit(i);
  };
  const save = () => {
    const i = edit == null ? null : edit;
    const next = saveTestWeekAt(state, now, i, week, what);
    if (!next) { setErr("A week number, so the app knows when to show it"); return; }
    commit(() => next);
    announce(i != null ? "Testing week updated" : "Testing week added");
    setEdit(undefined);
  };
  return (
    <View testID="testweeks">
      <SectionLabel>Testing weeks</SectionLabel>
      <View style={{ paddingHorizontal: ED.gutter }}>
        <Text style={ETYPE.callout}>
          The weeks you go and find out what you can lift. {t.mine ? "This list is yours."
            : t.list.length ? "Read from your plan, word for word. Change anything you like."
              : "Your plan doesn't name any. Add one whenever you want a check-in with the numbers."}
          {t.now ? " " + t.now : ""}
        </Text>
        {t.list.map((x, i) => (
          <View key={i} testID={`tw-row-${i}`} style={{ flexDirection: "row", alignItems: "center", gap: SP.md, paddingVertical: SP.sm }}>
            <Text style={[ETYPE.bodyStrong, { minWidth: 44 }]}>{x.week || "?"}</Text>
            <Text style={[ETYPE.callout, { flex: 1 }]}>{x.instruction || "Test week"}</Text>
            <Mini title="Edit" label={`Change testing week ${x.week}`} testID={`tw-edit-${i}`} onPress={() => openEditor(i)} />
            <Mini title="Remove" label={`Remove testing week ${x.week}`} danger testID={`tw-del-${i}`} onPress={() => commit(() => removeTestWeekAt(state, now, i))} />
          </View>
        ))}
        <Button title="Add a testing week" kind="secondary" testID="tw-add" onPress={() => openEditor(null)} />
        {t.mine ? (
          <PressableScale testID="tw-reset" accessibilityRole="button" accessibilityLabel="Use my plan's list again" onPress={() => commit(() => clearTestWeeks(state, now))}>
            <Text style={[ETYPE.meta, { color: E.ink3, paddingVertical: SP.md }]}>use my plan's list again</Text>
          </PressableScale>
        ) : null}
      </View>
      <Sheet visible={edit !== undefined} onClose={() => setEdit(undefined)} keyboard testID="tw-sheet"
        title={edit != null ? "Change this testing week" : "Add a testing week"}
        sub={'Which week of your programme, and what to do in it. A number ("4"), a few ("4, 8"), a span ("9-10") or a repeat ("every 6th") all work. The app shows it on Today when that week comes round.'}>
        <Field label="Week" testID="tw-week" value={week} onChangeText={(v) => { setWeek(v); setErr(""); }} placeholder="e.g. 4" autoCorrect={false} error={err} />
        <Field label="What to do" testID="tw-what" value={what} onChangeText={setWhat} placeholder="e.g. work up to a heavy single on the main lifts" />
        <Button title="Save" testID="tw-save" onPress={save} />
        <Button title="Cancel" kind="quiet" testID="tw-cancel" onPress={() => setEdit(undefined)} />
      </Sheet>
    </View>
  );
}
