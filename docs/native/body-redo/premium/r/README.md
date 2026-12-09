# Round R: Q3 improved (R1, R2, R3)
**Files:**
- R1.png, R2.png, R3.png: full pages
- R1-top.png, R2-top.png, R3-top.png: first screens
- compare.png: all three, labelled
- rN/index.html: the sources

**To regenerate:** `node build.js && node shoot.js`. The muscle boxes in anchors.json come from ../q/anchors.js.

## What every version shares
- **The figure:** one split figure, front half then back half, in dark glass with a soft sheen and a drop shadow, and dark seams instead of light outlines.
- **Liquid inside each muscle:** each part (each quad head, each chest band) holds liquid up to its recovered %. The fill is clipped to the muscle's own path and has a soft surface highlight instead of a hard line. Green means ready, grey-green recovering, warm grey needs rest.
- **Callouts:** strict 72 pt columns, with front muscles on the left and back muscles on the right, so labels sit at their muscle's height. Leaders run horizontally, then at a fixed 45 degrees, and are drawn under the figure, so they never cross the body; a ring dot marks the muscle. Overlapping labels merge into a block centred on their muscles.
- **The same liquid elsewhere:** vials for tiredness, muscles ready and workouts; the last-7-days capsules (sets per day, with Monday's workout highlighted); and the areas under the tiredness and weight charts.
- **Kept:** G06-vibrant (57be119) in the tick ring, 63%, the line, the one rainbow-rim button, "pull b is next", and the solid dock base.

## How they differ
- **R1:** a compact centred ring (184 pt), then 63% and the button, so the figure's shoulders are on the first screen. Small full front and back figures sit under the split.
- **R2:** the figure comes first, under a front / split / back switch, with "63% recovered" in the header. The ring sits beside 63% after the figure.
- **R3:** the ring sits beside 63% (one row), then the button, so most of the figure fits on the first screen. A large mirrored pair of full front and back figures follows.
