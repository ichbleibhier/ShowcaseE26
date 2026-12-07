# CP: phone copy pass (branch `claude/native-copy`, base `claude/native-staging`)

## Counts
* Strings read: about 1,080 multi-word strings in `mobile/src/**` (screens, buttons, sheets, alerts, a11y labels and hints, errors), all 315 lines of `words.json`, and all of `store/app-store-listing.md`.
* Changed: 3. `ui/finish/review.ts:102` and `:111` (dash joints), `ui/onboarding/Onboarding.tsx:52` ("That didn't work, sorry" to "That did not work").
* Kept: the rest. 155 of the longer strings are word for word the web's (checked against `index.html`), and `words.json` is held equal to the web by `onboardparity`. Per the task they stay identical.
* Store listing: read, no change needed.

## Web-text findings for the lead (web is the source of truth; not touched here)
Full list with files in `review/copy-native.html`, section 3. Rule hits: the two dashes in `index.html` ~74794 and ~74814 (`—` inside the cycle review slides). `tests/specs/copystatic.mjs` reports 0 because the dash is an escape in a template literal; worth checking its extractor. Judgement calls: "Fresh slate, same iron. Go get it.", "Every single one counted.", "a line with no opinion", "Honestly, rather than at your best.", "Worth knowing rather than worth worrying about.", two "actually" in Settings, "not just the mark", "Recovery is where the growth happens.", "Told, Element 26 stops there."

## Test expectations changed
None. No test asserted the three changed lines.

## New guard
`mobile/__tests__/copy2.test.tsx`: parser-based scan (TypeScript compiler) of every string, template, JSX text, `+` chain and `words.json` through `tools/copy/tells.mjs`. It caught the two dashes that `copy.test.tsx`'s regex scan missed.

## Review
`review/copy-native.html`, entry R22 in `review/data/reviews.js`.

## Checks (real numbers)
`cd mobile && npx jest`: 40 suites, 349 tests passed. `npx tsc --noEmit`: clean. `node tests/specs/copystatic.mjs`: 0 findings. `node tests/run.js`: 375 specs passed, none failed (run before the staging merge, which only removes the node_modules symlink). Re-ran jest and tsc after the merge: same results.
