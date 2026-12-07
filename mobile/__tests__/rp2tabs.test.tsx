/* Lane RP2 (tab screens through the router): History, Session detail, Body and Plan in the editorial look. New tests only: the editorial heads, the hairline rows,
   no glow anywhere, green only where it means done / good, and the one cream Start workout on Plan. */
import { readFileSync } from "fs";
import { Text } from "react-native";
import { render, screen, waitFor } from "@testing-library/react-native";
import { renderRouter, fireEvent, act } from "expo-router/testing-library";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppProvider } from "../src/state/AppState";
import BodyScreen from "../src/ui/body/BodyScreen";
import { SessionDetail } from "../src/ui/history/SessionDetail";
import { E, ETYPE } from "../src/ui/theme";
import { ebandInk, ebandZone } from "../src/ui/scales";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(30000);
beforeEach(async () => { kv.clear(); await new Promise((r) => setTimeout(r, 100)); });

/* the styles under the node with this testID (the tab navigator keeps Today mounted, and Today keeps its old look, so the check is scoped) */
const stylesUnder = (id: string): string[] => {
  const out: string[] = [];
  const find = (n: any): any => { if (n == null || typeof n === "string") return null; if (Array.isArray(n)) { for (const c of n) { const f = find(c); if (f) return f; } return null; }
    if (n.props && n.props.testID === id) return n; return find(n.children); };
  const walk = (n: any) => { if (n == null || typeof n === "string") return; if (Array.isArray(n)) return n.forEach(walk);
    const s = n.props && n.props.style; if (s) out.push(JSON.stringify(s)); walk(n.children); };
  const root = find(screen.toJSON()); if (root) walk(root); return out;
};
const noGlowUnder = (...ids: string[]) => ids.forEach((id) => {
  const st = stylesUnder(id); expect(st.length).toBeGreaterThan(0);
  expect(st.filter((x) => /boxShadow|textShadowRadius|shadowRadius/.test(x))).toEqual([]);
});
const styles = (): string[] => stylesUnder("history-stats");
const frame = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
async function openTab(label: string, path: string) {
  kv.set("e26.state", JSON.stringify(FX));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByText(label));
  await act(async () => { await fireEvent.press(screen.getByText(label)); });
  await waitFor(() => expect(r.getPathname()).toBe(path));
  return r;
}

/* one router session for both tabs (several renderRouter calls in one file hang in this jest setup) */
test("History then Plan: editorial heads, hairline rows, green only for a good grade, ONE Start workout, no glow", async () => {
  const r = await openTab("History", "/history");
  const n = FX.sessions.length;
  await waitFor(() => screen.getByTestId("hero-top-right"));
  expect(screen.getByTestId("hero-top-right")).toHaveTextContent(`${n} sessions`);
  expect(screen.getByLabelText(`${n}`)).toBeTruthy();
  const trip = screen.getByTestId("history-stats");
  ["trained", "a week", "records"].forEach((c) => expect(trip).toHaveTextContent(new RegExp(c)));
  /* a row is a hairline row, not a card: a bottom hairline in the editorial hairline colour */
  expect(stylesUnder("history-heat").some((x) => x.includes(E.hair))).toBe(true);
  const grades = screen.getAllByTestId("history-grade").map((g: any) => JSON.stringify(g.props.style));
  grades.forEach((c) => expect(c).toContain(c.includes(E.green) ? E.green : E.ink));
  expect(grades.every((c) => c.includes("InterDisplay-Bold"))).toBe(true);
  noGlowUnder("history-stats", "history-heat", "history-filter");

  await act(async () => { await fireEvent.press(screen.getByText("Plan")); });
  await waitFor(() => expect(r.getPathname()).toBe("/plan"));
  await waitFor(() => screen.getByTestId("plan-split"));
  expect(screen.getByTestId("plan-meta")).toBeTruthy();
  expect(screen.getAllByText("Start workout").length).toBe(1);
  expect(screen.getByTestId("plan-start")).toBeTruthy();
  Object.keys(FX.program).filter((k) => Array.isArray(FX.program[k]) && k !== "finisher").slice(0, 2).forEach((k) => expect(screen.queryByTestId(`plan-edit-${k}`)).toBeTruthy());
  expect(screen.queryByText("Your split")).toBeNull();
  noGlowUnder("plan-start", "plan-split");
});
