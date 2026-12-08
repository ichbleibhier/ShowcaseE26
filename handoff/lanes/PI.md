# Lane PI: AI plan import on the phone (branch claude/native-import)

Status: done and pushed. Owner decision #8, the AI half. **Nothing was deployed.** One owner approval is needed before the phone can actually read a plan (the Worker change below).

## OWNER MUST APPROVE: the plan-reader Worker change (not deployed)
**The phone cannot call the plan reader today.** `proxy/gemini-worker.js` refuses any request whose Origin is not on its list, and an empty Origin is refused too. A native app sends no Origin (and by `docs/native/SERVER-SECURITY.md` the app must not pretend to be the website). So every phone import against the live Worker fails with the friendly "The plan reader isn't working right now. The problem is on our side…" (HTTP 403 "Origin not allowed." in the small line under it).

The prepared change (one condition, `proxy/gemini-worker.js`):
```js
- if (!allowed) {
+ if (origin && !allowed) {
      return fail(403, "Origin not allowed.", "");
```
* A request with **no Origin** (the phone) is let through. Any **browser page on another site** still arrives with its own Origin and is still refused, so the wall against copies of the web app stands.
* Why this opens nothing to scripts: Origin is a plain header; a script could always get in by typing the website's Origin. Refusing an empty one only kept the phone out. This is the same rule the account Worker adopted (decision N-03 / SERVER-SECURITY item 2).
* What still bounds a script, unchanged and still on the phone's path: the per-address rate limit (`PLAN_LIMIT`), the 14 MB body cap, the model allowlist, POST only. Cost exposure is the same as today (a script could already forge the Origin). The free-tier quota is shared by everyone, as today.
* Tested: `tests/specs/planreaderworker.mjs` (new, no network, no key, Google stubbed): 17 checks pass. Run against the deployed version of the file, the "no Origin is let through" checks fail (403), so the spec can fail.
* To deploy after a yes: `cd proxy && npx wrangler deploy -c <the gemini worker's wrangler config>` (see proxy/README.md). Nothing else changes.
* Not mine to edit, for the lead: `proxy/README.md` still says the Worker refuses anything not from a listed origin; one sentence should add "a request with no Origin (the phone app) is let through".

## Other things the owner / lead should know
* **App Store privacy answers.** The phone now sends a document the person picks (a plan PDF, photo or text) to a third-party AI service (Google's model through our proxy). `store/app-privacy-answers.md` and the privacy manifest in `app.json` are not my files; the lead should check whether "User Content → Other User Content" needs a note that it is processed by a third party when the person imports a plan. No name, account ID or workout data is sent; only the document and the fixed prompts.
* **Revert.** The web's import writes a `programme` row to the plan history without an undo photograph (index.html aiUsePlan: `logPlanChange("programme", null, name, lines, {note})`), so it cannot be put back from the history; the phone does exactly the same (parity requires it). If the owner wants an imported plan to be revertable, that is a web change first: give that row `before: {program, customSplit, splitId}` and teach `planRevert` to restore it.
* **Not extracted, so repeated (with parity):** index.html `aiBuildParts`, `aiFilePart`, `aiCall`, `aiRun`, `aiExtractNow`, `aiResolveNames`, `aiApplyNameFixes`, `aiUseAllRecommended`, `aiUsePlan` are bound to the web page (FileReader, fetch, setTimeout, the screen state `AI_IMP`, askConfirm, closeAIImport), so they cannot go into the engine. `mobile/src/lib/planimport.ts` repeats them line for line and `tests/specs/importparity.mjs` proves the result is identical. **The refactor that would let the engine carry the adoption itself** (for the lead to apply in index.html, then add `aiAdoptResult` to ROOTS and have `adoptImport` call it): split `aiUsePlan` after the confirm into
  ```js
  function aiAdoptResult(r, goal){ /* from `const oldFin = ...` through the logPlanChange(...) call, unchanged */ }
  async function aiUsePlan(){ ...confirm...; if(!ok) return; aiAdoptResult(r, goal); save(); queueSync(); closeAIImport(); TAB = "program"; render(); toast(...); }
  ```
  and likewise `aiUseAllRecommended(a)` / `aiApplyNameFixes(a)` taking the flow object instead of reading `AI_IMP`.
* **The one wording change** from the web's error sentences: "the Program tab" is said "the Plan tab" (the phone's tab). One message is the phone's own: the proxy's 413 in plain words, plus "too big to send" (over 10 MB) and "You're offline, so nothing was sent" checked before sending.
* **The notice** (shown on its own page after choosing and before anything is sent; nothing leaves the phone until "Send it to be read"):
  1. "To read your plan, Element 26 sends it to an AI service: the file you picked or the text you pasted, and nothing else. Not your name, your account or your workouts."
  2. "The service reads it and sends back the sessions and exercises it found. You see all of it, and nothing changes in your plan until you add it."
  3. "Rather not? You can type your plan in by hand in the Plan tab."

## For the lead: wiring it in (plan.tsx is yours)
```tsx
import { ImportPlanSheet } from "../../ui/plan/import";
const [importing, setImporting] = useState(false);
<Button kind="secondary" testID="plan-import" title="Import a plan" onPress={() => setImporting(true)} />
<ImportPlanSheet visible={importing} onClose={() => setImporting(false)} onAdopted={(name) => say("Plan added: " + name)} />
```
It reads and writes through `useApp()` (`state`, `replaceState`): no new AppState API was needed. Adopting is one `replaceState`, so it saves and syncs like any plan change.

## What I built (files)
* `tools/native/extract-engine.mjs`: new ROOTS (aiCheckPrompt, aiSystemPrompt, aiMatchPrompt, aiOwnRateLimit, aiPlanToProgram, aiBuildQuestions, aiQNum, aiCleanName, aiKnownName, aiSnapName, canonEx, aiApplyPrefs, adoptImportedPlan, notePriorWeeks, levelToWeeks, invalidateTableOrigin, invalidateMultiDay, applySplit, todayStr, dayName) and a new **CONSTANTS** list for `const` values the host reads (AI_PROXY, AI_MODEL, AI_CHECK_SCHEMA, AI_PLAN_SCHEMA, AI_MATCH_SCHEMA, AI_STEPS, AI_RETRY_MAX, AI_RETRY_DELAYS); the generator refuses a CONSTANTS name that is not a top-level `const`. ROOTS stay functions-only (packages/core/test/engine.test.ts checks that).
* `packages/core/src/engine.generated.js` (regenerated, 1107 names), `engine.ts` (types: `ImportResult`, `ImportQuestion`), `index.ts` (exports them).
* `mobile/src/lib/planimport.ts`: parts, request, retries, errors (kinds offline / rateLimit / quota / refused / server / tooLarge / tooLong / unreadable / empty / cancelled), screening, reading, name matching, questions, "Choose for me", the confirmation words, `adoptImport`. No React Native in it.
* `mobile/src/ui/plan/import/ImportPlanSheet.tsx`, `pickfile.ts`, `index.ts`: the sheet. Stages pick → notice → reading → (caution | blocked) → questions → review → add. Editorial: `E`/`ETYPE`, display word per stage ("import.", "sending.", "reading.", "unclear.", "stopped.", "settings.", "ready."), hairline rows, one cream `PrimaryButton` per stage, green only on finished reading steps (`DoneCheck`). Cancel aborts the request.
* `mobile/package.json` + lock: `expo-document-picker ~58.0.5` (via `npx expo install`). Files are read with React Native's built-in fetch + FileReader; no other package.
* `proxy/gemini-worker.js` (above, NOT deployed), `tests/specs/planreaderworker.mjs`, `tests/specs/importparity.mjs`, both listed in `tests/run.js`.
* Tests: `mobile/__tests__/planimport.test.ts` (11), `mobile/__tests__/planimport-sheet.test.tsx` (8).

## How I checked (real output)
* `cd mobile && npx jest`: **59 suites, 461 tests pass** (19 of them new in this lane; I did not run the suite before starting). One full run showed `ds.test.tsx` failing once; it passed alone and on the next full run (load timing, not touched by this lane). `npx tsc --noEmit`: clean.
* `cd packages/core && npm test`: 17/17 pass; `npx tsc -p tsconfig.json --noEmit`: clean.
* `node tools/native/extract-engine.mjs --check`: current.
* `node tests/run.js importparity planreaderworker origin engineparity planparity planlogparity onboardparity copytells copystatic`: **9 specs passed.**
* importparity, what it proves (web in Chromium vs the phone's own planimport.ts in Node, same mocked model answers, clocks fixed, the phone's Date poisoned): the three requests (screening 3,902 chars, reading 28,397, matching 8,631) are byte for byte the web's; same matched names; same programme before and after "Choose for me" (12 questions, 13 answers filled); the **whole state after "Add the plan" is identical** to the web's aiUsePlan; 9 proxy refusals read the same; reject / hopeless / questionable / "not a plan after all" stop where the web stops; control: the same run 3 days later differs.
* Browser previews (BROWSER PREVIEW via a temporary route and `expo export --platform web`, route removed, not committed; not an iPhone): pick, pasted, notice, reading, question, review, blocked, rate-limited. Fixed from them: estimated loads had no unit, "Recommended Because…" read badly, pasted text was clipped. Images are in the session scratchpad only (not in the repo).
* No changed pixels on any existing screen: no existing screen file was edited.

## Spec changes old vs new (decision 17)
None. No existing test assertion was edited.

## What is left
* The owner's yes and the Worker deploy (above). Until then the phone import shows the "problem is on our side" message.
* plan.tsx entry point (the lead).
* The liquid-glass shape behind the sheet's display word: none (shapes lane).
* Not checked on an iPhone: the picker, reading a picked file through fetch(file://) + FileReader, HEIC photos.
* Not ported from the web importer: restoring a whole backup from this screen ("Already use Element 26?"), the "Build me a plan" button (the manual half is lane PB), editing a single answer from the review (the phone offers "Change my answers", which restarts the questions with the answers kept).
