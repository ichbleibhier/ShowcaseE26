# Lane RS: liquid-glass heads for every screen (phase 1: contact sheet)

Branch `claude/redesign-shapes`. Status: **phase 2 done.** The owner's picks (sent by the lead) are rendered
as 3x stills and seamless loops; see "Phase 2" below, ending in the full file table.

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

# Phase 2: the chosen heads

## What was picked and what was made
| Screen | Pick | Head(s) | Motion in the loop |
|---|---|---|---|
| Workout | A, weight plate | `hero-workout-plate` (+ text-free `-glass`) | the plate rocks on its rim |
| Rest | A, droplet | `hero-rest-drop` | the drop swings like a pendulum and bobs |
| Finished | A, ring that closes with the grade | `hero-finished-{a,b,c,d,f}` | the ring rocks; its gap swings back and forth |
| Cycle review | Finished B as its own head | `hero-cycle` ("cycle.") | the four domed discs sway out of step |
| Body | B, two cells | `hero-body` | the cells pull apart and fall back together while turning |
| Research | A, lens | `hero-research` | the lens drifts and tilts; the magnified letters slide under it |
| Research paper detail | B, trefoil knot | `hero-research-paper` ("paper.", smaller 390x300 head) | a third of a turn (the knot's own symmetry) |
| Settings | B, twisted band | `hero-settings-band` | a third of a turn (three half-twists repeat every 120 degrees) |
| Records | A, amber star | `hero-records` | a fifth of a turn (72 degrees) |
| Session detail | A, coil | `hero-session-{push-a,push-b,pull-a,pull-b,legs-a,legs-b}` | the coil turns once about its axis |
| Welcome, first screen | A, "hello." family | `hero-welcome` | each shape rocks on its own phase |
| Onboarding, last step | B, "26." atom | `hero-welcome-26` | each electron runs one lap of its orbit |
| History empty state | B, jack | `hero-history-empty` ("day / one.") | a quarter turn (the jack's own symmetry) |
| History, Plan | A, keep shipped | nothing new | |

Every loop: 30 rendered frames, blended to 60 fps, 300 frames, 5 s, H.264 High, yuv420p, faststart,
no audio. That matches the shipped hero mp4s (60 fps, 300 frames). The last frame leads back into
the first: each motion is a full sine period or a turn by the shape's own symmetry. I checked the
workout loop by eye at frames 0, 75, 150 and 299. All 23 loops came in at 0.17 to 1.36 MB. Only
settings needed CRF 25; every other loop is at CRF 23.

## Dynamic numbers and words: what is baked and why
* **Workout clock (dynamic).** Three things are shipped:
  1. `hero-workout-plate.webp` and `.mp4` have "18:42" baked in. Use them only where a sample clock is
     fine: a poster, the first frame before the timer starts, or marketing.
  2. `hero-workout-plate-glass.webp` + `-glass-mask.png`: the plate alone as transparent RGBA, rendered
     with the same camera and canvas (390x420 pt at 3x). The app draws the live clock as text at the
     placement below, then lays this image on top at the same origin and size.
  3. `hero-workout-plate-glass.mp4`: the same plate turning, on black. MP4 has no alpha, so the web
     puts it over the live clock with `mix-blend-mode: screen`, the way `assemble.shape_video`
     clips are already used. Black adds nothing under screen blending.

  **Honest limit:** with 2 or 3 the live digits under the plate are NOT bent. They are seen through
  the glass body, its rim, highlights and shadow, but they stay straight. Real refraction of live
  text needs the web's live-text transmission maps (`render_refraction.py`, the History/Research
  overlay path). I have not built one for the plate; it would be a follow-up in tools/glass. On native
  there is no refraction of live text at all without a custom shader. If true refraction matters
  more than a live clock in the head, use the baked still for the head and show the live clock just
  below it.
* **Finished grade (dynamic, 5 values).** The app grades A+ to F (index.html `gradeFor`). I baked one
  head per letter (`a b c d f`), each with its own ring fraction: a full, b 0.78, c 0.55, d 0.30,
  f 0.12. The plus or minus is not baked: show it as live text next to the grade elsewhere on the
  screen (the grade line already shows "A-" etc.). Putting it under the glass would not refract.
* **Session day word.** The app's six days with art (GLASS_DAY: push a, push b, pull a, pull b, legs a,
  legs b) are baked; each refracts its own word. The coil sits above the word and bends only the tops
  of the letters, so the day letter stays readable. A day outside these six should get no clip, as
  Today already does, rather than another day's word.
* **Rest.** "rest." is fixed, so it is baked. The countdown is not under the glass.
* **History count.** Unchanged: the owner kept the shipped capsule. "day / one." (empty state) is fixed
  text, so it is baked.

## Where the word sits (CSS pt inside the head; multiply by 3 for the 3x files)
Tracking is -0.065 em on every head, cream #ebe6dc on #0a0a0a, left-aligned. "First baseline" is the
first line's baseline measured from the top of the head; later lines are one line height lower.
| Head | Canvas (pt) | Word | Type | Left edge | First baseline | Line height |
|---|---|---|---|---|---|---|
| `hero-workout-plate` | 390x420 | 18:42 | Inter Display 700 142 pt | -4 pt | 250 pt | 0.84 em |
| `hero-rest-drop` | 390x420 | rest. | Inter Display 800 196 pt | -8 pt | 290 pt | 0.84 em |
| `hero-cycle` | 390x420 | cycle. | Inter Display 800 150 pt | -6 pt | 270 pt | 0.84 em |
| `hero-body` | 390x420 | body. | Inter Display 800 188 pt | -8 pt | 290 pt | 0.84 em |
| `hero-research` | 390x420 | re / search. | Inter Display 800 124 pt | -6 pt | 190 pt | 0.86 em |
| `hero-research-paper` | 390x300 | paper. | Inter Display 800 140 pt | -6 pt | 200 pt | 0.84 em |
| `hero-settings-band` | 390x420 | set / tings. | Inter Display 800 150 pt | -6 pt | 210 pt | 0.84 em |
| `hero-records` | 390x420 | rec / ords. | Inter Display 800 150 pt | -6 pt | 210 pt | 0.84 em |
| `hero-welcome` | 390x420 | hello. | Inter Display 800 170 pt | -6 pt | 270 pt | 0.84 em |
| `hero-welcome-26` | 390x420 | 26. | Inter Display 800 300 pt | -12 pt | 320 pt | 0.84 em |
| `hero-history-empty` | 390x420 | day / one. | Inter Display 800 150 pt | -6 pt | 210 pt | 0.84 em |
| `hero-finished-a` | 390x420 | a. | Inter Display 800 330 pt | -14 pt | 330 pt | 0.84 em |
| `hero-finished-b` | 390x420 | b. | Inter Display 800 330 pt | -14 pt | 330 pt | 0.84 em |
| `hero-finished-c` | 390x420 | c. | Inter Display 800 330 pt | -14 pt | 330 pt | 0.84 em |
| `hero-finished-d` | 390x420 | d. | Inter Display 800 330 pt | -14 pt | 330 pt | 0.84 em |
| `hero-finished-f` | 390x420 | f. | Inter Display 800 330 pt | -14 pt | 330 pt | 0.84 em |
| `hero-session-push-a` | 390x420 | push a. | Inter Display 800 124 pt | -6 pt | 318 pt | 0.84 em |
| `hero-session-push-b` | 390x420 | push b. | Inter Display 800 124 pt | -6 pt | 318 pt | 0.84 em |
| `hero-session-pull-a` | 390x420 | pull a. | Inter Display 800 124 pt | -6 pt | 318 pt | 0.84 em |
| `hero-session-pull-b` | 390x420 | pull b. | Inter Display 800 124 pt | -6 pt | 318 pt | 0.84 em |
| `hero-session-legs-a` | 390x420 | legs a. | Inter Display 800 124 pt | -6 pt | 318 pt | 0.84 em |
| `hero-session-legs-b` | 390x420 | legs b. | Inter Display 800 124 pt | -6 pt | 318 pt | 0.84 em |

## Web
`assets/heroes/` has a copy of every new 3x still, plus the workout glass overlay and its mask. The
shipped web stills are the same 3x files. The web plays its loops from `assets/hero-video/`, which
is outside this lane, so I did not put the mp4s there. To use them on the web, copy the mp4s from
`mobile/assets/hero/` into `assets/hero-video/` with the same names (byte-identical, as for the
shipped heroes). That is 23 loops, about 15 MB in all; leave out any the web does not show.

## How it was checked (phase 2)
* `python3 tools/glass/rs_final.py <scratch>/f` rendered 24 stills and then 31 frames per loop
  (30 loop frames plus the still) for 22 heads and the text-free workout set, with no errors. It took about 55
  minutes on 4 cores, one screen at a time, and each screen was committed and pushed as it finished.
* `--encode` built each mp4 with ffprobe-verified output: 1170x1260 (paper 1170x900), 60 fps, 300 frames.
* Looked at every final still in one montage and at workout loop frames 0, 75, 150 and 299 (seam).
* `git diff --diff-filter=MD fdc1da7 HEAD` lists only `tools/glass/README.md` (my own appended
  section): no existing asset was overwritten or deleted, and the Today hero files are untouched.
* No app code or tests were changed, so no app tests were run.

## Code (phase 2)
* `tools/glass/rs_final.py`: the final heads (`FINAL`), each a function of loop time t; renders the
  frames at 3x and encodes or copies them (`--encode PHONE WEB [names]`).

## Final file table
Every mp4 and webp below is new. The masks (`*-glass-mask.png`, 1170x1260) sit next to the glass webps.
| File | Screen | State | Size | Baked word | Notes |
|---|---|---|---|---|---|
| `mobile/assets/hero/hero-workout-plate.webp` | Workout | running clock | 1170x1260 (63 KB) | "18:42" | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-workout-plate.mp4` | Workout | running clock | 1170x1260, 60 fps, 300 frames (1.05 MB) | "18:42" | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-workout-plate-glass.webp` | Workout | running clock | 1170x1260 (145 KB) | none (glass only) | clear glass, 390x420 pt head; transparent RGBA, mask in hero-workout-plate-glass-mask.png |
| `mobile/assets/hero/hero-workout-plate-glass.mp4` | Workout | running clock | 1170x1260, 60 fps, 300 frames (836 KB) | none (glass only) | clear glass, 390x420 pt head |
| `assets/heroes/hero-workout-plate.webp` | Workout | running clock | 1170x1260 (63 KB) | "18:42" | clear glass, 390x420 pt head |
| `assets/heroes/hero-workout-plate-glass.webp` | Workout | running clock | 1170x1260 (145 KB) | none (glass only) | clear glass, 390x420 pt head; transparent RGBA, mask in hero-workout-plate-glass-mask.png |
| `mobile/assets/hero/hero-rest-drop.webp` | Rest | - | 1170x1260 (38 KB) | "rest." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-rest-drop.mp4` | Rest | - | 1170x1260, 60 fps, 300 frames (446 KB) | "rest." | clear glass, 390x420 pt head |
| `assets/heroes/hero-rest-drop.webp` | Rest | - | 1170x1260 (38 KB) | "rest." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-cycle.webp` | Cycle review | - | 1170x1260 (48 KB) | "cycle." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-cycle.mp4` | Cycle review | - | 1170x1260, 60 fps, 300 frames (732 KB) | "cycle." | clear glass, 390x420 pt head |
| `assets/heroes/hero-cycle.webp` | Cycle review | - | 1170x1260 (48 KB) | "cycle." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-body.webp` | Body | - | 1170x1260 (48 KB) | "body." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-body.mp4` | Body | - | 1170x1260, 60 fps, 300 frames (781 KB) | "body." | clear glass, 390x420 pt head |
| `assets/heroes/hero-body.webp` | Body | - | 1170x1260 (48 KB) | "body." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-research.webp` | Research | - | 1170x1260 (42 KB) | "re / search." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-research.mp4` | Research | - | 1170x1260, 60 fps, 300 frames (760 KB) | "re / search." | clear glass, 390x420 pt head |
| `assets/heroes/hero-research.webp` | Research | - | 1170x1260 (42 KB) | "re / search." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-research-paper.webp` | Research paper detail | - | 1170x900 (49 KB) | "paper." | cool glass, 390x300 pt head |
| `mobile/assets/hero/hero-research-paper.mp4` | Research paper detail | - | 1170x900, 60 fps, 300 frames (670 KB) | "paper." | cool glass, 390x300 pt head |
| `assets/heroes/hero-research-paper.webp` | Research paper detail | - | 1170x900 (49 KB) | "paper." | cool glass, 390x300 pt head |
| `mobile/assets/hero/hero-settings-band.webp` | Settings | - | 1170x1260 (90 KB) | "set / tings." | cool glass, 390x420 pt head |
| `mobile/assets/hero/hero-settings-band.mp4` | Settings | - | 1170x1260, 60 fps, 300 frames (1.29 MB) | "set / tings." | cool glass, 390x420 pt head |
| `assets/heroes/hero-settings-band.webp` | Settings | - | 1170x1260 (90 KB) | "set / tings." | cool glass, 390x420 pt head |
| `mobile/assets/hero/hero-records.webp` | Records | - | 1170x1260 (47 KB) | "rec / ords." | amber glass, 390x420 pt head |
| `mobile/assets/hero/hero-records.mp4` | Records | - | 1170x1260, 60 fps, 300 frames (659 KB) | "rec / ords." | amber glass, 390x420 pt head |
| `assets/heroes/hero-records.webp` | Records | - | 1170x1260 (47 KB) | "rec / ords." | amber glass, 390x420 pt head |
| `mobile/assets/hero/hero-welcome.webp` | Welcome (first screen) | - | 1170x1260 (59 KB) | "hello." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-welcome.mp4` | Welcome (first screen) | - | 1170x1260, 60 fps, 300 frames (764 KB) | "hello." | clear glass, 390x420 pt head |
| `assets/heroes/hero-welcome.webp` | Welcome (first screen) | - | 1170x1260 (59 KB) | "hello." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-welcome-26.webp` | Onboarding (last step) | - | 1170x1260 (116 KB) | "26." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-welcome-26.mp4` | Onboarding (last step) | - | 1170x1260, 60 fps, 300 frames (620 KB) | "26." | clear glass, 390x420 pt head |
| `assets/heroes/hero-welcome-26.webp` | Onboarding (last step) | - | 1170x1260 (116 KB) | "26." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-history-empty.webp` | History, empty state | - | 1170x1260 (49 KB) | "day / one." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-history-empty.mp4` | History, empty state | - | 1170x1260, 60 fps, 300 frames (664 KB) | "day / one." | clear glass, 390x420 pt head |
| `assets/heroes/hero-history-empty.webp` | History, empty state | - | 1170x1260 (49 KB) | "day / one." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-finished-a.webp` | Finished | grade a | 1170x1260 (36 KB) | "a." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-finished-a.mp4` | Finished | grade a | 1170x1260, 60 fps, 300 frames (395 KB) | "a." | clear glass, 390x420 pt head |
| `assets/heroes/hero-finished-a.webp` | Finished | grade a | 1170x1260 (36 KB) | "a." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-finished-b.webp` | Finished | grade b | 1170x1260 (32 KB) | "b." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-finished-b.mp4` | Finished | grade b | 1170x1260, 60 fps, 300 frames (441 KB) | "b." | clear glass, 390x420 pt head |
| `assets/heroes/hero-finished-b.webp` | Finished | grade b | 1170x1260 (32 KB) | "b." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-finished-c.webp` | Finished | grade c | 1170x1260 (27 KB) | "c." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-finished-c.mp4` | Finished | grade c | 1170x1260, 60 fps, 300 frames (326 KB) | "c." | clear glass, 390x420 pt head |
| `assets/heroes/hero-finished-c.webp` | Finished | grade c | 1170x1260 (27 KB) | "c." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-finished-d.webp` | Finished | grade d | 1170x1260 (21 KB) | "d." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-finished-d.mp4` | Finished | grade d | 1170x1260, 60 fps, 300 frames (245 KB) | "d." | clear glass, 390x420 pt head |
| `assets/heroes/hero-finished-d.webp` | Finished | grade d | 1170x1260 (21 KB) | "d." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-finished-f.webp` | Finished | grade f | 1170x1260 (13 KB) | "f." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-finished-f.mp4` | Finished | grade f | 1170x1260, 60 fps, 300 frames (169 KB) | "f." | clear glass, 390x420 pt head |
| `assets/heroes/hero-finished-f.webp` | Finished | grade f | 1170x1260 (13 KB) | "f." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-session-push-a.webp` | Session detail | push-a | 1170x1260 (72 KB) | "push a." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-session-push-a.mp4` | Session detail | push-a | 1170x1260, 60 fps, 300 frames (748 KB) | "push a." | clear glass, 390x420 pt head |
| `assets/heroes/hero-session-push-a.webp` | Session detail | push-a | 1170x1260 (72 KB) | "push a." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-session-push-b.webp` | Session detail | push-b | 1170x1260 (72 KB) | "push b." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-session-push-b.mp4` | Session detail | push-b | 1170x1260, 60 fps, 300 frames (750 KB) | "push b." | clear glass, 390x420 pt head |
| `assets/heroes/hero-session-push-b.webp` | Session detail | push-b | 1170x1260 (72 KB) | "push b." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-session-pull-a.webp` | Session detail | pull-a | 1170x1260 (67 KB) | "pull a." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-session-pull-a.mp4` | Session detail | pull-a | 1170x1260, 60 fps, 300 frames (699 KB) | "pull a." | clear glass, 390x420 pt head |
| `assets/heroes/hero-session-pull-a.webp` | Session detail | pull-a | 1170x1260 (67 KB) | "pull a." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-session-pull-b.webp` | Session detail | pull-b | 1170x1260 (67 KB) | "pull b." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-session-pull-b.mp4` | Session detail | pull-b | 1170x1260, 60 fps, 300 frames (701 KB) | "pull b." | clear glass, 390x420 pt head |
| `assets/heroes/hero-session-pull-b.webp` | Session detail | pull-b | 1170x1260 (67 KB) | "pull b." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-session-legs-a.webp` | Session detail | legs-a | 1170x1260 (72 KB) | "legs a." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-session-legs-a.mp4` | Session detail | legs-a | 1170x1260, 60 fps, 300 frames (731 KB) | "legs a." | clear glass, 390x420 pt head |
| `assets/heroes/hero-session-legs-a.webp` | Session detail | legs-a | 1170x1260 (72 KB) | "legs a." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-session-legs-b.webp` | Session detail | legs-b | 1170x1260 (73 KB) | "legs b." | clear glass, 390x420 pt head |
| `mobile/assets/hero/hero-session-legs-b.mp4` | Session detail | legs-b | 1170x1260, 60 fps, 300 frames (734 KB) | "legs b." | clear glass, 390x420 pt head |
| `assets/heroes/hero-session-legs-b.webp` | Session detail | legs-b | 1170x1260 (73 KB) | "legs b." | clear glass, 390x420 pt head |
