/* THE PLAN READER'S CLIENT ON THE PHONE (lane PI): the request, the retries and every
   refusal, the screening rule, the file parts, and what adopting writes. The network is a
   mock: nothing is sent and no key exists. That the same answers give the web's programme
   and state is tests/specs/importparity.mjs. */
import { readFileSync } from "fs";
import { createEngine } from "@element26/core";
import {
  ImportError, adoptImport, base64Text, buildParts, callModel, filePart, phoneWords, readerFor, requestBody, retryable,
  screenVerdict, statusError, applyAllRecommended, visibleQuestions, extract, confirmWords, MAX_FILE_BYTES,
} from "../src/lib/planimport";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const NOW = Date.parse("2026-12-07T10:00:00Z");
const E = createEngine({});
const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");
const ok = (obj: any) => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] }) });
const no = (status: number, body: any) => ({ ok: false, status, headers: { get: (h: string) => (/x-e26-model/i.test(h) ? "gemini-2.5-flash" : null) }, json: async () => body });
const fast = { sleep: async () => {}, random: () => 0, now: () => NOW };
const DOC = { understood: true, planName: "Two day", days: [
  { name: "Push", exercises: [{ name: "Bench Press", sets: 4, reps: "6-8", kind: "heavy" }, { name: "Lateral Raise", sets: 3, reps: "15", kind: "iso" }] },
  { name: "Pull", exercises: [{ name: "Deadlift", sets: 3, reps: "5", kind: "heavy" }, { name: "Barbell Row", sets: 3, reps: "8", kind: "second" }] }] };

describe("the request", () => {
  test("goes to the web's proxy with the web's body, model last, and no Origin or key", async () => {
    const calls: any[] = [];
    const out = await callModel([{ text: "Here is the plan:\n\nBench 3x8" }], { system: "sys", schema: { type: "OBJECT" }, temperature: 0 },
      { ...fast, fetch: async (url, init) => { calls.push({ url, init }); return ok({ verdict: "ok" }); } });
    expect(out).toEqual({ verdict: "ok" });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(E.AI_PROXY);
    expect(calls[0].init.method).toBe("POST");
    expect(Object.keys(calls[0].init.headers)).toEqual(["Content-Type"]);
    const body = JSON.parse(calls[0].init.body);
    expect(Object.keys(body)).toEqual(["contents", "systemInstruction", "generationConfig", "model"]);
    expect(body.model).toBe(E.AI_MODEL);
    expect(body.generationConfig).toEqual({ temperature: 0, responseMimeType: "application/json", responseSchema: { type: "OBJECT" } });
    expect(requestBody([{ text: "x" }], { system: "s", schema: {} })).toContain("\"temperature\":0.15");
  });
  test("parts: pasted text first, a text file as text, a PDF or photo inline, anything else refused in the web's words", () => {
    const parts = buildParts("  Bench 3x8  ", [
      { name: "plan.csv", mimeType: "text/csv", base64: b64("day,ex\nPush,Bench – 3×8\n") },
      { name: "sheet.jpg", mimeType: "image/jpeg", base64: "AAAA" },
    ]);
    expect(parts[0]).toEqual({ text: "Here is the plan:\n\nBench 3x8" });
    expect(parts[1]).toEqual({ text: "File \"plan.csv\":\n\nday,ex\nPush,Bench – 3×8\n" });
    expect(parts[2]).toEqual({ inlineData: { mimeType: "image/jpeg", data: "AAAA" } });
    expect(() => filePart({ name: "plan.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", base64: "AA" }))
      .toThrow("Can't read plan.docx. Use a photo, a screenshot, a PDF, or plain text.");
    try { filePart({ name: "big.pdf", mimeType: "application/pdf", size: MAX_FILE_BYTES + 1, base64: "AA" }); throw new Error("no"); }
    catch (e: any) { expect(e).toBeInstanceOf(ImportError); expect(e.kind).toBe("tooLarge"); expect(e.message).toMatch(/too big to send/); }
  });
  test("base64 is read as UTF-8, a byte-order mark dropped", () => {
    expect(base64Text(b64("héllo – ✓ 🏋"))).toBe("héllo – ✓ 🏋");
    expect(base64Text(Buffer.from([0xef, 0xbb, 0xbf, 0x41]).toString("base64"))).toBe("A");
  });
});

describe("failures", () => {
  test("a dropped connection is retried four times, then offline", async () => {
    let n = 0; const notes: (string | null)[] = [];
    await expect(callModel([{ text: "x" }], { system: "s", schema: {} }, { ...fast, onRetry: (t) => notes.push(t), fetch: async () => { n++; throw new Error("net"); } }))
      .rejects.toMatchObject({ kind: "offline", message: "Couldn't reach the plan reader. Check your connection and try again." });
    expect(n).toBe(E.AI_RETRY_MAX + 1);
    expect(notes).toEqual(["Servers are busy. Attempt 2 of 5…", "Servers are busy. Attempt 3 of 5…", "Servers are busy. Attempt 4 of 5…", "Servers are busy. Attempt 5 of 5…", null]);
  });
  test("a 503 that clears is answered; a 429 is never retried", async () => {
    let n = 0;
    const r = await callModel([{ text: "x" }], { system: "s", schema: {} }, { ...fast, fetch: async () => (++n < 3 ? no(503, { error: { message: "overloaded" } }) : ok({ a: 1 })) });
    expect(r).toEqual({ a: 1 }); expect(n).toBe(3);
    n = 0;
    const seen: any[] = [];
    await expect(callModel([{ text: "x" }], { system: "s", schema: {} }, { ...fast, onError: (e) => seen.push(e), fetch: async () => { n++; return no(429, { error: { message: "Too many plan reads from this connection. Give it a minute." } }); } }))
      .rejects.toMatchObject({ kind: "rateLimit" });
    expect(n).toBe(1);
    expect(seen[0]).toEqual({ status: 429, model: "gemini-2.5-flash", said: "Too many plan reads from this connection. Give it a minute.", at: NOW });
  });
  test("each refusal has a kind and a plain sentence; the web's Program tab is the phone's Plan tab", () => {
    expect(statusError(403, { error: { message: "Origin not allowed." } }).kind).toBe("refused");
    expect(statusError(403, {}).message).toMatch(/the Plan tab/);
    expect(statusError(429, { error: { message: "per day quota" } })).toMatchObject({ kind: "quota" });
    expect(statusError(429, { error: { message: "per day quota" } }).message).toMatch(/midnight US Pacific/);
    expect(statusError(500, {})).toMatchObject({ kind: "server", message: "Our servers are having a moment (500). Try again shortly." });
    expect(statusError(413, { error: { message: "That request was too large to forward." } }).kind).toBe("tooLarge");
    expect(statusError(404, {}).message).toMatch(/probably not deployed/);
    expect(phoneWords("in the Program tab")).toBe("in the Plan tab");
    expect(retryable(429, false)).toBe(false); expect(retryable(502, false)).toBe(true); expect(retryable(400, false)).toBe(false);
  });
  test("a cut-off, empty, blocked or unparsable answer each say so", async () => {
    const run = (j: any) => callModel([{ text: "x" }], { system: "s", schema: {} }, { ...fast, fetch: async () => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => j }) });
    await expect(run({ candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [{ text: "{" }] } }] })).rejects.toMatchObject({ kind: "tooLong" });
    await expect(run({})).rejects.toMatchObject({ kind: "empty" });
    await expect(run({ promptFeedback: { blockReason: "SAFETY" } })).rejects.toMatchObject({ kind: "refused", message: "Our servers wouldn't accept that input (SAFETY)." });
    await expect(run({ candidates: [{ content: { parts: [{ text: "not json" }] } }] })).rejects.toMatchObject({ kind: "unreadable" });
  });
  test("cancelling stops it, and says cancelled rather than offline", async () => {
    const ac = new AbortController();
    const p = callModel([{ text: "x" }], { system: "s", schema: {} }, { ...fast, signal: ac.signal, fetch: async () => { ac.abort(); throw new Error("aborted"); } });
    await expect(p).rejects.toMatchObject({ kind: "cancelled" });
  });
});

describe("the flow", () => {
  test("screening: reject and hopeless block, questionable asks, ok reads", () => {
    expect(screenVerdict({ verdict: "reject" })).toBe("blocked");
    expect(screenVerdict({ verdict: "ok", isTrainingPlan: false })).toBe("blocked");
    expect(screenVerdict({ verdict: "ok", hasExercises: false, hasSetsOrReps: false })).toBe("blocked");
    expect(screenVerdict({ verdict: "questionable" })).toBe("caution");
    expect(screenVerdict({ verdict: "something else" })).toBe("caution");
    expect(screenVerdict({ verdict: "ok" })).toBe("ok");
  });
  test("reading, choose-for-me and adopting: the programme replaces the plan, history and sessions kept, one log row", async () => {
    const reader = readerFor(FX, NOW);
    const out = await extract([{ text: "plan" }], reader, { ...fast, fetch: async () => ok(DOC) });
    if (out.blocked) throw new Error("blocked");
    expect(out.result.customSplit.days.map((d) => d.name)).toEqual(["Push", "Pull"]);
    const answers: any = {};
    const shown = visibleQuestions(out.questions, answers).length;
    expect(shown).toBeGreaterThan(0);
    expect(applyAllRecommended(reader, out.questions, answers)).toBeGreaterThanOrEqual(shown);
    expect(visibleQuestions(out.questions, answers).every((q) => answers[q.id] != null)).toBe(true);
    expect(confirmWords(out.result).body).toMatch(/^Your programme becomes Two day, 2 training days a cycle\./);
    const before = JSON.stringify(FX);
    const { state, lines } = adoptImport(FX, out.result, answers.goal, NOW) as any;
    expect(JSON.stringify(FX)).toBe(before);
    expect(state.sessions.length).toBe(FX.sessions.length);
    expect(Object.keys(state.program).filter((k) => k !== "finisher")).toEqual(["day1", "day2"]);
    expect(state.customSplit.days.map((d: any) => d.name)).toEqual(["Push", "Pull"]);
    expect(state.pointer).toBe(0); expect(state.cycleStart).toBe(NOW);
    expect(state.importSrc.doc.planName).toBe("Two day");
    const row = state.planLog[state.planLog.length - 1];
    expect(row).toMatchObject({ kind: "programme", name: "Two day", at: NOW, note: "Logged workouts were not affected." });
    expect(lines[1]).toBe("Rotation is now Push → Pull");
  });
  test("a document the reading cannot use is blocked with its reason", async () => {
    const out = await extract([{ text: "x" }], readerFor(FX, NOW), { ...fast, fetch: async () => ok({ understood: false, problem: "A shopping list.", days: [] }) });
    expect(out).toEqual({ blocked: true, summary: "A shopping list." });
  });
});
