/* Lane RB2: the luminous scales (built only from tokens), the Reveal entrance, and the redesigned heat grid. New tests only. */
import { render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { ACCENT, SEM } from "../src/ui/theme";
import { BAND_LEGEND, BAND_TONE, bandInk, gradeTone, heatLit, toneOfColor } from "../src/ui/scales";
import { BAND_COLOR } from "../src/ui/body/model";
import { DAY_COLORS } from "../src/ui/look2/parts";
import { Reveal } from "../src/ui/reveal";
import { HeatGrid } from "../src/ui/history/Heat";

test("heat cells get brighter and gain a halo with effort", () => {
  const a = heatLit(0.1), b = heatLit(1);
  const alpha = (s: string) => parseFloat(s.split(",")[3]);
  expect(alpha(b.bg)).toBeGreaterThan(alpha(a.bg));
  expect(a.glow).toBe("");
  expect(b.glow).toContain("0 0");
  expect(heatLit(NaN).bg).toBeTruthy();
});
test("muscle bands use the semantic inks, never the old olive and mustard", () => {
  expect(bandInk("optimal")).toBe(SEM.good.ink);
  expect(bandInk("high")).toBe(SEM.warn.ink);
  expect(bandInk("over")).toBe(SEM.bad.ink);
  expect(bandInk("queued")).toBe(ACCENT.ink);
  expect(Object.values(BAND_COLOR)).not.toContain("#4a9358");
  expect(Object.values(BAND_COLOR)).not.toContain("#E8C547");
  expect(BAND_LEGEND.map((l) => BAND_TONE[l.band])).toEqual(["neutral", "good", "warn", "bad"]);
});
test("the engine's hex colours are named by family", () => {
  expect(toneOfColor("#db6259")).toBe("bad");
  expect(toneOfColor("#E8C547")).toBe("warn");
  expect(toneOfColor("#4a9358")).toBe("good");
  expect(toneOfColor("#8E8E8E")).toBe("neutral");
  expect(toneOfColor(undefined)).toBe("neutral");
  expect(gradeTone(0.4)).toBe("bad"); expect(gradeTone(0.75)).toBe("warn"); expect(gradeTone(0.95)).toBe("good");
});
test("day colours are luminous tokens, eight of them", () => { expect(DAY_COLORS).toHaveLength(8); DAY_COLORS.forEach((c) => expect(c).toMatch(/^#[0-9a-f]{6}$/i)); });
test("Reveal renders its children at once", async () => {
  await render(<Reveal delay={200}><Text>hello</Text></Reveal>);
  expect(screen.getByText("hello")).toBeTruthy();
});
test("the heat grid keeps its test id and label with no sessions", async () => {
  await render(<HeatGrid state={{ sessions: [], restLog: [], skipLog: [] }} />);
  expect(screen.getByTestId("history-heat").props.accessibilityLabel).toContain("Last 18 weeks: 0 sessions");
});
