# Interactive sculpting: capability test

**Result: available.** Every step of the required test passes, in this
container, with no graphics hardware and no display.

## The earlier conclusion was half right

I reported that sculpting was unavailable because
`bpy.ops.sculpt.brush_stroke` fails its poll with "context is incorrect".
That observation was correct but the conclusion drawn from it was too broad.
It is a property of **the `bpy` module**, which has no window manager and
therefore no 3D viewport region, not of Blender. The full Blender application
has both, and it runs here.

## What makes it work

| piece | why |
|---|---|
| Blender **5.3.1** application binary | matches the `bpy` module the other scripts use, so files round-trip |
| `Xvfb` | supplies an X display; there is no monitor |
| Mesa `llvmpipe` (`LIBGL_ALWAYS_SOFTWARE=1`) | supplies OpenGL; there is no GPU, and `libEGL` is absent |
| **not** `--factory-startup` | that flag disables add-ons, and the socket bridge is an add-on |

`mcp-for-blender` installs and runs without being blocked
(`uvx mcp-for-blender install-addon`). Its socket server answers on port 9876
from inside the live session and will execute arbitrary code there, so it
works as a persistent, incremental channel into a Blender that stays open
between commands. `tools/fe/blender_session.py` wraps all of it.

## Three bugs that made it look impossible

Each of these let the operator report `FINISHED` while changing nothing, or
changing everything, which is far more misleading than an error.

1. **`pen_flip` no longer exists** on `OperatorStrokeElement` in Blender 5.
   Passing it raises a `TypeError` during property conversion, so the stroke
   never runs.
2. **Sculpt brushes raycast from the mouse, not from `location`.** With the
   mouse pinned to the centre of the region, all four strokes returned
   `FINISHED` and moved zero vertices. The fix is to project each 3D point
   into the region with `location_3d_to_region_2d` and frame the subject
   first.
3. **Brush radius is in pixels unless it is locked to the scene**, and in
   Blender 5 the world radius lives at
   `tool_settings.sculpt.unified_paint_settings.unprojected_size`, not on the
   brush as `unprojected_radius`. Set on the brush it is silently ignored, so
   a "55" brush swallowed an entire sphere and every vertex moved.

## The test, as required

| step | result |
|---|---|
| connect to a running Blender application | window manager present |
| inspect the live viewport | `VIEW_3D` 1048 x 693, 4 areas |
| select a mesh | `SculptSubject`, 6818 verts |
| establish a valid viewport context | `temp_override(window, area, region)` |
| enter Sculpt Mode | `bpy.context.mode == 'SCULPT'` |
| execute deliberate sculpting | Draw stroke, world radius 0.17, `{'FINISHED'}` |
| inspect from multiple angles | front, three-quarter and side renders |
| save the modified geometry | `sculpted.blend` |
| reopen and render | displacement still 0.0931 after reload |
| **verify the intended region changed** | **61 of 6818 verts moved; max 0.0931 on the struck side, exactly 0.0000 on the far side** |

`00-sculpt-capability-proof.png` is the visual record: top row before, bottom
row after, one deliberate bump on one side and the rest of the sphere
untouched.

## What is still imperfect

The bump is faceted rather than smooth because the stroke was given three
points. A real brush drag emits a point every few pixels, so production
strokes need the path interpolated into many elements before being passed to
the operator. That is a matter of sampling, not of capability.

## Which route to use

Both work and they share one session. Direct scripting is reproducible and
belongs in version control, so geometry that ships should be built that way.
The socket bridge is better for exploratory sculpting, because Blender stays
open between commands and the result can be inspected before the next stroke.
The plan is to sculpt exploratorily over the bridge, then record the strokes
that worked as a script, so any candidate can be rebuilt from source.
