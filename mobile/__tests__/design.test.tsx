/* Design pass (lane L8): the shared tokens exist, are on their scales, and the screens use them. */
import * as fs from "fs";
import * as path from "path";
import { FS, GUTTER, NUM, R, SP } from "../src/ui/tokens";
import { T } from "../src/ui/theme";

const SRC = path.join(__dirname, "..", "src");
function files(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(path.join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(dir, e.name)] : []);
}
const screens = files(SRC).filter((f) => !/[\\/](glass|finish)[\\/]|tokens\.ts$|theme\.ts$|kit\.tsx$/.test(f));

describe("design tokens", () => {
  it("spacing is the 4-point scale and the gutter is on it", () => {
    for (const v of Object.values(SP)) expect(v % 4).toBe(0);
    expect(Object.values(SP)).toContain(GUTTER);
  });
  it("radii: controls and cards share the web's 12, chips are pills", () => {
    expect(R.control).toBe(12);
    expect(R.card).toBe(12);
    expect(R.pill).toBeGreaterThanOrEqual(999);
  });
  it("body text has tabular figures so numbers line up", () => {
    for (const t of [T.hero, T.h2, T.body, T.small]) expect((t as any).fontVariant).toEqual(NUM.fontVariant);
    expect(T.body.fontSize).toBe(FS.body);
  });
  it("screens take spacing, radii and type sizes from the tokens, not one-off numbers", () => {
    const bad: string[] = [];
    for (const f of screens) {
      const src = fs.readFileSync(f, "utf8");
      src.split("\n").forEach((line, i) => {
        if (/\b(?:(?:padding|margin)(?:Top|Bottom|Left|Right|Horizontal|Vertical)?|gap): ?(?:5|6|10|14)\b(?![.\d])/.test(line)) bad.push(`${path.relative(SRC, f)}:${i + 1} off-scale spacing`);
        if (/borderRadius: ?(?:22|25|18|16)\b/.test(line)) bad.push(`${path.relative(SRC, f)}:${i + 1} one-off radius`);
      });
    }
    expect(bad).toEqual([]);
  });
});
