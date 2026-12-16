"""Fe at the sizes he will actually be seen at, on Element 26's own surfaces.

    python3 tools/fe/fe_appscale.py [m1|m2|m3]

A studio render at 860px proves nothing about a 48px avatar. Everything that
makes him read small - how much of the frame he fills, how thick the eye arcs
are, whether the arms survive downsampling - only shows up here.

Element 26 ships dark only; --bg is #0A0A0A and its cards are #141416 and
#1C1C1F. A light surface is included anyway so the character is not locked to
one background if that ever changes.
"""
import bpy, os, sys, math, subprocess
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "build")
SIZES = [48, 64, 96, 128, 192]
SURFACES = [("app-bg", "#0A0A0A"), ("card", "#141416"),
            ("card2", "#1C1C1F"), ("light", "#F2F0EC")]


def render_on(mode, hexc, tag, px=440, samples=80):
    """Render Fe against one surface colour, for real.

    NOT a cut-out composited onto a swatch. Fe is glass: what is behind him
    comes through him, so pasting a transparent render over a light card
    would show a dark-interior character that could not exist on that card.
    Rendering against each surface is the only way the preview tells the
    truth - and it exposes something worth knowing, that his dark interior is
    the dark room behind him and does not survive a light background.

    Blender's transparent film aborts on this scene (it tries to bring up a
    GPU context and there is no libEGL in this container), so this path is
    also the one that actually runs.
    """
    bpy.ops.wm.open_mainfile(filepath=os.path.join(OUT, "fe_%s.blend" % mode))
    sc = bpy.context.scene
    # The master is saved before fe_look applies its render settings, so it
    # comes back with EEVEE selected. EEVEE needs a GPU context and this
    # container has no libEGL, so rendering it aborts the process outright
    # with no Python traceback - which looks like a crash in whatever line
    # ran last rather than a missing one line here.
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 32
    sc.cycles.transmission_bounces = 28
    sc.cycles.volume_bounces = 12
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Base Contrast'
    for nm in ("Sweep", "Backdrop"):
        o = bpy.data.objects.get(nm)
        if o:
            bpy.data.objects.remove(o, do_unlink=True)
    r = int(hexc[1:3], 16) / 255.0
    g = int(hexc[3:5], 16) / 255.0
    b = int(hexc[5:7], 16) / 255.0
    # Linearise: the hex is sRGB, the shader socket is linear.
    def lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    bg = sc.world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (lin(r), lin(g), lin(b), 1.0)
    bg.inputs[1].default_value = 1.0
    sc.cycles.samples = samples
    sc.render.resolution_x = sc.render.resolution_y = px
    cam = sc.camera
    if cam is None:
        cd = bpy.data.cameras.new("Cam"); cd.lens = 90
        cam = bpy.data.objects.new("Cam", cd)
        sc.collection.objects.link(cam); sc.camera = cam
    tgt = Vector((0.0, 0.0, 0.50))
    cam.location = Vector((0.0, -2.72, 0.60))
    cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
    p = os.path.join(OUT, "appscale", "%s_%s.png" % (mode, tag))
    os.makedirs(os.path.dirname(p), exist_ok=True)
    sc.render.filepath = p
    bpy.ops.render.render(write_still=True)
    # Glow at full resolution; added after downsampling it is a coarser,
    # cheaper-looking effect.
    subprocess.run(["convert", p, "(", "+clone", "-black-threshold", "84%",
                    "-blur", "0x12", ")", "-compose", "screen", "-composite",
                    p], check=False)
    print("SURFACE", tag, p)
    return p


def sheet(mode):
    d = os.path.join(OUT, "appscale")
    rows = []
    for sname, hexc in SURFACES:
        full = render_on(mode, hexc, sname)
        cells = []
        for s in SIZES:
            c = os.path.join(d, "c_%s_%s_%d.png" % (mode, sname, s))
            # One-step Lanczos. Scaling in stages softens the eye arcs, and
            # the arcs are the first thing to go at 48px.
            subprocess.run(["convert", full, "-filter", "Lanczos",
                            "-resize", "%dx%d" % (s, s),
                            "-bordercolor", hexc, "-border", "14", c], check=True)
            cells.append(c)
        r = os.path.join(d, "row_%s_%s.png" % (mode, sname))
        subprocess.run(["montage"] + cells + ["-tile", "%dx1" % len(SIZES),
                        "-geometry", "+8+8", "-background", hexc,
                        "-gravity", "center", r], check=True)
        rows.append(r)
    out = os.path.join(d, "appscale_%s.png" % mode)
    subprocess.run(["montage"] + rows + ["-tile", "1x%d" % len(rows),
                    "-geometry", "+0+5", "-background", "#2A2A2A", out], check=True)
    print("APPSCALE", out)


if __name__ == "__main__":
    mode = (sys.argv[1] if len(sys.argv) > 1 else "m2").lower()
    sheet(mode)
