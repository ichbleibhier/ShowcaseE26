# Round S: R1 made premium and 3D (S1, S2, S3)
**Files:**
- S1.png, S2.png, S3.png: full pages
- S1-top.png, S2-top.png, S3-top.png: first screens
- compare.png: all three, labelled
- sN/index.html: the sources

**To regenerate:** `node build.js && node shoot.js`. The material engine is lib.js, and the muscle boxes in anchors.json come from ../q/anchors.js.

All three keep R1's top: a compact ring with G06-vibrant, 63%, the line and the one rainbow-rim button, with the body starting on the first screen and the solid dock.

## The material (lib.js, pure SVG, no images)
- **Dark glass body:** each muscle gets a soft specular dome. The light comes from the top left, built with feSpecularLighting on the eroded, blurred muscle shape, plus ambient occlusion along its edges.
- **Rim light:** a cream rim on the silhouette's top-left edge and a faint mint back-light on the opposite edge, built from a gap-filled silhouette so it never outlines the seams. A spotlight and a floor shadow sit behind the figure.
- **Glowing liquid:** clipped to each muscle part, with a surface highlight (meniscus), a soft inner glow that bleeds a little light, and slight translucency.
- **The same glass and liquid everywhere else:**
  - orbs;
  - test tubes;
  - a chambered week tube;
  - a liquid week tank (a flat level per day, lined up with the day labels);
  - lines drawn as glowing liquid tubes, with a glass bead on the last point.

## The three versions
- **S1, studio:**
  - **Labels:** four big callouts in two titled columns, "needs rest" (chest 20, quads 31) and "ready" (upper back 100, rear shoulders 100). Their leaders run behind the body.
  - **Bottom half:** a train-next hero with a lit back figure where only the pull muscles hold liquid; three glass orbs (tiredness, ready, workouts); the last 7 days as one chambered glass tube; and tiredness and weight as liquid tubes.
- **S2, one line:**
  - **Labels:** no callouts. One sentence, "chest and shoulders need rest. your back is ready.", one tapped example (a chest 20% glass chip with a target ring) and a "tap any muscle" hint.
  - **Bottom half:** three test tubes with numbers; the train-next hero; a rack of seven test tubes, one per day, with Monday glowing; and weight as a liquid tube.
- **S3, glass chips:**
  - **Labels:** three frosted chips tied to the muscles: chest 20, upper back 100, triceps 12.
  - **Bottom half:** a "most tired" row of three orbs filled to their recovery; the train-next hero; the week as a liquid tank with a flat level per day; and tiredness and weight as liquid tubes.

**Follow-up polish:**
- **Needs-rest muscles:** they now carry a faint warm smoke tint in their glass, so chest and shoulders read as their own state instead of as empty dark glass. The rest liquid is also a little brighter.
- **S3's week tank:** each day is now a flat level that bends only briefly between days, so it no longer suggests a continuous quantity.
