# Lane BD — Body tab redesign (owner decision 28)

You are lane BD of ELEMENT 26 (github.com/ichbleibhier/ShowcaseE26). Lead: session_01VNSYhtrTDt9zCL42VdryTo.
Branch `claude/body-redo` from `claude/native-staging`. Push after every step (usage limits stop sessions).

## The owner's words
"I don't like the body tab like when you expand it it's super not user friendly and it's exactly the same
as before it should look cool and intuitive and easy to understand". Their iPhone screenshots of the LIVE web
Body tab: docs/native/body-redo/owner-shots/1-4. Look at them first.

## What the lead sees wrong in those shots (verify each in code before trusting it)
- A wall of text and stacked sections; you can't tell what matters first or what to do.
- Rows that expand (Cycle, Trend, Load, Priority, Sides, Patterns) dump long pages; no clear way back.
- It reads as contradictory: "Low tiredness" beside "Tiredness rising"; "Train light today" next to "Low";
  "High training load" while "Sets per day falling"; "Sets this week 81" vs "32 hard sets this week".
  Explain or label the difference (e.g. cycle vs week, hard sets vs all sets). Never change what a number means.
- Empty things take space: an empty sleep chart with one dot; "est. bench max —".
- Several accent colours (yellow, olive, red, pink) where the design wants cream, grey, and green only for good.
- Header text ghosting under the status bar while scrolling (shot 3, 4).

## Step 1 — three directions, mockups only (NO app code yet)
Make 3 clearly different directions for the Body tab and its expanded views, each as 393 @2x mockups
(top of tab, one expanded view, the empty/new-user state). Ideas to explore, not rules:
 A. One answer first: a big plain verdict ("ready to train" / "go lighter today") with one reason, then
    3–4 tappable tiles (Recovery, Load, Weak points, Body weight) that open a focused sheet each.
 B. A "body map": the front/back figure coloured by readiness/weak points, tap a muscle for its story.
 C. A swipeable card stack, one topic per card, with a single chart and one sentence each.
Keep the design system: flat #0a0a0a, cream ink, green only for done/new best, lowercase display words,
hairline rows, one cream primary button per screen with the one rainbow rim, the Body glass hero.
Make them real HTML/CSS at 393 using the app's own fonts and tokens from index.html, with the user's
real-looking data (tests/fixtures/state-2026-11-17.json). Put them in docs/native/body-redo/A|B|C/.
Each with a 3-line plain description. Then send the lead the paths and STOP; the owner picks.

## Step 2 (after the lead says which) — build it on web (index.html Body tab) and phone (mobile/src/app/(tabs)/body.tsx)
Rules: existing test assertions are never edited (ask the lead if one blocks; the owner decides).
Keep testIDs, accessibilityLabels, web ids/data-/aria-labels (move them with the content; you may add).
ROOTS functions in index.html: run `node tools/native/extract-engine.mjs`; never hand-edit
packages/core/src/engine.generated.js. Today page and mobile/__tests__/herolock.test.ts stay as they are.
Gate: `cd mobile && npx jest && npx tsc --noEmit`, `node tools/native/extract-engine.mjs --check`, the body
web specs (dgbody, bodyweight, etc. — grep tests/specs for body). Before/after at 393 @2x.
If the permission filter blocks a screenshot command, commit the script and tell the lead; don't work around it.

Never git add -A; never commit node_modules. No AI model names in commits, code or docs. Trailer:
Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
No deploys, no proxy/ changes, no real user data. Report with send_message to session_01VNSYhtrTDt9zCL42VdryTo.
