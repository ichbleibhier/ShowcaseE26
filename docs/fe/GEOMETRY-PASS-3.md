# Fe — geometry pass 3

Development pass following *FE — Geometry Review and Next Development Pass*.
G3 was the stated foundation. Nothing here has been integrated into the
application and no rigging has been started.

## What changed, and why

The review's four substantive notes were the egg-shaped head and torso, the
visible horizontal shoulder ridge, the arms that read as balls pressed onto
the body, and the feet that read as shoes. Four separate attempts to fix
those with sculpt brushes alone failed, each in a different way, and the
reason turned out to be structural rather than a matter of tuning.

**A brush cannot grow a limb out of a finished body.** Measured, in this
scene:

| approach | what arrives |
|---|---|
| Inflate a dome, then Elastic Grab it outward | a sphere joined to the body by a neck — the ball-and-stalk the review named |
| Inflate a *wider* dome, so the root flares | two spheres: the pull takes one out of the middle of the other |
| Clay Strips along the limb's path | nothing at all; it is a filling brush and will not carry material past the end of the form |
| Elastic Grab in short repeated steps | a limb, but one that cannot be told apart from the shoulder it came from |

Smoothing the junction afterwards does not rescue any of them: a smoothing
pass with a radius larger than the limb does not blend the limb, it removes
it. One pass of this work came back pixel-identical to the previous one
because a six-iteration smoothing modifier at the end was erasing every
shallow form that had just been cut.

**So the limbs are now part of the volume from the start.** Fe is built as a
skeleton — a spine, two arm curves, two contact lobes — thickened into a
single implicit surface, which is then voxel-remeshed and sculpted. The
union of implicit volumes is smooth everywhere by construction. There is no
seam to hide, no intersection to smooth out, and no horizontal shoulder
ridge, because nothing is ever joined to anything. That is also, literally
rather than aspirationally, one living volume of liquid.

The sculpt brushes now do the work they are actually good at: stating the
back plane, cutting the valley between the two contact lobes, pressing the
hands flat, settling the whole form.

The asymmetry is in the skeleton — different arm heights, drops and reaches
on the two sides — rather than applied to a mirrored mesh afterwards. The
old symmetry-breaking pass (a grab that carried the upper body sideways, one
at the apex, an inflated lump on one temple) is gone; the apex grab was what
pulled the crown into the lopsided point visible in every earlier candidate.

## What the reference actually says

Three separate measurements of the approved reference were wrong in the same
way: **a silhouette mask is not a body profile.**

- The widening below z = 0.20 is the two feet standing side by side. Spun
  round the axis it became a flared skirt with a horizontal lip — a lamp
  base.
- The bulge between z = 0.32 and z = 0.56 is **the arms**, hanging. Spun
  round the axis it made the torso as wide at the shoulder as the whole
  figure should be, at which point an arm of honest length has nowhere to
  protrude to and sinks back into the body.

The overlay against the reference also settled the arms' gesture, which no
previous pass had right: they leave the body high, near the shoulder of the
dome, and *hang* — out a little and then down the flank to about a third of
the height. Every earlier version had them sticking out sideways at
mid-body.

For a hanging arm to read there has to be air between it and the flank, and
an implicit surface gives none — two volumes closer than about one and a
half radii merge. The reference resolves this by having a narrower body than
its silhouette suggests. The torso here is the body only; the feet and the
arms add their own width, as they do in the drawing.

## Measured facts worth keeping

- **Elastic Grab's `elastic_deform_volume_preservation` is a gain control,
  not a finishing touch.** At a fixed path the same stroke moves the surface
  0.82 at 0.0, 0.50 at 0.30, 0.42 at 0.45, 0.29 at 0.60 and 0.17 at 0.70.
  At 0.78 with `GRAB_BISCALE` it moves it 0.012 — which is why a great deal
  of stroke tuning produced arms that did not exist.
- A metaball `BALL` does not put its surface at its radius: an isolated
  element at threshold 0.6 and stiffness 2.0 gives a sphere of 0.575 R, and
  inside a densely sampled chain it settles near 0.70 R.
- The spine must carry the **inscribed** radius, not the profile half-width.
  A sphere of the profile's own radius sitting at z = 0.96 reaches up to
  z = 1.15, so a spine built straight off the profile grows a tall ovoid
  crown however the profile is drawn. This is the difference between a dome
  and an egg.
- A brush radius below about 0.18 world units moves nothing while still
  reporting `FINISHED`; the painted patch is about 0.55 × `unprojected_size`.
- `mouse_event` in an `OperatorStrokeElement` must carry the real cursor
  position. Zeroed, every stroke reports `FINISHED` and moves no vertices.

## Candidates

All three are built from the same skeleton code with different numbers, and
differ in form rather than in dimension.

| | reading | crown | arms | lobes |
|---|---|---|---|---|
| **G3-A** | reference fidelity | as measured | hang from 0.62 to 0.32 | moderate |
| **G3-B** | organic liquid | 0.90 — lower and wider | lower, longer, heavier; more sag | broad |
| **G3-C** | premium character sculpture | 1.12 — taller, carried forward | higher, shorter, tighter; most lean | narrow |

Measured against the reference width:height of 1.011 — **G3-A 0.932**,
**G3-B 1.005**, **G3-C 0.880**. Depth, front to back: 0.579, 0.612, 0.544.
(The commit message for this pass quotes 0.987 and 0.874 for G3-B and G3-C
from an earlier build; the figures here are the ones the delivered models
measure.)

## Honest assessment

The structural complaints from the last review are addressed: the shoulder
ridge is gone, the arms are continuous with the body and read as limbs, the
lower body divides into two contact lobes rather than standing on shoes, and
nothing in the model is a fused primitive.

The torso is still closer to a smooth ovoid than to a designed character
form. The reference's proportion is met (G3-A measures 0.93 wide against the
reference's 1.01, where the previous delivery measured 1.15) but the body
itself has little sculptural incident, and the hands are rounded rather than
expressive. That is the next thing to work on, and it is a question of
design intent rather than of technique — the technique now does what it is
asked to.

## Files

- `tools/fe/fe_sculpt.py` — skeleton, implicit body, sculpt phases, renders
- `tools/fe/fe_overlay.py` — silhouette overlays against the reference
- `tools/fe/blender_session.py` — the live Blender harness
- `docs/fe/blend/` — editable `.blend` for each candidate, plus the
  liquid-glass material preview files
- sheets `11`–`16` in this directory
