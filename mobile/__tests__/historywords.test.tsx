/* History says "1 set", not "1 sets" (found in the R20 browser previews). */
import { readFileSync } from "fs";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(30000);

test("a one-set session reads '1 set'", async () => {
  const st = JSON.parse(JSON.stringify(FX));
  const last = st.sessions[st.sessions.length - 1];
  last.entries = [{ ...last.entries[0], sets: [{ ...last.entries[0].sets[0], done: true }] }];
  kv.clear();
  kv.set("e26.state", JSON.stringify(st));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByText("History"));
  await act(async () => { await fireEvent.press(screen.getByText("History")); });
  await waitFor(() => expect(r.getPathname()).toBe("/history"));
  const figs = screen.getAllByTestId("history-figures").map((e: any) => [].concat(e.props.children).join(""));
  expect(figs.some((t: string) => /^1 set · /.test(t))).toBe(true);
  expect(figs.join("\n")).not.toMatch(/\b1 sets\b/);
});
