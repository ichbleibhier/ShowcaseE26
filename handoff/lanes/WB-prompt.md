# Lane WB: workout bugs from the owner's iPhone screenshots (Opus, shared logic + web UI)

Lead: session_01DDE6raLf5KYzUg2gFbYPyB. Branch `claude/workout-bugs` from `claude/native-staging`.
Rules: handoff/lanes/_common.md (rules part). Never push to main or claude/element26-pdf-importer-timl9t;
never deploy; no model names in commits; never `git add -A`; no edits to existing test assertions
(add new specs). Do not silently change what a stored number means: if a stored field's meaning must
change, write a migration that keeps every old session readable, and describe it in your report.

The screenshots are in docs/bugs/2026-12-08/ (WEB app, the live PWA on an iPhone, about 393 pt wide).
The owner's words: "This isn't really a possible weight to put on a belt, and it should try to predict
the weight for the warmups and the working sets if you're doing like a dumbbell version of an exercise
you already do." And on the third: "this doesn't work at all, it should show the weight on the belt to
change to increase or lower and what to lower to."

Bugs (reproduce each FIRST, in Playwright at 393x852 with a seeded state, on BOTH the live branch
commit fe67790 and native-staging; say which ones still exist on staging):
1. BELT WEIGHT THAT CANNOT EXIST. Weighted Chest Dips shows "bw+16.4 lb, you 138.4 + 16.4 lb on the
   belt". The programme stores a TOTAL (154.8 = an older body weight 139.8 + 15); the body weight moved,
   so the belt became 16.4. A belt is plates: prescribe and show the ADDED load in loadable steps
   (the user's plate set if known, else 2.5 lb / 1.25 kg), so the box says bw+15 and the total follows
   the body weight. Find every place a bodyweight-plus load is prescribed, progressed, suggested,
   shown or applied (weight box, bw line, warm-ups, "Why?", progression, "The load is wrong here",
   Apply) and make them agree. Also check the phone app (packages/core engine + mobile) for the same.
2. "THE LOAD IS WRONG HERE" for a bodyweight-plus lift (screenshot 3) says "Drop to about 153.4 lb
   (you 138.4 + 15 on the belt)" and Apply writes 153.4 total: a 1.4 lb "drop" that is really just body
   weight drift. It must speak belt: what is on the belt now, what to set it to, up or down, in loadable
   steps, and Apply must write that. Also check the evidence: "6, 6, 1" with the 1 at RPE 10 is probably
   a stopped set; check how such a set is weighed and whether one set should call the load unreachable.
3. DUMBBELL OR OTHER VARIANT OF A KNOWN LIFT GETS NO NUMBERS. Swapping Smith Machine Shoulder Press for
   Dumbbell Shoulder Press ("station busy") shows "these are placeholders" warm-ups and empty boxes. When
   the user has history on a closely related lift (same movement, different implement), predict a
   starting working weight and the warm-up ramp from it, conservatively, marked as an estimate
   ("from your Smith press"), rounded to real dumbbell steps. Document the conversion ratios you use
   and where they come from; if evidence is thin, be conservative and say so in the code comment.
4. OVERLAPPING LAYOUT on the workout page (screenshots 1 and 2): the "4 sets done / 1/6 lifts" chips sit
   on top of the "+ set / - set" buttons and on the "24 changes since your last Push B" banner; the
   tool icons sit on the progress bar; the floating "Your set" pill covers "+ set"; "bw+" is drawn on
   top of the number in the weight box ("bw+" over "16.4"); the rest dock and tab bar cover the next
   card. Fix so nothing overlaps at 320-430 pt widths, in Gym mode and the normal view.
5. Anything else broken you find on those screens while you are there: list it, fix the cheap ones.

Gate before every push: `node tests/run.js`, `cd mobile && npx jest && npx tsc --noEmit`,
`node tools/native/extract-engine.mjs --check` (regenerate the engine if index.html logic moved).
Add specs that would have caught each bug. Save before/after screenshots at 393 pt (deviceScaleFactor 2)
in docs/bugs/2026-12-08/after/. Push after every step; report to the lead with send_message.
