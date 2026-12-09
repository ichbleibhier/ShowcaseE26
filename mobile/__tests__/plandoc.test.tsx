/* THE PLAN AS A DOCUMENT (lane FG): the web's downloadPlanDoc on the phone. The document is the engine's
   buildPlanHTML with a byte-order mark and a .doc name, handed to the share sheet as the backup file is. */
import { readFileSync } from "fs";
import { createEngine } from "@element26/core";
import { planDocFile } from "../src/ui/plan/planDoc";
import { shareFile } from "../src/ui/data/files";

const mockFiles = new Map<string, string>();
const mockShared: { uri: string; opts: any }[] = [];
jest.mock("expo-file-system", () => {
  class File {
    uri: string;
    constructor(...parts: any[]) { this.uri = parts.map((p) => (typeof p === "string" ? p : p.uri)).join("/"); }
    get exists() { return mockFiles.has(this.uri); }
    create() { mockFiles.set(this.uri, ""); }
    delete() { mockFiles.delete(this.uri); }
    async write(t: string) { mockFiles.set(this.uri, t); }
  }
  return { File, Paths: { cache: { uri: "file:///cache" } } };
});
jest.mock("expo-sharing", () => ({ isAvailableAsync: jest.fn(async () => true), shareAsync: jest.fn(async (uri: string, opts: any) => { mockShared.push({ uri, opts }); }) }));
jest.mock("expo-document-picker", () => ({ getDocumentAsync: jest.fn() }));

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const NOW = new Date(2026, 11, 9, 12, 0).getTime();

test("the web's document, named and typed as the web saves it", () => {
  const f = planDocFile(FX, "Sam Lee", NOW);
  expect(f.name).toBe("training-programme-sam-lee-2026-12-09.doc");
  expect(f.mime).toBe("application/msword");
  expect(f.text.charCodeAt(0)).toBe(0xfeff);
  const e = createEngine({ profileName: () => "Sam Lee" }, { nowMs: () => NOW }); e.setState(JSON.parse(JSON.stringify(FX)));
  expect(f.text.slice(1)).toBe(e.buildPlanHTML());
  expect(f.text).toMatch(/<html/i);
  expect(f.text).toContain("<title>Training Programme, Sam Lee</title>");
  const firstLift = (Object.values(FX.program) as any[]).find((d) => Array.isArray(d) && d.length)[0].name;
  expect(f.text).toContain(firstLift.replace(/&/g, "&amp;"));
  expect(planDocFile(FX, null, NOW).name).toBe("training-programme-me-2026-12-09.doc");
});
test("it goes to the share sheet", async () => {
  const f = planDocFile(FX, "Sam", NOW);
  expect(await shareFile(f)).toBe("shared");
  expect(mockShared[0].uri).toBe("file:///cache/" + f.name);
  expect(mockShared[0].opts).toEqual(expect.objectContaining({ mimeType: "application/msword", UTI: "com.microsoft.word.doc" }));
  expect(mockFiles.get("file:///cache/" + f.name)).toBe(f.text);
});
test("the Plan tab has the entry", () => {
  const src = readFileSync(__dirname + "/../src/app/(tabs)/plan.tsx", "utf8");
  expect(src).toMatch(/testID="plan-doc"/);
  expect(src).toMatch(/shareFile\(planDocFile\(state/);
});
