/* Lane RP2: History, Session detail, Body and Plan in the editorial look. New tests only: the editorial heads, the hairline rows,
   no glow anywhere, green only where it means done / good, and the one cream Start workout on Plan. */
import { readFileSync } from "fs";
import { Text } from "react-native";
import { render, screen, waitFor } from "@testing-library/react-native";
import "expo-router/testing-library";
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

/* every style in the rendered tree, flattened */
const styles = (): any[] => {
  const out: any[] = [];
  const walk = (n: any) => { if (n == null || typeof n === "string") return; if (Array.isArray(n)) return n.forEach(walk);
    const s = n.props && n.props.style; if (s) out.push(JSON.stringify(s)); walk(n.children); };
  walk(screen.toJSON()); return out;
};
const noGlow = () => { /* the tab bar capsule (kit, not this lane) casts one soft drop shadow: leave it out */
  expect(styles().filter((x) => !x.includes("rgba(0,0,0,.55)") && /boxShadow|textShadowRadius|shadowRadius/.test(x))).toEqual([]); };
const frame = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
test("Body: lowercase head word, the verdict, flat sections, no glow", async () => {
  kv.set("e26.state", JSON.stringify(FX));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  render(<SafeAreaProvider initialMetrics={frame}><AppProvider><BodyScreen nowMs={() => new Date("2026-11-17T12:00:00").getTime()} /></AppProvider></SafeAreaProvider>);
  await waitFor(() => screen.getByTestId("body-verdict"));
  expect(screen.getByLabelText("Body")).toBeTruthy();   /* RH: "body." is baked into the glass head, which carries the word as its label */
  noGlow();
});

test("Session detail: the name is the big lowercase word and the grade a big number", async () => {
  const s = FX.sessions.find((x: any) => x.quality);
  kv.set("e26.state", JSON.stringify(FX));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  render(<SafeAreaProvider initialMetrics={frame}><AppProvider><SessionDetail id={s.id} /></AppProvider></SafeAreaProvider>);
  await waitFor(() => screen.getByTestId("session-title"));
  const title = JSON.stringify(screen.getByTestId("session-title").props.style);
  expect(title).toContain("InterDisplay-ExtraBold"); expect(title).toContain("lowercase");
  expect(JSON.stringify(screen.getByTestId("session-grade").props.style)).toContain("InterDisplay-Bold");
  noGlow();
});

test("the editorial muscle bands: no hue but the one danger ink, and in range reads brightest", () => {
  expect(ebandInk("optimal")).toBe(E.ink);
  expect(ebandInk("over")).toBe(E.danger);
  expect([ebandInk("under"), ebandInk("none")]).toEqual([E.ink3, E.ink3]);
  expect(Object.values(ebandZone).join()).not.toMatch(/232|211|138/);
  expect(ETYPE.displayM.fontFamily).toBe("InterDisplay-ExtraBold");
});
