/* AppState.replaceState: a whole-state rewrite is saved to the phone's store, and the
   caller's function sees the live state. The seam the units switch (lane L6) builds on. */
import { renderRouter, screen, waitFor, act } from "expo-router/testing-library";
import { Text } from "react-native";
import { useApp } from "../src/state/AppState";

const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(20000);

let app: ReturnType<typeof useApp> | null = null;
function Probe() { app = useApp(); return <Text testID="probe">{String((app.state as any).marker || "")}</Text>; }

test("replaceState saves fn(current) and shows it", async () => {
  kv.clear();
  kv.set("e26.state", JSON.stringify({ sessions: [], program: {}, marker: "a" }));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  await renderRouter({ "_layout": require("../src/app/_layout").default, index: Probe });
  await waitFor(() => expect(screen.getByTestId("probe").props.children).toBe("a"));
  await act(async () => { await app!.replaceState((s: any) => ({ ...s, marker: s.marker + "b" })); });
  expect(screen.getByTestId("probe").props.children).toBe("ab");
  const saved = JSON.parse(kv.get("e26.state")!);
  expect(saved.marker).toBe("ab");
  expect(typeof saved.savedAt).toBe("number");
});
