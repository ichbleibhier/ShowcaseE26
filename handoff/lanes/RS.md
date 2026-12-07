# Lane RS: liquid-glass heads for every screen (phase 1: contact sheet)

Branch `claude/redesign-shapes`. Status: **phase 1 done, waiting for the owner's picks.** No loops
or app assets rendered yet (phase 2 starts after the lead's message).

## What to look at
* `docs/native/redesign/shapes/contact-1.png`: workout, rest, finished, body, research, settings.
* `docs/native/redesign/shapes/contact-2.png`: records, session, welcome, history, plan.
* `docs/native/redesign/shapes/contact-3-finished-grades.png`: both Finished options at grades a, b, c, d.
* Every still on its own at 2x (780x840, a 390x420 phone head): `docs/native/redesign/shapes/stills/<screen>-<option>.webp`.

All are rendered with the Today hero's renderer and material (`clear.render_clear_hero`, style
A-bubble, same studio light, #0a0a0a). The word is drawn first, in Inter Display 800 (numbers in
Inter Display 700), lowercase, full stop, tracking -0.065em, cream #ebe6dc, and the glass refracts it.

## Options (one line each)
| Screen | A | B |
|---|---|---|
| Workout "18:42" | a clear weight plate (rim lip, hub, hole) leaning on the 42 | a cool glass dumbbell across the clock |
| Rest "rest." | one heavy droplet hanging off the t. | an amber hourglass leaning on the word |
| Finished "a." | a ring that closes as the grade rises (a full, b 3/4, c 1/2, d 1/4 open) | a stack of domed glass discs, one per grade step (a 4 ... d 1) |
| Body "body." | an amber blob of five merged lobes | two clear cells pulling apart |
| Research "re / search." | a biconvex lens magnifying "search" | a cool trefoil knot |
| Settings "set / tings." | three nested rings at right angles (a gyroscope) | a cool twisted band (three half-turns) |
| Records "rec / ords." | a puffy amber five-point star | two cut crystals, big and small |
| Session "mon." (its day word) | a coiled glass spring | an amber cairn of three glass pebbles |
| Welcome | "hello." with the whole family meeting (x, star, ball, ring, drop, capsule) | "26." as an atom: core, three orbits, three electrons (iron is element 26) |
| History "41" | keep the shipped capsule render | a glass jack (three crossed bars) |
| Plan "ppl." | keep the shipped three capsules | a cool chain of three linked rings: push, pull, legs |

No two screens share a shape and layout. Tints: clear (the shipped cool-clear), amber, cool.

## Files (all new; nothing outside the lane touched)
* `tools/glass/shapes.py`: 13 new signed-distance kinds (drop, hourglass, lens, plate, coin,
  dumbbell, mobius, arc, coil, knot, crystal, star5, meta), as `Shape`, a `glass3d.Obj` subclass;
  the old kinds pass through unchanged. glass3d.py, clear.py and render_all.py are NOT modified.
* `tools/glass/rs_heads.py`: the per-screen head configs (`HEADS`) and a parallel renderer.
* `tools/glass/contact_sheet.py`: builds the sheets and copies the stills.
* `tools/glass/fonts/InterDisplay-ExtraBold.otf`, `InterDisplay-Bold.otf`, `OFL.txt` (Inter, OFL 1.1;
  copied from the Debian fonts-inter 4.0 package, which repackages the official rsms/inter release;
  no network download was needed).
* `tools/glass/README.md`: a short section on the above.
* `docs/native/redesign/shapes/` (sheets + stills), `handoff/lanes/RS.md`.

## How it was checked
* `python3 rs_heads.py <scratch>/r1` rendered all 28 stills (22 options + 6 grade variants) with no
  errors, about 40 s on 4 cores; `python3 contact_sheet.py <scratch>/r1 docs/native/redesign/shapes`
  built the three sheets (1700x1674, 1700x1674, 1700x1162).
* Looked at every still; fixed in a second pass: hourglass waist too thin (read as two balls), atom
  orbits collapsing onto one ring (rotation order), star with flat dead faces (now five merged round
  cones), coins with flat faces showing one flat film colour (now domed lenses), chain middle ring
  edge-on, Möbius twist invisible.
* The hourglass SDF was sampled along its axis to confirm a continuous waist.
* No app code, tests or existing assets changed; the Today hero files are untouched.

## Left for phase 2 (after the picks)
Render the chosen heads as 3x webp stills (phone), web-size stills for assets/heroes, and slow
seamless H.264 loops under ~1.5 MB, named `hero-<screen>[-<state>]`; decide per dynamic number
(clock, countdown, grade, history count) between text-free glass overlays and baked variants.
