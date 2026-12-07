# Lane CE: web copy, the strings the check could not read (R23)

Branch `claude/web-copy-escapes`, based on `claude/native-staging` (2202bb5).

## The extractor (tools/copy/extract.py)

Lane CP found that escapes were never decoded. That was one of four gaps:

1. **Escapes.** `—`, `–`, `’`, `\xNN`, `\n`, `\'` were handed to the rules as
   source text, so a dash written as an escape was never a dash. Now decoded (`unescape`).
   Regex sources (`"\\s*\\u2013"`) keep their backslash, because they are code.
2. **Strings inside `${...}`.** The old scanner skipped the whole expression, so
   `${ran ? "..." : "Nothing ... — no lighter week"}` and every nested template were
   never read. The lexer now lexes `${...}` as code and collects its literals as rows of
   their own; the outer template shows a complex expression as `${…}`.
3. **Lost place.** A regex literal holding a quote or backtick, or a template nested in a
   `${...}`, threw the old flat scan out of step, after which it read code as text and text
   as code for the rest of the block (e.g. the cycle review slides at ~74794 were never
   read at all). Now a small lexer: comments, regex literals (by the previous token),
   strings, templates with nested expressions.
4. **Static page shell.** HTML text and placeholder/aria-label/title/alt attributes
   outside `<script>` were not read. Now they are (17 rows).

Also: arguments to `console.log/warn/...` are dropped (for whoever has dev tools open), and
a literal that is only `" — "` (a joiner between two runtime values) is kept as a row
instead of being dropped as "no words".

Strings read: **5,348 before, 11,795 on the base tree, 11,703 now** (the difference is the
console lines and rows that merged once their dashes went).

## The checks (only stricter)

`tests/specs/copystatic.mjs`:
- extracts > 10,000 strings (was > 4,000);
- no undecoded `\uXXXX` / `\xNN` left in any row; the nested and static rows exist;
- new **dash at a seam** rule on top of tells.mjs: an em dash in any string with words
  (a fragment like `"Partials set added — "` or `Undo — ${msg}` has words on one side
  only, which tells.mjs needs on both), any em dash with a space beside it (`" — "`
  joining two values), a spaced en dash unless it sits between two numbers (`${lo}–${hi}`);
  a bare `"—"` with no spaces and no words is a symbol;
- **removed an escape hatch**: rows whose first 60 characters also appeared in some code
  comment were skipped. That hid 5 release notes quoted in a comment. With the lexer
  skipping comments properly it is no longer needed.

Proof it failed first: commit 551cafe (checker only) on the unchanged tree:
`no AI-writing tells ... (739 found)`; with the two later tightenings the same base tree
gives **791 found**. Now **0 found**. `copytells.mjs` unchanged (passes).

## Rewritten

**792 lines of index.html**, words only, in the R15 voice: colon, full stop, comma or
brackets instead of the dash; one stock word ("a lighter week often unlocks the next
jump" → "makes room for"). Numbers and facts unchanged. By screen: What changed (release
notes, rendered for every returning user) 341, Body 104, Workout 101 + voice 14,
Settings/gyms/sleep/data/patches 88, Plan/builder/importer 45, Grade and cycle review 35,
History 28, Sharing 12, Today 9, Research 9, Glossary 4, Move notice 2.
All in `review/copy-escapes.html` (before / after / line, grouped by screen) and R23.

The two cycle-review lines (~74794, ~74814) now read exactly as
`mobile/src/ui/finish/review.ts` already did (lane CP); review.ts was not touched.

Template-text care: where a dash began a new source line inside HTML, the colon or full
stop was moved to the end of the line before, so the page never renders " : " or " . ".

## Left alone, and why

- "—" as a missing value (symbol): 23545, 35866, 42842, 42843, 42865, 43577, 43583,
  47132, 50317, 58178, 58394, 58719, 59377, 59378, 60267, 61079, 67329, 67472, 75548, 75550.
- Ranges (6–12, 1.6–2.2 g/kg, 3:30–4:30).
- The four AI-reader prompt functions (32 strings with dashes), code comments, console.
- R22's "reader's call" web lines that no rule flags ("Worth knowing rather than worth
  worrying about", "Every single one counted", ...): the phone carries them in its own
  files (outside this lane), so changing the web alone would split the two apps. Joint
  decision, listed in review/copy-native.html.
- Logged data already on disk (plan-history notes, block logs written with " — ") keeps
  its text; only new entries use the new joiner.

## Engine and goldens

`node tools/native/extract-engine.mjs` regenerated `packages/core/src/engine.generated.js`
(59 lines, word changes only, since it is copied from index.html; `--check` passes).
No golden fixture changed: `engineparity` reports engine-answers.json current, and no
golden held one of the changed strings. (Results of the full suite: see below.)

## Checks run

- `node tests/specs/copystatic.mjs`: all good (0 found, 11,703 strings).
- `node tests/specs/copytells.mjs`: passes.
- `cd packages/core && npm test`: 17/17.
- `node tools/native/extract-engine.mjs --check`: current.
- `cd mobile && npx jest`: 42 suites, 354 tests pass; `npx tsc --noEmit`: clean.
- `node tests/run.js`: running at the time of this commit (196 specs in, 1 failure so far: copystatic, which ran during a 2-second window when index.html was swapped to the base tree to count findings; it passes alone). Final numbers in the next commit.
