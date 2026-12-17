/* THE WORDS THIS APP USES (index.html GLOSSARY / openGlossary). The app says MEV, RPE, ACWR and
   e1RM on half its screens and the web has always had a definition behind each of them. The phone
   said the same words and explained none of them.

   Each test carries a CONTROL, because a list that renders nothing and a glossary with no entries
   look the same from outside. */
import { readFileSync } from "fs";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppProvider } from "../src/state/AppState";
import { GlossaryList } from "../src/ui/glossary/Glossary";
import { terms, termBlocks, termTitle } from "../src/ui/glossary/glossary";

const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
jest.setTimeout(30000);
beforeEach(async () => { kv.clear(); await new Promise((r) => setTimeout(r, 100)); });
const frame = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

test("every term the web has, with a title, and nothing shown as markup", () => {
  const list = terms();
  expect(list.length).toBeGreaterThan(20);
  expect(list.map((t) => t.id)).toContain("rpe");
  expect(list.map((t) => t.id)).toContain("mev");
  list.forEach((t) => {
    expect(t.title.length).toBeGreaterThan(1);
    expect(t.title).not.toMatch(/[<>]/);
  });
  /* CONTROL: a word the glossary does not hold has no title and no blocks, so a reader that
     answered for anything it was asked would fail here. */
  expect(termTitle("nosuchword")).toBe("");
  expect(termBlocks("nosuchword")).toEqual([]);
});

test("an entry comes back as blocks of text, the definition first, with no tags left in it", () => {
  const b = termBlocks("mrv");
  expect(b.length).toBeGreaterThan(2);
  expect(b[0].lead).toBe(true);                       // the web draws the definition first, bold
  const text = b.map((x) => x.runs.map((r) => r.text).join("")).join("\n");
  expect(text).not.toMatch(/<\/?[a-z]/i);             // no markup is ever shown as text
  expect(text.length).toBeGreaterThan(200);
  expect(text).toMatch(/recover/i);
  /* CONTROL: a different term reads differently, so the text above is this entry and not a
     constant the reader returns for everything. */
  const rpe = termBlocks("rpe").map((x) => x.runs.map((r) => r.text).join("")).join("\n");
  expect(rpe).not.toBe(text);
  expect(rpe).toMatch(/reps/i);
});

test("the list opens a term and the term closes back to the list", async () => {
  kv.set("e26.state", JSON.stringify(FX));
  kv.set("e26.native.meta", JSON.stringify({ dirtyAt: 0, lastOkAt: 0, lastError: "", attempts: 0, localOnly: true }));
  await render(<SafeAreaProvider initialMetrics={frame}><AppProvider><GlossaryList visible onClose={() => {}} /></AppProvider></SafeAreaProvider>);
  await waitFor(() => screen.getByTestId("glossary-list"));
  expect(screen.queryByTestId("glossary-term")).toBeNull();      // CONTROL: shut to begin with
  expect(screen.getByTestId("glossary-rpe")).toBeTruthy();
  await act(async () => { await fireEvent.press(screen.getByTestId("glossary-rpe")); });
  await waitFor(() => screen.getByTestId("glossary-term"));
  expect(screen.getByTestId("glossary-term")).toHaveTextContent(/reps/i);
  await act(async () => { await fireEvent.press(screen.getByTestId("glossary-got-it")); });
  await waitFor(() => expect(screen.queryByTestId("glossary-term")).toBeNull());
  /* CONTROL: the list is back, i.e. closing the term did not close everything */
  expect(screen.getByTestId("glossary-list")).toBeTruthy();
});
