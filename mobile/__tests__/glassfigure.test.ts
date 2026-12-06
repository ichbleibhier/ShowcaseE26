/* Where the live glass's figure goes (src/ui/glass/figure.ts), against the web's CSS. */
import { elapsed, figureFor, heroBand } from "../src/ui/glass/figure";
import { live3dPlace } from "../src/ui/glass/glass.generated";

test("the bands keep the design's shape at any width (layout.js 390x440 History, 390x340 Workout)", () => {
  expect(heroBand("history", 390)).toBe(440); expect(heroBand("workout", 390)).toBe(340);
  expect(heroBand("history", 430)).toBe(Math.round(430 * 440 / 390));
});

test("History's count: about the design's 300 px for two digits, per digit so three still fit, 96 down", () => {
  const two = figureFor("history", "74", 390, 440);
  expect(two.size).toBeCloseTo(370 / 2 * 1.55);          // 286.75: the CSS's min(300px, (100vw - 20px) / 2 * 1.55)
  expect(two.y).toBe(96); expect(two.x).toBe(-10);
  expect(figureFor("history", "7", 390, 440).size).toBe(300);
  expect(figureFor("history", "174", 390, 440).size).toBeCloseTo(370 / 3 * 1.55);
});

test("no number under the glass: History's ring sits below the count's line box", () => {
  for (const w of [375, 390, 430]) {
    const h = heroBand("history", w), f = figureFor("history", "74", w, h);
    const p = live3dPlace("history", { left: 0, top: 0, width: w, height: h, bottom: h });
    expect(p.y).toBeGreaterThan(f.y + f.size * f.lh * .8);   // the centre is past the digits' bottom fifth
    expect(p.x).toBeGreaterThan(w * .8);                     // and at the right edge
  }
});

test("Workout's clock: centred, the web's size, smaller once past an hour", () => {
  const f = figureFor("workout", "18:42", 390, 340);
  expect(f.size).toBeCloseTo(390 * .375);
  expect(f.y + f.size * .86 / 2).toBeCloseTo(170 + f.size * .86 * .01);
  expect(figureFor("workout", "1:02:03", 390, 340).size).toBeCloseTo(78);
  expect(figureFor("workout", "18:42", 1000, 340).size).toBe(220);
});

const T0 = Date.UTC(2026, 11, 6, 18, 5);
test("the clock reads as the web's workoutElapsed()", () => {
  expect(elapsed(T0, T0 + 59_000)).toBe("0:59");
  expect(elapsed(T0, T0 + 61_000)).toBe("1:01");
  expect(elapsed(T0, T0 + 3_599_000)).toBe("59:59");
  expect(elapsed(T0, T0 + 3_723_000)).toBe("1:02:03");
  expect(elapsed(T0, T0 - 5_000)).toBe("0:00");
});
