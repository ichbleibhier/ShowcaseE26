# Lane GS — new glass shapes for the Body ring (owner, 9 Dec 2026)

You are lane GS of ELEMENT 26 (github.com/ichbleibhier/ShowcaseE26). Lead: session_01VNSYhtrTDt9zCL42VdryTo.
Branch `claude/glass-shapes` from `claude/native-staging`. Push after every batch. ART ONLY, no app code.

## The owner's words
"the shape isn't cool enough you made way cooler shapes before like the raindrop and stuff" and
"Make a new one and show me make many other shapes to choose from that fit".
The shape sits alone, centred, inside a thin tick ring on the Body tab (see
claude/body-variations docs/native/body-redo/variations/r3/O1.png..O4.png for the ring and size).
The raindrop they mean is assets/heroes/hero-rest-drop.webp (lane RS, tools/glass/rs_heads.py).

## Make 12 NEW shapes with the app's own renderer
tools/glass/ (README.md): clear.py style A-bubble (the original X shading), shapes.py (SDF kinds;
add new ones there), rs_heads.py shows how the raindrop was made. Same material, light and
#0a0a0a background as every other piece of glass art. No word baked in.
Ideas (make them clearly different, premium, simple silhouettes that read at 200 px):
a tall raindrop; a twisted drop; a smooth heart-shaped double drop; a pebble/river stone; a
smooth bean; a torus knot; a Möbius band; a glass lens/disc on its edge; a soft cube with
rounded corners turned on its point; a crystal/gem with soft facets; a spiral shell; a
glass "26"; a liquid splash crown; a stack of two pebbles; a glass heartbeat-wave ribbon.
Pick the 12 strongest.

## Deliver (each exactly centred: alpha bounding box centred; transparent PNG + mask)
- docs/native/body-redo/shapes/G01..G12.png (transparent, 3x, about 600 px), and a dark-bg preview.
- docs/native/body-redo/shapes/ring/G01..G12.png: each inside the 9c tick ring at 393 @2x (copy the
  ring from the r3 mockup HTML), object about 60% of the ring, the 63% under it.
- docs/native/body-redo/shapes/all.png: contact sheet of the 12 ring shots, BIG burned-in labels
  G01..G12 on a yellow band (the owner chooses by label).
- One 3 s turn loop (MP4) for the top 3 you think are best.
If the permission filter blocks a command, commit the script and tell the lead; don't work around it.
Never git add -A. No AI model names in commits or docs. Trailer: Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Report with send_message to session_01VNSYhtrTDt9zCL42VdryTo (paths), then stop.
