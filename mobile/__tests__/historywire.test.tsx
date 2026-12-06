/* Lead wiring after merging L12: History shows the filter, and a row opens the read-only
   session detail at /session?id=. Router test kept alone in its file (L12's note: router
   tests sharing a file lose their state load). Nothing here ran on an iPhone. */
import { readFileSync } from "fs";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
jest.setTimeout(20000);

test("History: filter mounted, newest row opens its session detail", async () => {
  kv.clear(); keychain.clear();
  global.fetch = jest.fn(async (url: any, init: any = {}) =>
    String(url).endsWith("/data") && !init.method ? { ok: true, status: 200, json: async () => ({ savedAt: 1, data: FX }) }
      : { ok: true, status: 200, json: async () => ({ ok: true }) }) as any;
  kv.set("e26.state", JSON.stringify(FX));
  keychain.set("e26.account.id", "E26-AB2C-XY9Z"); keychain.set("e26.account.key", "0123456789abcdef0123456789abcdef");
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByText("History"));
  await act(async () => { await fireEvent.press(screen.getByText("History")); });
  await waitFor(() => expect(r.getPathname()).toBe("/history"));
  await waitFor(() => screen.getByTestId("history-filter"));
  const n = FX.sessions.length;
  expect(screen.getByTestId("history-count").props.children.join("")).toBe(`${n} of ${n} sessions`);
  const newest = FX.sessions[n - 1];
  await act(async () => { await fireEvent.press(screen.getByTestId(`history-row-${newest.id}`)); });
  await waitFor(() => expect(r.getPathname()).toBe("/session"));
  expect(r.getSearchParams()).toMatchObject({ id: newest.id });
});
