/* THE NATIVE APP'S WORDS DON'T READ AS MACHINE-WRITTEN (owner, 2026-12-06). Every screen
   is rendered and everything it shows or speaks (text and accessibility labels, alert
   titles and messages) goes through the same rules as the web app: tools/copy/tells.mjs.
   Under Jest, not on a device. */
import { readFileSync } from "fs";
import { Alert } from "react-native";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";
import { noRamp } from "../test-helpers/noRamp";

/* The rules are an ES module shared with the web specs; loaded as text so Jest needs no
   ESM support for one file. */
const src = readFileSync(__dirname + "/../../tools/copy/tells.mjs", "utf8").replace(/^export /gm, "");
const { lint, around } = new Function(src + "; return { lint, around };")();

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
jest.setTimeout(30000);

/* Every string in the rendered tree: text children and the labels a screen reader reads. */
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
const said: Record<string, string> = {};
const clean = (name: string) => {
  const t = said[name] = words();
  const found = lint(t).map((f: any) => `[${f.rule}] ${around(t, f.at, 40)}`);
  expect(t.trim().length).toBeGreaterThan(20);
  expect({ screen: name, found }).toEqual({ screen: name, found: [] });
};

beforeEach(() => {
  kv.clear(); keychain.clear();
  global.fetch = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({ savedAt: 1, data: noRamp(FX) }) })) as any;
});

test("the rules themselves still catch a dash, a stock word and a staged contrast", () => {
  expect(lint("Save it somewhere safe — Files or Drive.").length).toBe(1);
  expect(lint("Unlock your potential.").length).toBe(1);
  expect(lint("It's not a tracker, it's a coach.").length).toBe(1);
  expect(lint("4 × 6–8 reps").length).toBe(0);
});

test("signed out: welcome, sign in and create account", async () => {
  await renderRouter("./src/app");
  await waitFor(() => screen.getByTestId("go-signin"));
  clean("welcome");
  await fireEvent.press(screen.getByTestId("go-signin"));
  await waitFor(() => screen.getByTestId("in-id"));
  clean("sign in");
  await fireEvent.press(screen.getByText("Back"));
  await fireEvent.press(screen.getByText("Create an account"));
  await waitFor(() => screen.getByText("Create"));
  clean("create account");
});

test("signed in: every tab, the workout, and the delete-account warning", async () => {
  kv.set("e26.state", JSON.stringify(noRamp(FX)));
  keychain.set("e26.account.id", "E26-AB2C-XY9Z"); keychain.set("e26.account.key", "0".repeat(32));
  const alerts: string[] = [];
  const spy = jest.spyOn(Alert, "alert").mockImplementation((t, m, b) => { alerts.push([t, m, ...(b || []).map((x) => x.text)].join("\n")); });
  await renderRouter("./src/app");
  await waitFor(() => screen.getByTestId("start"));
  clean("today");
  for (const tab of ["Plan", "History"]) {
    await act(async () => { await fireEvent.press(screen.getByText(tab)); });
    await waitFor(() => expect(words()).toContain(tab));
    clean(tab.toLowerCase());
  }
  /* Settings is not a tab any more (owner, 7 Dec): it opens from the gear on Today */
  await act(async () => { await fireEvent.press(screen.getByText("Today")); });
  await act(async () => { await fireEvent.press(screen.getByTestId("open-settings")); });
  await waitFor(() => screen.getByTestId("delete-account"));
  clean("settings");
  await act(async () => { await fireEvent.press(screen.getByTestId("delete-account")); });
  expect(alerts.length).toBeGreaterThan(0);
  alerts.forEach((a) => expect(lint(a).map((f: any) => around(a, f.at))).toEqual([]));
  await act(async () => { await fireEvent.press(screen.getByTestId("settings-back")); });
  await waitFor(() => screen.getByTestId("start"));
  await act(async () => { await fireEvent.press(screen.getByTestId("start")); });
  await waitFor(() => screen.getByTestId("finish"));
  clean("workout");
  spy.mockRestore();
});

/* And every string in the source, for the words no test above gets to see: error
   messages, sync status, the problem report. Comments are stripped first. */
test("no string anywhere in the native source carries a tell", () => {
  const { readdirSync, statSync } = require("fs");
  const files: string[] = [];
  const walk = (d: string) => readdirSync(d).forEach((f: string) => {
    const p = d + "/" + f; statSync(p).isDirectory() ? walk(p) : /\.(tsx?|js|json)$/.test(f) && files.push(p);
  });
  walk(__dirname + "/../src");
  expect(files.length).toBeGreaterThan(10);
  const found: string[] = [];
  for (const f of files) {
    const code = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
    for (const m of code.matchAll(/"([^"\n]{8,})"|'([^'\n]{8,})'|`([^`]{8,})`|>([^<>{}\n]{8,})</g)) {
      const t = (m[1] || m[2] || m[3] || m[4]).replace(/\$\{[^}]*\}/g, " ");
      lint(t).forEach((x: any) => found.push(f.split("/src/")[1] + ": " + around(t, x.at, 40)));
    }
  }
  expect(found).toEqual([]);
});
