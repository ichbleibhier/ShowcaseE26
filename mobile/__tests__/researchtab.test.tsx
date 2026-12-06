/* The Research tab (lead wiring of lane L11): it is in the tab bar and opens the feed.
   fetch is mocked: the live service is never called. */
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";

const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(30000);

test("Research is a tab and shows the feed", async () => {
  kv.clear();
  kv.set("e26.state", JSON.stringify({ prefs: { units: "lb" }, sessions: [] }));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  (global as any).fetch = jest.fn(async () => ({ ok: true, status: 200, headers: { get: () => null },
    json: async () => ({ papers: [{ id: "p1", title: "Paper p1", authors: ["A B"], type: "rct", topics: ["hypertrophy"],
      publishedAt: Date.now() - 86400000, addedAt: Date.now() - 86400000, quickTakeaway: "t" }] }) }));
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByText("Research"));
  await act(async () => { await fireEvent.press(screen.getByText("Research")); });
  await waitFor(() => expect(r.getPathname()).toBe("/research"));
  await waitFor(() => screen.getByTestId("research-screen"));
  await waitFor(() => screen.getByTestId("research-paper-p1"));
});
