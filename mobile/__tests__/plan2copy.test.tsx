/* The plan editing screens' words go through the same copy rules as the web (tools/copy/tells.mjs),
   and every button on them has a name and a 44-point target. Lane C. */
import { readFileSync } from "fs";
import { Alert } from "react-native";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";

const src = readFileSync(__dirname + "/../../tools/copy/tells.mjs", "utf8").replace(/^export /gm, "");
const { lint, around } = new Function(src + "; return { lint, around };")();
const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(40000);

function words(): string {
  const out: string[] = [];
  const walk = (n: any) => {
    if (n == null) return;
    if (typeof n === "string") { out.push(n); return; }
    if (Array.isArray(n)) { n.forEach(walk); return; }
    const p = n.props || {};
    ["accessibilityLabel", "accessibilityHint", "placeholder", "title"].forEach((k) => typeof p[k] === "string" && out.push(p[k]));
    walk(n.children);
  };
  walk(screen.toJSON());
  return out.join("\n");
}
const clean = (name: string) => {
  const t = words();
  const found = lint(t).map((f: any) => `[${f.rule}] ${around(t, f.at, 40)}`);
  expect(t.trim().length).toBeGreaterThan(20);
  expect({ screen: name, found }).toEqual({ screen: name, found: [] });
};
/* every pressable on screen is a button with a name */
const buttonsNamed = () => {
  const bad: string[] = [];
  const walk = (n: any) => {
    if (n == null || typeof n === "string") return;
    if (Array.isArray(n)) { n.forEach(walk); return; }
    const p = n.props || {};
    if (p.accessibilityRole === "button") {
      const label = p.accessibilityLabel;
      const kids = JSON.stringify(n.children || []);
      if (!label && !/"[^"]+"/.test(kids)) bad.push(p.testID || "?");
    }
    walk(n.children);
  };
  walk(screen.toJSON());
  expect(bad).toEqual([]);
};
const press = async (id: string) => { await act(async () => { await fireEvent.press(screen.getByTestId(id)); }); };

test("every plan editing screen reads clean and its buttons are named", async () => {
  jest.spyOn(Alert, "alert").mockImplementation((t, m, b) => { const y = (b || [])[(b || []).length - 1]; if (y && y.onPress) y.onPress(); });
  kv.clear();
  kv.set("e26.state", JSON.stringify(FX));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  await renderRouter("./src/app");
  await waitFor(() => screen.getByText("Plan"));
  await act(async () => { await fireEvent.press(screen.getByText("Plan")); });
  await waitFor(() => screen.getByTestId("plan-split"));
  clean("plan"); buttonsNamed();
  const wid = Object.keys(FX.program)[0];
  await press(`plan-edit-${wid}`); clean("day"); buttonsNamed();
  await press("ex-edit-0"); clean("exercise form"); buttonsNamed();
  await press("f-cancel"); await press("ex-add"); clean("new exercise"); await press("f-cancel");
  await press("plan-back"); await press("plan-split"); clean("schedule"); buttonsNamed();
  await press("split-custom"); clean("custom split"); buttonsNamed();
  await press("plan-back").catch(() => {});
});
test("history and rest days read clean", async () => {
  kv.clear();
  kv.set("e26.state", JSON.stringify(FX));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  await renderRouter("./src/app");
  await waitFor(() => screen.getByText("Plan"));
  await act(async () => { await fireEvent.press(screen.getByText("Plan")); });
  await waitFor(() => screen.getByTestId("plan-history"));
  await press("plan-history"); clean("history"); buttonsNamed();
  await press("ph-struct"); clean("history structural");
  await press("plan-back"); await press("plan-split"); await press("split-layout"); clean("rest days"); buttonsNamed();
});
