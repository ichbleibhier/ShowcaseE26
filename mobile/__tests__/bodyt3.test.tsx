/* The Body tab's T3 page (decision 28): every figure is the engine's bodyT3Model, on the fixture state, never typed text. */
import { readFileSync } from "fs";
import { render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createEngine, repairPointer } from "@element26/core";
import { AppProvider } from "../src/state/AppState";
import BodyScreen from "../src/ui/body/BodyScreen";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const NOW = new Date("2026-11-17T12:00:00").getTime();
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(30000);
const frame = { frame: { x: 0, y: 0, width: 393, height: 852 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
beforeEach(async () => { await new Promise((r) => setTimeout(r, 150)); kv.clear(); });
const text = (id: string) => { const n: any = screen.getByTestId(id); const out: string[] = []; const walk = (x: any) => { if (x == null) return; if (typeof x === "string") out.push(x); else if (Array.isArray(x)) x.forEach(walk); else walk(x.children); }; walk(n.children || n.props.children); return out.join(""); };

test("T3: the ring number, the sentence, the three rows and today's workout come from the engine's model", async () => {
  kv.set("e26.state", JSON.stringify(FX));
  kv.set("e26.native.meta", JSON.stringify({ dirtyAt: 0, lastOkAt: 0, lastError: "", attempts: 0, localOnly: true }));
  render(<SafeAreaProvider initialMetrics={frame}><AppProvider><BodyScreen nowMs={() => NOW} /></AppProvider></SafeAreaProvider>);
  await waitFor(() => screen.getByTestId("body-t3"));
  const e: any = createEngine({}, { nowMs: () => NOW } as any); e.setClock(() => NOW); e.setState(JSON.parse(JSON.stringify(FX)));
  const A = e.computeBodyAnalysisAt(NOW), st = e.bodyStatusNow(A), m = e.bodyT3Model(A, st);
  expect(text("t3-rec")).toBe(`${m.rec}%`);
  expect(text("t3-sentence")).toBe(`${m.sentence.l1}\n${m.sentence.l2}`);
  expect(text("t3-fat")).toContain(String(m.fat));
  expect(screen.getByTestId("t3-ready").props.accessibilityLabel).toContain(`${m.readyN}`);
  if (m.next) expect(text("t3-next")).toBe(`${m.nextName} next`);
  expect(screen.getByTestId("body-verdict").props.accessibilityLabel).toContain(st.title);
  expect(m.ready.every((g: string) => A.rec[g] >= 80)).toBe(true);   // "ready" is the muscle sheet's own 80% cut
});

test("PARITY: the engine's bodyT3Model equals what the web page computes on the same state at the same instant (tests/specs/t3parity.mjs)", () => {
  const T = new Date("2026-11-17T16:00:00Z").getTime();
  const e: any = createEngine({}, { nowMs: () => T } as any); const st = JSON.parse(JSON.stringify(FX)); repairPointer(st);   /* the repair AppState makes on every state it adopts */
  e.setClock(() => T); e.setState(st);
  const A = e.computeBodyAnalysisAt(T);
  const gold = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/t3-model-2026-11-17.json", "utf8"));
  expect(JSON.parse(JSON.stringify(e.bodyT3Model(A, e.bodyStatusNow(A))))).toEqual(gold);
});
