# Research summaries in the house voice (lane CW, branch `claude/research-copy`)

Nothing here is deployed. No backfill has been run. No paid call was made. Every test stubs Gemini and PubMed.

## What changed (all in `proxy/research-worker.js`)

1. **Voice rules in the prompt.** `summaryPrompt()` now has a VOICE block (`VOICE_RULES`) after LENGTHS. It applies to every study type. The block says the safeguards win if the two ever pull apart.
2. **Tells check after the existing checks.** `tellsIn()` is a copy of `lint()` from `tools/copy/tells.mjs` (dashes as joints, stock AI words, staged "not X but Y", chat residue). `summaryTells()` runs it over the five text fields and every limitation.
3. **Style gate (`styleGate()`)**, run only on a summary that already passed `checkFaithful()`, and before the independent second pass:
   - No tells: nothing happens, no extra call.
   - Tells: one corrective call. It repeats the full prompt, names each finding (field, rule, words) and shows the model its own answer. The rewrite is used only if it passes `checkFaithful()` again (numbers, causal limits, limitations, population).
   - Dashes still left: fixed mechanically (`fixDashes()`: the dash and its spaces become ": "). This cannot change a number or a claim.
   - Any other tell left: the summary **fails the style check**. The Worker already treats a failed check as final: the paper is published with metadata and link only (`summaryFailed`). I followed that.
   - The second-pass retry loop (rewrite after an unsupported sentence) gets the dash fix but no extra model call; any other tell there ends the loop as a failure.
4. **Stamp.** Summaries written now carry `summaryVoice: "voice-1"` (`VOICE_VERSION`). Bump it when the rules change and the same route redoes everything.
5. **Re-summarise route:** `GET /research/restyle` (admin token, like `/research/summarise`).
   - Default is a dry run: counts, how many stored summaries carry a tell now, nothing written.
   - `?confirm=yes&n=3` rewrites up to `n` (max 12) papers. `onlyTells=yes` limits it to summaries with a tell. `retry=yes` revisits papers a past batch could not redo.
   - The abstract is not stored (copyright), so each paper is fetched from PubMed again, six per call, then goes through the full `summarise()` path (checks, style gate, second pass).
   - **The old summary is never lost.** A new one replaces it only if it passes everything. A failure keeps the old text and records `restyleFailed` so the batch moves on. A Gemini outage (`summary call failed`) stops the pass and marks nothing.
   - Approval is untouched: published or queued state, and a human's `approvedAt`, stay as they were. The index card is refreshed.
6. One edit to existing prompt text: two `—` dashes in rules 5 and 7 became a bracket pair and a full stop, so the prompt does not model the habit it forbids. The meaning is unchanged.

## Exact prompt diff

New block, inserted after the LENGTHS line (`VOICE_RULES`):

```
VOICE. The words are read by lifters on a phone, so write the way a plain-spoken coach would, in short sentences:
- One idea per sentence. Prefer words a gym-goer uses. Say "found", "showed", "gained", not "demonstrated" or "exhibited".
- No dashes as joints. Use a full stop or a colon instead. A dash between two numbers (6-8 weeks) is fine.
- No staged contrasts: never "not just X, but Y", "it is not X, it is Y", "isn't about X, it's about Y". Say what the paper found, once.
- None of these words: additionally, crucial, delve, enhance, garner, interplay, intricate, pivotal, robust, showcase, tapestry, testament, underscore, vibrant, seamless, leverage, unlock, empower, journey, realm, notably, comprehensive, landscape, paramount, multifaceted, holistic.
- No hype and no sales words. No stack of hedges: one "may" or "suggests" per claim is enough.
- No lists of three adjectives or three examples to sound complete. Give the ones the source gives.
- No chat residue ("Great question", "I hope this helps"), no opening that announces the summary, no closing line that sums up what was just said.
- This changes the words only. Every number, population, design and limit stays exactly as the source and the rules above require, and the rules above win if the two ever pull apart.
```

Rule 5 (pooled designs): `draws on — how many, in whom, over how long — exactly as` becomes `draws on (how many, in whom, over how long) exactly as`.
Rule 7: `as a limitation — that is a gap in the abstract` becomes `as a limitation. That is a gap in the abstract`.

Corrective prompt (new, only when tells were found): the full summary prompt, then "Your previous answer read as machine-written. An automated check found:" plus one line per finding, then the previous answer as JSON, then "Write the summary again with each of those removed ... Keep every number, population and limitation exactly as they were. Change only the wording."

Safeguards not touched: source-only input, "Not reported in the abstract", exact numbers, the causal ban on non-experimental designs, the population rule (both versions), specific limitations, `checkFaithful()`, the second pass and its retry.

## Examples (illustrations written by hand from the rules, NOT live model output)

Fixture: 20 trained men, 12 or 24 sets a week, 8 weeks, muscle thickness +0.14 cm.

| Field | Before (typical default register) | After (voice rules) |
|---|---|---|
| quickTakeaway | "This study underscores the crucial role of weekly volume — trained men who did more sets showed greater gains." | "In this study, trained men who did 24 sets a week gained more muscle thickness than those who did 12." |
| whatTheyFound | "Notably, muscle thickness increased 0.14 cm in the higher volume group, a robust and meaningful improvement." | "Muscle thickness rose 0.14 cm in the higher volume group." |
| forLifters | "It's not just about training harder — it's about training smarter, and this suggests volume may potentially play a pivotal role." | "In these trained men, 24 sets a week went with slightly more growth than 12. One 8-week study is not a rule." |
| limitations[1] | "A small sample, which limits generalisability — further research is warranted." (also rejected as generic by the existing check) | "Only 20 men took part, so a small difference could be chance." |
| participants | "A comprehensive cohort of twenty trained men was meticulously followed over a journey of 8 weeks." | "Twenty trained men took part over 8 weeks." |

Every number in the "after" column is in the fixture. Tests in `tests/specs/researchcopy.mjs` plant the tells in the "before" text and check they are caught.

## Tests

`tests/specs/researchcopy.mjs` (new, 7 sections): prompt has the rules and every safeguard for rct/review/observational/meta; the check catches planted tells and passes clean text and number ranges; the mechanical fix changes only the dash; one corrective call naming the finding; a rewrite that changes a number is refused; a stock word that survives fails the style check without spending a verification call; the restyle pass (dry run, only-tells, failure keeps the old text, retry flag, success replaces and refreshes the card, outage stops cleanly); route and stamp wiring; **drift check**: the dash, residue, word and not-X patterns are compared character for character with `tools/copy/tells.mjs`, plus identical findings on a corpus. I confirmed it fails when one word in `tells.mjs` is changed.
`tests/specs/researchworker.mjs` is unchanged. `researchworker`, `researchcopy` and `research` pass.

## Cost

Per paper re-summarised: one PubMed fetch (shared by six), then Gemini once for the summary and once for the independent read: **2 calls**. A summary with a tell adds a corrective call (3). A failed check or an unsupported sentence adds a retry (up to about 5). The existing 3-attempt retry on 404/429/5xx can add more.
Papers stored: the code and fixtures do not say. The index is capped at 500 (`INDEX_MAX`), and a code comment records 440 bare records after the backfill. The number with summaries is `withSummary` in `/research/stats`. Run `/research/restyle` as a dry run first: it reports `todo` and `withTellsNow`. As an upper bound, 500 papers is roughly 1,000 to 1,500 Gemini calls. KV writes: one per paper plus one index write per batch; the free plan allows 1,000 writes a day, so batches of 12 are well inside it. Each call to `/research/restyle` is limited by the Worker's subrequest budget, so use small `n`.

## Deploy and backfill (owner approval needed at each step; I did none of these)

1. Review this branch, merge it to the branch the Worker deploys from.
2. Deploy the Worker (`wrangler deploy` for `proxy/research-worker.js`). From then on every NEW summary is written in the voice and stamped `voice-1`.
3. Dry run: `GET /research/restyle` with the admin token. Check `todo` and `withTellsNow`.
4. Try one: `GET /research/restyle?confirm=yes&n=1`. Read the new summary in the app against the old one.
5. Backfill in batches: repeat `?confirm=yes&n=6` until `remaining` is 0 (or loop it from a cron). Start with `onlyTells=yes` if cost matters: that fixes the summaries that actually sound machine-written first.
6. Papers that report `restyleFailed` keep their old summary. Review them with `retry=yes` once, or leave them.
7. Rollback: the old text of a paper is replaced in KV, not kept. If that matters, export `/research/feed` before step 5.

## DEPLOYED 7 Dec 2026, 01:48 UTC (owner approval: OWNER-DECISIONS #14)

- From commit 61207a6 (gate on that commit: 376/376 specs, jest 354/354, tsc clean), `npx wrangler@3 deploy --config wrangler.research.toml`.
- Live version: `0dcd0816-b506-4430-9a00-174446748a69` (100%). Previous: `92c2de69-1fa3-4634-9c0a-d35aae484c69`.
- Checked after deploy, through the Cloudflare API: bindings ADMIN_TOKEN, GEMINI_API_KEY, NCBI_API_KEY (secrets) and RESEARCH KV unchanged; cron `17 4 * * *` unchanged. The workers.dev host is blocked from the lead's container, so the routes were not called from there.
- Rollback: `npx wrangler rollback 92c2de69-1fa3-4634-9c0a-d35aae484c69 --name element26-research` (code only; KV is not touched by a rollback).
- Backfill: NOT run yet. It needs the owner's ADMIN_TOKEN in the URL (steps 3 to 6 above). Export `/research/feed` first if the old wording should be kept.
