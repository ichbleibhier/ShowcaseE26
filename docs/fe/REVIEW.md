# Fe — production direction, review package

Status: **not approved**. Nothing here has been rigged, animated, given
accessories or integrated. Checkpoint `87f4130` is preserved untouched.

---

## 1. What measuring the reference changed

The previous round was built from verbal interpretations of the reference
rather than from the reference. This round started by flood-filling the
neutral pose away from its background and measuring every scanline of the
resulting mask. Two readings overturned decisions that had been made on
adjectives:

| | believed | measured |
|---|---|---|
| width : height | 0.895 (narrow) | **1.011** (square in the box) |
| arms peak at | 0.40 of height | **0.46**, and they are the widest part of him |
| body widest at | the arms | **0.56**, just below them |

The 0.895 figure came from a brightness threshold that had silently dropped
the arms, which are dimmer than the body. The previous build was made *wider
than tall* on the strength of a measurement of the wrong thing. The profile
is now a table of measured half-widths, interpolated with Catmull-Rom; linear
interpolation into a zero-radius crown is what produced the chess-pawn head
in the first attempt this round.

## 2. Three constructions, judged in clay first

| | construction | result |
|---|---|---|
| **A** | metaball blob — the method every earlier version used, kept as a control | a smooth egg with two spurs; no feet, no arch |
| **B** | skeleton with the Skin modifier | lumpy and faceted; the arms come out as spheres stuck on |
| **C** | quad rings lofted into one surface, arms swollen out of the rings | the only one that reproduces the silhouette |

The silhouette overlays settle it: A and B miss the arms and the feet
entirely, C lands on them. Because C's arms are the *same ring of vertices*
as the torso there is no join to look glued, and the topology is clean quads
a rig can deform.

**True brush sculpting was attempted and does not work in this environment.**
`bpy.ops.sculpt.brush_stroke` fails its poll with "context is incorrect"
because it needs a 3D viewport region and the `bpy` module has no window
manager to supply one. Brush assets themselves load fine. Rather than move
vertices with arithmetic and call the result a sculpt, slot A carries the
incumbent construction so the comparison has an honest control.

## 3. Materials: physical accuracy was the problem, as the brief said

The three treatments share one geometry and one camera.

- **M1, honest thick glass.** A sphere behind half a unit of IOR 1.45 glass
  is magnified and bent into a kidney. The three-quarter view in
  `04-material-comparison.png` shows the core as an unmistakable bean. This
  is the melted-potato failure, reproduced deliberately, and it is caused by
  correct physics.
- **M2, art-directed refraction.** Blender's Light Path node reports whether
  the ray being shaded came straight from the camera, and IOR is an ordinary
  input socket, so the two are wired together: the camera sees the body at
  IOR 1.045 and **the core stays a sphere**, while every other ray still
  refracts at 1.45, so the body still behaves like glass to the environment,
  to its own caustics and to itself. Reflections, Fresnel and absorption are
  untouched.
- **M3, film-character.** M2 plus internal scatter and a brighter interior.
  Lighter and friendlier, but washed out; the core loses contrast against the
  body and the belly weight goes with it.

Two further findings worth keeping:

- **Absorption colour, not density, is the control.** Cycles absorbs in
  proportion to `(1 - colour)`. At the near-white tint used in the previous
  round, density could be raised twentyfold and change nothing visible — a
  sweep from 0.16 to 3.0 produced five identical images.
- **Every emitter is a bent strip with its brightness faded to zero at the
  edges.** A uniformly bright panel reflects as a hard-edged white rectangle
  however far it is curved.

## 4. Independent review

Two reviewers saw the reference and the candidates under neutral labels, were
not told how any was made, which was newest or which was preferred, and did
not see each other's findings.

**They agreed on:**

- The geometry ranking, decisively — C first, by a wide margin. One called
  it "the only one that reproduces the concept silhouette" and specifically
  credited the concave underarm hollow with making the arm read as grown
  rather than glued.
- M1 last, disqualified on the deformed core.
- A **glass foot ring** at the base — "a vase base", "a snow-globe base" —
  as the single cheapest-looking detail.
- **Hard white rectangular reflections**, one of them lying across an eye.
- The core reading as "a dusty marble" or "a cheap ceramic bead" rather than
  iron, with a pink cast.
- The eyes being too thick and too neon, needing tapered tips and warm cream
  rather than yellow.

**They disagreed on the winner:** one ranked M2 first for its dark face field
and clean sphere, the other ranked M3 first for warmth and put M2 second as
"the wrong character in the right shape" — too close to polished black
chrome.

**The most valuable single finding** came from one reviewer and I had missed
it: the dark field the eyes read against was *a reflection of the dark room*,
not a feature of the character. Turn him or let him gesture and the darkness
slides off his face, taking the eyes' backing with it. For a character that
is going to point, wave and cheer, that is a defect rather than a look.

## 5. What changed after the review

| finding | fix |
|---|---|
| dark face field belongs to the room | a soft absorbing volume **inside his head**, density falling off from the centre so it has no edge. It rotates with him. |
| glass foot ring | the profile now curls under at the base; contact is a rounded lobe, not a cut rim with a disc beneath |
| rectangular reflections | emitter brightness fades to zero at every card edge — no edge, no rectangle |
| core is a dusty marble | noise scales raised and bump strength roughly doubled; oxide desaturated to kill the pink |
| eyes too thick, merge at 64px | tube radius 0.013 → 0.0105, moved further apart |
| M2 too chrome | absorption lightened; the darkening is now done by the internal field, which is local, instead of by absorption, which is global |

One fix exposed a second bug worth recording: thresholding the bloom pass
channel by channel keeps red on a warm highlight and discards green and blue,
so the first attempt gave the eyes a pink halo. Isolating bright areas by
raising the image to a power preserves the hue.

## 6. Recommendation

**Proceed with geometry C and the M2 material, as revised.** The reasoning:

1. Geometry is not a close call. Both reviewers ranked C first independently
   and the overlays agree.
2. The ray-dependent IOR is the only one of the three treatments that keeps
   the core spherical, and the core is load-bearing for the character's
   identity. M3 keeps it too but loses the belly weight.
3. M2's remaining weakness — coldness — was a side effect of using absorption
   to darken the whole body. With the darkness moved inside the head, the
   body can be lighter and warmer without the face losing its backing, which
   is the revision above.

**Still open, and I would not call the character finished until they are
settled:**

- The arms read as paddles in clay but one reviewer judged that in the glass
  render they read as "folded fabric or tent flaps" with nothing to animate.
  I think this is partly real: the arms need a more defined wrist and a
  rounder tip before they can convincingly point.
- The lower lobes read front and rear but not in profile, where the base is
  still a continuous skirt.
- On a light background the silhouette dissolves — the glass is close to the
  background value and only the eyes and core survive. Element 26 ships dark
  only, so this is not blocking, but Fe is currently a dark-UI character.
- The app-scale thumbnails sit on their render background rather than being
  cut out, so they show as tiles. Transparent-film rendering aborts in this
  container (no libEGL for the GPU context EEVEE wants), and compositing a
  cut-out over a card would misrepresent a refractive character anyway. A
  real in-app asset needs this solved.
