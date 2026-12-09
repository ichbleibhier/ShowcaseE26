# Round Q: three restructured Body concepts with the map and the data as one visual
The owner picked P1 as the base, but said the map felt disconnected and the page asked for too much reading.

**Files:**
- Q1.png, Q2.png, Q3.png: full pages
- Q1-top.png, Q2-top.png, Q3-top.png: first screens
- compare.png: all three, labelled
- qN/index.html: the sources

**To regenerate:** `node anchors.js` (run once; it measures each muscle's box from figure.json into anchors.json), then `node build.js && node shoot.js`.

**Kept from P1:** the body title, the 63% tick ring with G06-vibrant (claude/glass-shapes 57be119), 63%, the line under it, the one rainbow-rim button, the three arc gauges, "your back and biceps are ready" with pills, the edge-to-edge tiredness and weight charts, and the type scale, 8 pt grid and single green accent. The dock now has a solid base under it (kit.tsx dock-base, the editorial value rgba(18,17,16,1)).

## The three concepts
- **Q1, anatomy callouts:**
  - Big front and back figures, with every number tied to its muscle by a leader line: recovered % as a big number, the name, and sets as ticks (one tick per set in the last 7 days).
  - 8 muscles per side, 17 labelled in all.
- **Q2, muscle dial:**
  - The hero ring becomes the data. Inside the 63% tick ring, 19 bars fan out around the knot, one per muscle, grouped push, pull, legs and core. A longer bar means more recovered, and the colour is its state.
  - Below that, front and back figures carry the recovered % as tags drawn directly on the muscles.
- **Q3, one split figure:**
  - The front half and the back half join at the spine, making one figure.
  - Each muscle fills from the bottom like a battery up to its recovered %, with a cream level line, and leader-line callouts sit on both sides.
  - Then the last 7 days as seven tall capsules filled by sets, with Monday highlighted.

All numbers are the same as in P1 (see ../README.md).
