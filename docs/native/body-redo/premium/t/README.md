# Round T: minimal and editorial (T1, T2, T3)
The owner on round S: "why is it so realistic it should be minimal and editorial like the theme of the app". This round uses the app's own editorial language (reference: docs/native/redesign/editorial/editorial-liquid.png, tokens mobile/src/ui/theme.ts E/ETYPE):
- flat black, with no glow, gradients or 3D;
- huge lowercase cream display type ending in a full stop;
- one glass shape (G06) as the only rendered object;
- hairline rows and big tabular number trios;
- one cream pill with the rainbow rim;
- green used only for "ready".

**Figure:** flat. Each muscle is a dark shape filled flat in cream up to its recovered %, so chest at 20% is mostly dark and the back at 100% is solid.

**Files:**
- T1.png, T2.png, T3.png: full pages
- T1-top.png, T2-top.png, T3-top.png: first screens
- compare.png: all three, labelled
- tN/index.html: the sources

**To regenerate:** `node build.js && node shoot.js`.

## The three versions
- **T1:**
  - **Top:** R1's order: compact ring with the knot, 63%, the button.
  - **Body:** one display sentence, "chest and shoulders need rest.", then the flat split figure.
  - **Below:** a 15 / 8 / 2 trio, then a giant "pull b." (like the plan tab's "pull a.") with three hairline rows at 100%. Then the 7 days as flat capsules (Monday highlighted), and tiredness and weight as big numbers over a plain line.
- **T2:**
  - **Top:** the History-style hero: a giant "63%" with the knot and its tick ring laid over it.
  - **Below:** the same as T1.
- **T3:**
  - **Top:** the ring beside 63%, then "your back is ready."
  - **Body:** a line-drawn front and back where only the ready muscles are solid cream.
  - **Below:** the numbers as hairline rows, a smaller "pull b.", then the week and the lines.

**T3 revised** (owner: "T3 is close but everything needs to be a bit bigger and the hero should be bigger as well"):
- **Hero:** the ring is 132 → 168 pt and 63% is 56 → 78 pt.
- **Type:**
  - body text 16 → 18;
  - secondary lines 15 → 17;
  - labels 13 → 15;
  - row numbers 34 → 44;
  - the display sentence 34 → 46;
  - "pull b." 52 → 76.
- **Figures:** front and back are 160 → 190 pt each.
- **Week:** the capsules are 32×120 → 40×160.
- **Charts:** taller (150), with a 3 pt line.
- **Spacing:** rows have more padding (20) and sections more space (64).
The previous T3 is in git history (8b24a0e).
