/* THE PLAN READER ON THE PHONE (lane PI, owner decision 8).

   The web's importer (index.html "THE IMPORTER, SCREEN BY SCREEN") in three layers:
   * what the model is asked, and how its answer becomes a programme, is the web's own code
     through the engine: the prompts, schemas, aiPlanToProgram, aiBuildQuestions,
     aiSnapName, aiApplyPrefs (tools/native/extract-engine.mjs);
   * this file is the transport and the flow around it, written to do exactly what index.html
     aiBuildParts, aiFilePart, aiCall, aiRun, aiExtractNow, aiResolveNames,
     aiApplyNameFixes, aiUseAllRecommended and aiUsePlan do. Those are tied to the web's DOM
     (FileReader, the screen state AI_IMP, askConfirm), so they cannot be extracted as they
     are; tests/specs/importparity.mjs runs this file against the real web page with the same
     model answers and requires the same requests, the same programme and the same state;
   * the screens are ui/plan/import/ImportPlanSheet.tsx.

   Nothing here touches React Native: the sheet reads a picked file and hands its bytes in
   (PickedFile), and the network is a parameter (fetch), so tests and the parity spec run it
   in Node with the network mocked.

   The request goes to the same proxy the web uses (engine.AI_PROXY) with the same body. No
   key is in the app: the proxy holds it. The phone sends no Origin header (a native app has
   none); see handoff/lanes/PI.md for the proxy change that lets it through. */
import { createEngine, type Engine, type ImportQuestion, type ImportResult, type State } from "@element26/core";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

export type Part = { text: string } | { inlineData: { mimeType: string; data: string } };
/* A file the sheet picked and read: its name, its type and its bytes as base64. */
export interface PickedFile { name: string; mimeType: string; size?: number; base64: string }
export interface CallSpec { system: string; schema: Any; temperature?: number }

/* What went wrong, as a kind the sheet can act on, and the sentence it shows. */
export type ImportErrorKind =
  | "offline"      // no connection, or the proxy could not be reached
  | "rateLimit"    // the proxy's own per-address limit
  | "quota"        // the model provider's allowance is used up
  | "refused"      // the proxy refused: not switched on, not allowed, misconfigured
  | "server"       // a 5xx after the retries
  | "tooLarge"     // a file or request over the limit
  | "tooLong"      // the answer was cut off (MAX_TOKENS)
  | "unreadable"   // a file we cannot read, or an answer we cannot parse
  | "empty"        // nothing came back
  | "cancelled";   // the person stopped it
export class ImportError extends Error {
  kind: ImportErrorKind;
  constructor(kind: ImportErrorKind, message: string) { super(message); this.kind = kind; this.name = "ImportError"; }
}
/* index.html AI_LAST_ERR: the status, the model that answered and what the server said,
   printed small under the friendly sentence. */
export interface LastError { status: number; model: string | null; said: string | null; at: number }

/* The engine's shared, state-free answers (prompts, schemas, constants). */
let PURE: Engine | null = null;
const pure = (): Engine => (PURE = PURE || createEngine({}));
export const importSteps = (): Array<{ k: string; s: string }> => pure().AI_STEPS;
export const proxyUrl = (): string => String(pure().AI_PROXY).trim();

/* The web says "the Program tab"; on the phone the tab is called plan. The only change
   made to the web's sentences (tests/specs/importparity.mjs compares them with it undone). */
export const phoneWords = (s: string): string => s.replace(/the Program tab/g, "the Plan tab");

/* ---------- the parts of the request (index.html aiBuildParts, aiFilePart) ---------- */
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
/* base64 to a string, read as UTF-8 (FileReader.readAsText's default). */
export function base64Text(b64: string): string {
  const clean = String(b64 || "").replace(/[^A-Za-z0-9+/]/g, "");
  const bytes: number[] = [];
  for (let i = 0; i + 1 < clean.length; i += 4) {
    const n = [0, 1, 2, 3].map((k) => (i + k < clean.length ? B64.indexOf(clean[i + k]) : -1));
    bytes.push((n[0] << 2) | (n[1] >> 4));
    if (n[2] >= 0) bytes.push(((n[1] & 15) << 4) | (n[2] >> 2));
    if (n[3] >= 0) bytes.push(((n[2] & 3) << 6) | n[3]);
  }
  let out = "";
  for (let i = 0; i < bytes.length;) {
    const b = bytes[i];
    let cp: number, len: number;
    if (b < 0x80) { cp = b; len = 1; }
    else if (b >= 0xc0 && b < 0xe0) { cp = b & 0x1f; len = 2; }
    else if (b >= 0xe0 && b < 0xf0) { cp = b & 0x0f; len = 3; }
    else if (b >= 0xf0 && b < 0xf8) { cp = b & 0x07; len = 4; }
    else { out += "�"; i++; continue; }
    let ok = i + len <= bytes.length;
    for (let k = 1; ok && k < len; k++) { const c = bytes[i + k]; if ((c & 0xc0) !== 0x80) ok = false; else cp = (cp << 6) | (c & 0x3f); }
    if (!ok) { out += "�"; i++; continue; }
    out += String.fromCodePoint(cp);
    i += len;
  }
  return out.charCodeAt(0) === 0xfeff ? out.slice(1) : out;
}
/* The largest file the phone sends. The proxy takes 14 MB of request, and base64 makes a
   file about a third bigger, so 10 MB of file is the most that always fits. */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_BODY_CHARS = 14 * 1024 * 1024;
export const tooLargeMessage = (name: string) =>
  `${name} is too big to send. Keep it under 10 MB: a PDF of just the plan pages, or a photo of the sheet.`;

export function isTextFile(name: string, mime: string): boolean {
  return /^text\//.test(mime) || /json|csv|markdown/.test(mime) || /\.(txt|md|csv|json|tsv)$/i.test(name);
}
/* index.html aiFilePart: text-ish files go in as text, a photo or a PDF as inline data,
   anything else is refused with the web's sentence. */
export function filePart(f: PickedFile): Part {
  const name = f.name || "file";
  const mime = f.mimeType || "";
  if (isTextFile(name, mime)) return { text: "File \"" + name + "\":\n\n" + base64Text(f.base64).slice(0, 120000) };
  if (!/^image\/(png|jpeg|jpg|webp|heic|heif)$|^application\/pdf$/.test(mime))
    throw new ImportError("unreadable", "Can't read " + name + ". Use a photo, a screenshot, a PDF, or plain text.");
  const size = f.size != null ? f.size : Math.floor(String(f.base64 || "").length * 3 / 4);
  if (size > MAX_FILE_BYTES) throw new ImportError("tooLarge", tooLargeMessage(name));
  return { inlineData: { mimeType: mime, data: f.base64 } };
}
export function buildParts(text: string, files: PickedFile[]): Part[] {
  const parts: Part[] = [];
  const t = String(text || "").trim();
  if (t) parts.push({ text: "Here is the plan:\n\n" + t.slice(0, 120000) });
  for (const f of files || []) parts.push(filePart(f));
  return parts;
}

/* ---------- one call to the model (index.html aiCall, through the proxy) ---------- */
/* The body exactly as the web builds it, model last (the proxy takes it off). */
export function requestBody(parts: Part[], spec: CallSpec): string {
  const body: Any = {
    contents: [{ role: "user", parts }],
    systemInstruction: { parts: [{ text: spec.system }] },
    generationConfig: { temperature: spec.temperature == null ? 0.15 : spec.temperature,
      responseMimeType: "application/json", responseSchema: spec.schema },
  };
  body.model = pure().AI_MODEL;
  return JSON.stringify(body);
}
/* index.html aiRetryable: a dropped connection and a 5xx are retried; a 429 never is. */
export function retryable(status: number | null, threw: boolean): boolean {
  if (threw || status == null) return true;
  if (status === 429) return false;
  return status >= 500;
}
type FetchLike = (url: string, init: Any) => Promise<Any>;
export interface CallOpts {
  fetch?: FetchLike;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
  now?: () => number;
  /* "Servers are busy. Attempt 3 of 5…" while retrying, null when done */
  onRetry?: (note: string | null) => void;
  signal?: AbortSignal;
  /* the raw failure, for the small line under the error */
  onError?: (e: LastError) => void;
}
const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export async function callModel(parts: Part[], spec: CallSpec, opts: CallOpts = {}): Promise<Any> {
  const doFetch: FetchLike = opts.fetch || ((u, i) => (globalThis as Any).fetch(u, i));
  const sleep = opts.sleep || defaultSleep;
  const random = opts.random || Math.random;
  const E = pure();
  const url = proxyUrl();
  if (!url) throw new ImportError("refused", "The plan reader isn't switched on for this copy of the app.");
  const body = requestBody(parts, spec);
  if (body.length > MAX_BODY_CHARS) throw new ImportError("tooLarge", "That's too much to send in one go. Send the plan pages only, or a smaller photo.");
  const headers = { "Content-Type": "application/json" };
  const aborted = () => !!(opts.signal && opts.signal.aborted);
  let res: Any = null, threw = false, errBody: Any = null;
  for (let attempt = 0; attempt <= E.AI_RETRY_MAX; attempt++) {
    threw = false; errBody = null;
    try {
      res = await doFetch(url, { method: "POST", headers, body, signal: opts.signal });
    } catch (e) {
      threw = true;
    }
    if (aborted()) throw new ImportError("cancelled", "Stopped.");
    if (!threw && !res.ok) { try { errBody = await res.json(); } catch (e) { errBody = null; } }
    if (!retryable(threw ? null : res.status, threw)) break;
    if (attempt === E.AI_RETRY_MAX) break;
    opts.onRetry?.("Servers are busy. Attempt " + (attempt + 2) + " of " + (E.AI_RETRY_MAX + 1) + "…");
    const base = E.AI_RETRY_DELAYS[attempt] || E.AI_RETRY_DELAYS[E.AI_RETRY_DELAYS.length - 1];
    await sleep(base + random() * 400);
    if (aborted()) throw new ImportError("cancelled", "Stopped.");
  }
  opts.onRetry?.(null);
  if (threw) throw new ImportError("offline", "Couldn't reach the plan reader. Check your connection and try again.");
  let j: Any = {};
  if (res.ok) { try { j = await res.json(); } catch (e) { /* the empty answer below */ } }
  else j = errBody || {};
  if (!res.ok) {
    let model: string | null = null;
    try { model = res.headers && typeof res.headers.get === "function" ? res.headers.get("X-E26-Model") : null; } catch (e) { model = null; }
    opts.onError?.({ status: res.status, model, said: (j.error && j.error.message) || null, at: opts.now ? opts.now() : Date.now() });
    throw statusError(res.status, j);
  }
  const cand = (j.candidates || [])[0];
  if (!cand) {
    const b = j.promptFeedback && j.promptFeedback.blockReason;
    throw new ImportError(b ? "refused" : "empty", b ? "Our servers wouldn't accept that input (" + b + ")." : "Our servers sent back an empty answer.");
  }
  if (cand.finishReason === "MAX_TOKENS")
    throw new ImportError("tooLong", "That plan was too long to read in one go. Import a few days at a time.");
  const text = (((cand.content || {}).parts) || []).map((p: Any) => p.text || "").join("");
  if (!text.trim()) throw new ImportError("empty", "Our servers sent back an empty answer.");
  try { return JSON.parse(text); }
  catch (e) { throw new ImportError("unreadable", "Our servers sent back something unreadable. Try again."); }
}
/* A refusal, in the web's words (index.html aiCall), "Program tab" said as the phone's. */
export function statusError(status: number, j: Any): ImportError {
  const E = pure();
  const msg = (j && j.error && j.error.message) || ("HTTP " + status);
  const err = (kind: ImportErrorKind, s: string) => new ImportError(kind, phoneWords(s));
  if (status === 401)
    return err("refused", "The plan reader isn't switched on for this copy of the app, because no key reached our servers. We need to fix that on our side.");
  if ((status === 400 && /api key/i.test(msg)) || status === 403)
    return err("refused", "The plan reader isn't working right now. The problem is on our side. Try again later, or enter your programme by hand in the Program tab in the meantime.");
  if (status === 404) {
    const reached = /HTTP 404/.test(msg);
    return err("refused", reached
      ? "The plan reader's address isn't answering (404, no detail). The proxy is probably not deployed. That's ours to fix."
      : "The plan reader is misconfigured. Our servers said: " + msg + " (asked for \"" + E.AI_MODEL + "\"). That's ours to fix.");
  }
  if (status === 429) {
    if (E.aiOwnRateLimit(j))
      return err("rateLimit", "That's too many import attempts from this connection in the last minute. Wait a full minute without tapping import, then try once. Every attempt counts against the same window, so trying repeatedly keeps it locked.");
    const daily = /per ?day|perday|daily/i.test(String(msg));
    return err("quota", daily
      ? "The plan reader has used up its allowance with our model provider for today. It resets at midnight US Pacific time. Trying again before then will keep failing, and each try uses more of tomorrow's. That's ours to fix, not yours: in the meantime your programme can be entered by hand in the Program tab."
      : "The plan reader is over its limit with our model provider right now. We need to fix that on our side, and trying again won't clear it. You can enter your programme by hand in the Program tab in the meantime.");
  }
  if (status >= 500) return err("server", "Our servers are having a moment (" + status + "). Try again shortly.");
  /* the phone's one addition: the proxy's 413 in plain words (the web shows the proxy's own) */
  if (status === 413) return err("tooLarge", "That's too much to send in one go. Send the plan pages only, or a smaller photo.");
  return err("refused", msg);
}

/* ---------- stage 1: screening (index.html aiRun) ---------- */
export type Verdict = "ok" | "caution" | "blocked";
export function screenVerdict(check: Any): Verdict {
  const c = check || {};
  const verdict = ["ok", "questionable", "reject"].indexOf(c.verdict) > -1 ? c.verdict : "questionable";
  const hopeless = c.readable === false || c.isTrainingPlan === false || (c.hasExercises === false && c.hasSetsOrReps === false);
  if (verdict === "reject" || hopeless) return "blocked";
  if (verdict === "questionable") return "caution";
  return "ok";
}
export async function screen(parts: Part[], opts: CallOpts = {}): Promise<{ check: Any; verdict: Verdict }> {
  const check = (await callModel(parts, { system: pure().aiCheckPrompt(), schema: pure().AI_CHECK_SCHEMA, temperature: 0 }, opts)) || {};
  return { check, verdict: screenVerdict(check) };
}

/* ---------- the reading, on a copy of the person's state ---------- */
/* aiPlanToProgram and aiBuildQuestions read the state (the profile's level, the units), so
   they run on an engine holding a copy of it, on a fixed clock. The copy is never saved. */
export interface Reader { engine: Engine; state: Any }
export function readerFor(state: State, now: number): Reader {
  const copy: Any = clone(state || {});
  if (!Array.isArray(copy.sessions)) copy.sessions = [];
  const engine = createEngine({}, { nowMs: () => now });
  engine.setState(copy);
  return { engine, state: copy };
}
export type ReadOutcome =
  | { blocked: true; summary: string }
  | { blocked: false; doc: Any; result: ImportResult; questions: ImportQuestion[] };
/* index.html aiExtractNow: read the plan; a document the model says it could not read is
   blocked with its reason; otherwise the programme is built once with no answers and the
   questions are generated from it. */
export async function extract(parts: Part[], reader: Reader, opts: CallOpts = {}): Promise<ReadOutcome> {
  const E = reader.engine;
  const doc = await callModel(parts, { system: E.aiSystemPrompt(), schema: E.AI_PLAN_SCHEMA, temperature: 0.1 }, opts);
  if (doc && doc.understood === false)
    return { blocked: true, summary: E.aiTrim(doc.problem, 200) || "That didn't read as a training plan." };
  const d = doc || {};
  const result = buildResult(reader, d, {}, {});
  return { blocked: false, doc: d, result, questions: E.aiBuildQuestions(d, result) };
}
/* index.html aiBuildResult: the programme from the document and the answers, with the names
   the matching pass found put back on. Throws the web's sentence if there are no days. */
export function buildResult(reader: Reader, doc: Any, answers: Record<string, Any>, nameFix: Record<string, string>): ImportResult {
  const r = reader.engine.aiPlanToProgram(doc || {}, answers || {});
  applyNameFixes(reader, r, nameFix);
  return r;
}
/* index.html aiApplyNameFixes */
export function applyNameFixes(reader: Reader, r: ImportResult, nameFix: Record<string, string>) {
  if (!r || !nameFix) return;
  (r.matches || []).forEach((rec: Any) => {
    const hit = nameFix[reader.engine.canonEx(rec.given || "")];
    if (!hit) return;
    const ex = (r.program[rec.dayId] || [])[rec.idx];
    if (!ex) return;
    ex.name = hit;
    rec.name = hit;
    rec.matched = true;
    rec.auto = true;
  });
}
/* index.html aiResolveNames: names the database did not know go back to the model in one
   small call; a sure match onto a real entry is kept, anything else keeps the document's
   name. Silent by design: a failure here changes nothing. Returns the fixes found. */
export async function resolveNames(reader: Reader, r: ImportResult, opts: CallOpts = {}): Promise<Record<string, string>> {
  const E = reader.engine;
  const open = (r && r.matches || []).filter((x: Any) => !x.matched && x.given);
  if (!open.length) return {};
  let data: Any = null;
  try {
    data = await callModel([{ text: "Names to match:\n" + open.map((x: Any) => "- " + x.given).join("\n") }],
      { system: E.aiMatchPrompt(), schema: E.AI_MATCH_SCHEMA, temperature: 0 }, opts);
  } catch (e) {
    if (e instanceof ImportError && e.kind === "cancelled") throw e;
    return {};
  }
  const byGiven: Record<string, string> = {};
  ((data && data.matches) || []).forEach((m: Any) => {
    if (!m || !m.given) return;
    const hit = E.aiCleanName(m.match);
    if (!hit || m.sure === false) return;
    if (!E.aiKnownName(hit)) return;
    byGiven[E.canonEx(E.aiCleanName(m.given))] = E.aiSnapName(hit);
  });
  applyNameFixes(reader, r, byGiven);
  return byGiven;
}

/* ---------- the questions (index.html aiVisibleQuestions, aiAnswered, aiUseAllRecommended) ---------- */
export function visibleQuestions(qs: ImportQuestion[], answers: Record<string, Any>): ImportQuestion[] {
  return (qs || []).filter((q) => !q.when || q.when(answers || {}));
}
export function answered(reader: Reader, q: ImportQuestion, answers: Record<string, Any>): boolean {
  const v = (answers || {})[q.id];
  return q.type === "number" ? reader.engine.aiQNum(v, null) != null : !!v;
}
/* "I don't know. Choose for me": the recommendation for every question still open,
   repeated while answering reveals more (the bar weight after "the bar is included").
   Fills `answers` in place; returns how many it filled. */
export function applyAllRecommended(reader: Reader, qs: ImportQuestion[], answers: Record<string, Any>): number {
  let filled = 0;
  for (let pass = 0; pass < 8; pass++) {
    let added = 0;
    visibleQuestions(qs, answers).forEach((q) => {
      if (answered(reader, q, answers)) return;
      const v = q.type === "number"
        ? (q.def != null ? q.def : (q.picks || [])[0])
        : (q.rec && q.rec.v != null ? q.rec.v : (q.options && q.options[0] && q.options[0].v));
      if (v == null) return;
      answers[q.id] = v;
      added++; filled++;
    });
    if (!added) break;
  }
  return filled;
}

/* ---------- adopting it (index.html aiUsePlan, after "Add the plan") ---------- */
/* The web's confirmation, said before the plan is added. */
export function confirmWords(r: ImportResult): { title: string; body: string; yes: string; no: string } {
  const n = r.customSplit.days.length;
  return {
    title: "Add this plan?",
    body: `Your programme becomes ${r.customSplit.name}, ${n} training day${n === 1 ? "" : "s"} a cycle. Every workout you have already logged is kept exactly as it is. This only changes what you are asked to do from here on. The cycle restarts at day one.`,
    yes: "Add the plan", no: "Keep my current plan",
  };
}
/* State in, new state out (the input is not touched). Everything index.html aiUsePlan writes
   once the plan is confirmed, in its order: the programme (your finisher kept), the split,
   the preferences the questions settled, the goal, the level and weeks of training, sex and
   today's bodyweight where answered, the document's rules (importMeta) and the document
   itself (importSrc), the cycle restarted, and one row in the plan history. Saving and
   syncing are the caller's (AppState.replaceState). */
export function adoptImport(state: State, result: ImportResult, goal: string | null | undefined, now: number): { state: State; lines: string[] } {
  const S: Any = clone(state || {});
  if (!Array.isArray(S.sessions)) S.sessions = [];
  const r: Any = clone(result);
  const E = createEngine({}, { nowMs: () => now });
  E.setState(S);
  const oldFin = Array.isArray(S.program && S.program.finisher) ? S.program.finisher : [];
  S.program = Object.assign({}, r.program, { finisher: oldFin });
  if (r.customSplit) { S.customSplit = r.customSplit; S.splitId = null; }
  else if (r.splitId) { S.splitId = r.splitId; S.customSplit = null; }
  E.aiApplyPrefs(r.prefs);
  if (goal) S.setup = Object.assign({ name: "Me", level: S.experience || "beginner", gear: "full" }, S.setup || {}, { goal });
  const sAns = r.answers || {};
  if (sAns.level) {
    S.setup = Object.assign({ name: "Me", goal: "muscle", gear: "full" }, S.setup || {}, { level: sAns.level });
    S.experience = sAns.level;
    E.notePriorWeeks(E.levelToWeeks(sAns.level));
  }
  if (sAns.sex === "m" || sAns.sex === "f") S.sex = sAns.sex;
  const sBw = parseFloat(sAns.bodyweight);
  if (sBw > 0) {
    if (!S.checkins) S.checkins = {};
    const day = E.todayStr();
    const rec0 = (S.checkins[day] = S.checkins[day] || {});
    if (!rec0.weight) rec0.weight = String(Math.round(sBw * 10) / 10);
  }
  S.importMeta = r.meta || null;
  try {
    const src = JSON.stringify({ doc: r.doc || null, answers: r.answers || null, at: now });
    S.importSrc = src.length <= 400000 ? JSON.parse(src) : null;
  } catch (e) { S.importSrc = null; }
  E.applySplit();
  E.invalidateTableOrigin();
  E.invalidateMultiDay();
  S.pointer = 0; S.cycleDone = []; S.cycleStart = now; S.restDays = []; S.cycleManual = true;
  const DAYS: string[] = E.currentSplit().days.map((d: Any) => d.id);
  const lines = ["Plan imported: " + r.customSplit.name, "Rotation is now " + DAYS.map((d) => E.dayName(d)).join(" → ")];
  if (r.meta && (r.meta.deloadWeeks || []).length) lines.push("Deload weeks kept from your document, and run on the weeks it names");
  if (r.meta && r.meta.wave === "531") lines.push("5/3/1 waves run off a training max per lift");
  const nWeeks = DAYS.reduce((t, wid) => t + (S.program[wid] || []).filter((e: Any) => e && Array.isArray(e.weeks) && e.weeks.length).length, 0);
  if (nWeeks) lines.push(nWeeks + " movement" + (nWeeks === 1 ? "" : "s") + " carry your plan's own week-by-week numbers");
  if (r.meta && (r.meta.progression || []).length) lines.push("Progression rules kept from your document");
  E.logPlanChange("programme", null, r.customSplit.name, lines, { note: "Logged workouts were not affected." });
  return { state: E.getState(), lines };
}
