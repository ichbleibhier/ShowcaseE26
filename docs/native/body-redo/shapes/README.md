# Body ring: 12 new glass shapes (G01-G12)

Pick by label. `all.png` = the 12 inside the 9c tick ring (labels burned in), `ring/GNN.png` = each alone
(393 pt at 2x, object alpha box 180 pt = 60% of the 300 pt ring, centred on the ring centre, 63% under it),
`preview.png` = the plain stills on #0a0a0a.

| | shape | | | shape |
|---|---|---|---|---|
| G01 | tall raindrop | | G07 | Möbius band |
| G02 | twisted drop (three soft flutes, half a twist) | | G08 | glass lens on its edge |
| G03 | heart-shaped double drop | | G09 | soft cube standing on a point |
| G04 | river pebble | | G10 | two pebbles stacked |
| G05 | bean | | G11 | spiral shell |
| G06 | (2, 5) torus knot | | G12 | glass "26" |

Files: `GNN.png` transparent 600 x 600 (3x of a 200 pt box), alpha bounding box centred (within 0.5 px);
`GNN-mask.png` its silhouette mask. Same renderer, A-bubble material, studio light and tint as all other glass
(clear.render_clear_sprite); no word baked in. No contact shadow baked in, so the box stays centred.

Turn loops (3 s, 30 fps, seamless, #0a0a0a, H.264) for the three I think are strongest:
`turns/G03-turn.mp4` heart, `turns/G02-turn.mp4` twisted drop, `turns/G06-turn.mp4` torus knot.

Regenerate (tools/glass): `python3 gs_shapes.py stills OUT`, `python3 gs_shapes.py sheets OUT <this dir>`,
`python3 gs_shapes.py turn OUT <this dir>/turns G03 G02 G06`. New SDF kinds are in shapes.py
(tdrop, heart, pebble, tknot, scube, gem, shell, glyph). A soft gem was tried and dropped: its flat facets read as dull plastic in this material.

## G06-vibrant (owner request: the rainbow look of the rest raindrop)
`G06-vibrant.png` (+ `-mask.png`): the same knot, the same 600 x 600 transparent centred box. `ring/G06-vibrant.png`,
`turns/G06-vibrant-turn.mp4` (3 s, 30 fps, #0a0a0a), `G06-compare.png` = raindrop | G06 now | G06 vibrant.
How: the raindrop's colour comes from refraction, not the surface. The glass bends the bright cream word behind it
and splits red, green and blue, so every bright edge gets red/yellow and cyan/blue fringes. G06-vibrant does the
same over a hidden cream backdrop (two heavy rounded blocks; bars for G07 and G08). Only the glass pixels are
kept, so no word or backdrop is in the file. The colour split is widened (index 1.24 to 1.46, against
1.325 / 1.35 / 1.375 in the hero) and traced as 7 wavelengths, each on its own path through the glass. With only
3 samples, solid green/blue specks appeared wherever red and blue landed either side of a backdrop edge. The glass is opaque in the PNG: it carries its own dark interior, so on a light page it stays dark glass.
`python3 gs_shapes.py vibrant OUT <this dir>` regenerates all four.

## All twelve in the vibrant material
`GNN-vibrant.png` (+ `-mask.png`) for G01-G12, the same 600 x 600 centred box. `before-after-1.png` (G01-G06) and
`before-after-2.png` (G07-G12): before | vibrant per row. `all-vibrant.png`: the 12 in the tick ring, labelled
(each alone in `ring/GNN-vibrant.png`). Regenerate: `python3 gs_shapes.py vibrant-all OUT <this dir>`.
Honest notes: G07 (Möbius) stays mostly silver, because its wide flat faces reflect more than they bend the light
behind them. G09 shows a broad green-cyan sweep across one flat face (a smooth gradient, not a speck). At the G06
crossing (top right) a soft blue tint remains where the strands overlap; the hard green and blue speck is gone.
