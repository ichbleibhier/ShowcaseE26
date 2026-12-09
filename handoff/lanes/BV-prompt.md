# Lane BV — many Body tab layout variations (owner, 9 Dec 2026)

You are lane BV of ELEMENT 26 (github.com/ichbleibhier/ShowcaseE26). Lead: session_01VNSYhtrTDt9zCL42VdryTo.
Branch `claude/body-variations` from `claude/body-redo` (it has the current Body cards build and
docs/native/body-redo/{A,B,C}/ mockups + base.css). Push after every few variations. MOCKUPS ONLY, no app code.

## The owner's words
"Show me variations of the tab a lot of variations of layout and stuff it should simple and right up front"
Earlier: they picked swipeable cards (C) over one-answer (A) and body map (B), asked for the liquid shapes on
the page, and for the muscle map to fit the design. They dislike walls of text and complicated animation.

## Make 10 variations of the Body tab's FIRST SCREEN (393 x 852, @2x PNG)
Each must answer "how am I and what should I do" in the first second, with as few words as possible.
Mix layouts, e.g.: card deck variants (big single card; stacked cards; small horizontal chips over one card),
a big number dial + 3 chips, a split screen (verdict / map), the muscle map as the hero with the glass shape,
a list of 3 big rows, a "today / this week" toggle, a ring of recovery around the glass shape, a grid of 4
tiles with glass shapes, a single sentence + map. Variety matters more than polish; but each must look good.

Rules for every variation:
- Design system: flat #0a0a0a, cream ink, greys, green only for good/new best; lowercase display words;
  hairline rows; at most one cream primary button with the one thin rainbow rim; the app's fonts
  (assets/fonts, Instrument Sans / Inter Display) and tokens from index.html.
- Liquid shapes: use the app's real pre-rendered glass stills from assets/ (the Body hero still and other
  shape stills; grep index.html / glass/scene.js for the file names). No drawn fake glass.
- Muscle map, where used: the app's real SVG figure from index.html, in the design palette (dark grey
  muscles, cream outline, brighter cream = more; green only for good). No yellow.
- Same data in all: tests/fixtures/state-2026-11-17.json numbers (recovery %, sets this cycle, hard sets
  this week, weak points, body weight). Don't invent numbers; say so if a variation needs one that doesn't exist.
- The bottom nav pill as in the app.

## Deliver
docs/native/body-redo/variations/01..10/{index.html,top.png} + one line each in variations/README.md,
and a contact sheet variations/all.png (the 10 tops in a 5x2 grid, numbered big). If the permission filter
blocks a screenshot command, commit a shot script and tell the lead; don't work around it.
Never git add -A. No AI model names in commits or docs. Trailer: Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
Report with send_message to session_01VNSYhtrTDt9zCL42VdryTo (paths), then stop.
