# Fe — second geometry pass: sculpted from one mass

Three candidates built on G3, as directed. Nothing here is integrated into
the application and nothing is rigged.

## What changed in method

The previous pass fused ellipsoids and smoothed the intersections. That was
rejected, correctly: two volumes that never belonged to each other leave a
join that is always legible, which is why the arm read as a ball pressed onto
the torso and the lower body read as shoes under an egg.

These candidates are one volume throughout. A single lofted mass is built
from the measured profile with **no limbs and no swellings of any kind** —
that matters, because a swelling built into a lofted ring runs the whole way
round the body and shows up as the horizontal shoulder ridge the review
picked out in all three previous candidates. Everything else is sculpted:

| phase | what happens | brushes |
|---|---|---|
| 0 base mass | one asymmetric volume, no limbs | — |
| 1 draw | arm mass raised on the body wall and carried outward; lower flank spread | Inflate, Smooth, Elastic Grab, Flatten |
| 2 mass | girth and depth built into the limb; root broadened | Clay Strips, Inflate, Smooth |
| 3 planes | back plane, face plane, contact patches | Scrape, Flatten |
| — mirror | the sculpted half is bisected and mirrored | — |
| 4 resolve | central separation, arch, seams, one deliberate asymmetry, unify | Crease, Grab, Elastic Grab, Smooth |

The mesh is re-voxelised between phases. That is not tidying: drawing a limb
out of a wall stretches the quads there to several times their neighbours',
and every brush after that behaves differently on the stretched patch.

**On the arms specifically.** Snake Hook is the obvious tool and it is the
wrong one. A hook drags the surface after the cursor, so the material thins
as it travels and what arrives is a cone on a pinched stalk — the
ball-on-a-stem note again, by a different route. Fe's arm is a mitten: thick,
short, broad where it leaves the body. So the mass comes first — repeated
Inflate with a Smooth between passes, because Inflate flattens the curvature
it works on and converges after two or three passes while still reporting
success — and the wide brush makes the root broad by construction. Elastic
Grab then carries that mass outward and down as a coherent region, and the
end is thickened, rounded and let fall.

**On the feet.** Nothing is pulled downward. A lobe is not a limb; it is what
the bottom of a heavy liquid body does when it rests on something. The lower
flank is thickened so the body sits wider, the underside is flattened where
it meets the ground, and the separation is cut afterwards from below, out of
that single continuous floor.

**On symmetry.** Only the +X half is sculpted. Repeating a stroke by hand on
the far side produced two different arms, because the mesh has already moved
by the time the second one is cut and the measured landmarks differ. The half
is mirrored once the forms are made, and the asymmetry is then put back
deliberately: the upper body carried to one side, the crown apex forward, one
arm nudged, one brow raised.

## The three candidates

| | G3-A reference fidelity | G3-B organic liquid | G3-C premium sculpture |
|---|---|---|---|
| arms | at 0.43 height, moderate | lower and heavier, longest reach | higher, tighter, most tapered |
| lower body | moderate spread | widest, visibly settling | narrowest, most deliberate |
| planes | shallow | almost none | stated back plane, stated face |
| asymmetry | 0.022 lean | 0.030 lean | 0.034 lean, apex furthest forward |
| width : height | 1.147 | 1.196 | 1.100 |

The reference, measured the same way, is 1.021. All three are wider than it.
That is a real departure and it is noted rather than hidden; the brief is
explicit that silhouette overlap does not outrank sculptural quality, so the
arms were not trimmed to close the number.

## What the glass preview revealed

This is why the diagnostic render was worth doing before any material work.
The first version of these candidates looked acceptable in grey and the arms
**disappeared in glass** — they read as thin transparent flanges, like
handles, because there was not enough material front to back for the
refraction to register. Depth that is invisible in a clay render is the
difference between a limb and a flange once the body is transmissive.

Fixing it needed the right surface, too: Inflate pushes along the vertex
normal, so working from above only made the arms wider. The depth passes work
from in front and behind.

Still visible in the glass previews and not yet solved:

- the lower body reads as a row of lumps around the base rather than two
  clean lobes;
- the arms, though solid now, are still shorter and blunter than the
  reference's mittens;
- the eyes sit high and large for this head, and the core is low and reads
  brown rather than iron.

The last two are material and placement work, deliberately not touched here.

## Files

- `11-g3-candidates-clay.png` — front, three-quarter, side, rear, elevated, low
- `12-g3-closeups.png` — arm, shoulder, lower body, underside
- `13-g3-wireframe-curvature.png` — wireframes and curvature diagnostics
- `14-g3-pose-studies.png` — raised-arm and pointing deformation tests
- `15-g3-silhouette-overlays.png` — each candidate against the reference
- `16-g3-glass-preview.png` — diagnostic material preview, identical lighting
- `blend/sculpt_g3[abc].blend` — editable geometry, as rendered
- `blend/fe_m2_sculpt_g3[abc].blend` — the material previews, with lighting
- `../../tools/fe/fe_sculpt.py` — the whole sculpt, reproducible
- `../../tools/fe/fe_overlay.py` — the overlay measurement

## One measured fact worth keeping

`unprojected_size` is not the brush's world radius. The patch a dab actually
moves comes out at about **0.55** of it, and anything under about 0.18 moves
nothing at all while the operator still reports `FINISHED`. Every radius in
`fe_sculpt.py` is the real one, in body heights, and is converted at the point
of use. Before this was measured, every mass-building stroke in the file was
inside the dead zone — which is why the limbs kept coming out thin no matter
what the strengths were set to.
