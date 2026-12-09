/* The Body deck (decision 28): five cards from the engine's figures, a sheet per card, and the verdict is still the first thing. */
import { readFileSync } from "fs";
import { render, screen, waitFor } from "@testing-library/react-native";
import { fireEvent } from "expo-router/testing-library";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppProvider } from "../src/state/AppState";
import BodyScreen from "../src/ui/body/BodyScreen";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const NOW = new Date("2026-11-17T12:00:00").getTime();
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(30000);
const frame = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
beforeEach(async () => { await new Promise((r) => setTimeout(r, 150)); kv.clear(); });

test("five cards, the verdict first, a sheet that explains hard sets against the cycle", async () => {
  kv.set("e26.state", JSON.stringify(FX));
  kv.set("e26.native.meta", JSON.stringify({ dirtyAt: 0, lastOkAt: 0, lastError: "", attempts: 0, localOnly: true }));
  render(<SafeAreaProvider initialMetrics={frame}><AppProvider><BodyScreen nowMs={() => NOW} /></AppProvider></SafeAreaProvider>);
  await waitFor(() => screen.getByTestId("body-deck"));
  ["today", "recovery", "load", "weak", "weight"].forEach((id) => expect(screen.getByTestId(`deck-${id}`)).toBeTruthy());
  expect(screen.getByTestId("body-deck-count").props.children).toBe("1 of 5");
  expect(screen.getByTestId("body-verdict")).toBeTruthy();
  expect(screen.getByTestId("glass-shape-torus")).toBeTruthy();
  await fireEvent.press(screen.getByTestId("deck-load"));
  await waitFor(() => screen.getByTestId("deck-sheet-load"));
  expect(JSON.stringify(screen.toJSON())).toMatch(/hard sets this week/i);
});
