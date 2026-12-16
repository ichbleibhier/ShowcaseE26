"""Render Fe from the master. Turnaround angles, on the app's own background.

    python3 tools/fe/fe_render.py --fast                 # 640px, few samples
    python3 tools/fe/fe_render.py --angles front,q34     # just these
    python3 tools/fe/fe_render.py                        # full quality sheet
"""
import bpy, math, os, sys, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
MASTER = os.path.join(HERE, "build", "fe_master.blend")
OUT = os.path.join(HERE, "build", "renders")

# name -> (azimuth degrees around him, elevation degrees, distance)
ANGLES = {
  "front":   (  0,  7, 4.1),
  "q34":     ( 35,  7, 4.1),
  "side":    ( 90, 10, 4.6),
  "q34back": (145, 12, 4.6),
  "back":    (180, 12, 4.6),
  "top":     (  0, 62, 4.4),
  "closeup": ( 18,  8, 2.9),
  "eye":     (  4, 14, 1.45),   # the face, for eye geometry and material
  "core":    (  0,  2, 1.70),   # the iron, through the glass
}

def place(cam, az, el, dist):
    a, e = math.radians(az), math.radians(el)
    cam.location = (dist * math.sin(a) * math.cos(e),
                    -dist * math.cos(a) * math.cos(e),
                    0.47 + dist * math.sin(e))

def bloom(path):
    """A soft halo around the brightest parts, added after the render.

    Cycles has no bloom of its own, and without one the eyes read as marks
    painted on the glass rather than as something lit from inside. Done here
    rather than in Blender's compositor because that API moved in 5.x; in the
    app this is a runtime effect anyway, so it belongs outside the master.
    Highlights are pulled out, blurred wide, and screened back over."""
    try:
        subprocess.run([
            "convert", path,
            "(", "+clone", "-fill", "black", "-colorize", "100", ")",
            "-delete", "1",
            "(", "+clone", "-black-threshold", "90%", "-blur", "0x11", ")",
            "-compose", "screen", "-composite", path
        ], check=True, capture_output=True)
    except Exception as e:
        print("bloom skipped:", e)


def main():
    argv = sys.argv[1:]
    fast = "--fast" in argv
    prev = "--preview" in argv
    want = None
    if "--angles" in argv:
        want = argv[argv.index("--angles") + 1].split(",")
    bpy.ops.wm.open_mainfile(filepath=MASTER)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.use_denoising = True
    if prev:
        # Cheap enough to run after every tweak: a look, not a deliverable.
        sc.cycles.samples = 24
        sc.render.resolution_x = sc.render.resolution_y = 400
        # A shell is two surfaces per crossing, so a low transmission limit
        # reads as milky grey rather than clear - a preview artefact that
        # looks exactly like a material fault.
        sc.cycles.max_bounces = 26
        sc.cycles.transmission_bounces = 24
        sc.cycles.volume_bounces = 10
    elif fast:
        sc.cycles.samples = 48
        sc.render.resolution_x = sc.render.resolution_y = 640
        sc.cycles.max_bounces = 16
        sc.cycles.transmission_bounces = 12
    else:
        # 160 is where the denoiser stops finding anything more in this scene;
        # 320 doubled the time for no visible difference on a body this smooth.
        sc.cycles.samples = 160
        sc.render.resolution_x = sc.render.resolution_y = 900
    # THE DARK ENVIRONMENT, for the app. Same character, same dome - the dome
    # is what makes glass look like glass and it never comes out - but dimmed,
    # and with the sweep taken down to the app's own background so the frame
    # reads black while he stays lit.
    if "--dark" in argv:
        dome = bpy.data.objects.get("Fe_Dome")
        if dome:
            nt = dome.data.materials[0].node_tree
            em = next(n for n in nt.nodes if n.type == 'EMISSION')
            em.inputs["Strength"].default_value = 0.42
            ramp = next(n for n in nt.nodes if n.type == 'VALTORGB')
            ramp.color_ramp.elements[0].color = (0.010, 0.011, 0.014, 1.0)
            ramp.color_ramp.elements[1].color = (0.62, 0.60, 0.58, 1.0)
        sweep = bpy.data.objects.get("Fe_Sweep")
        if sweep:
            b = sweep.data.materials[0].node_tree.nodes["Principled BSDF"]
            b.inputs["Base Color"].default_value = (0.0045, 0.0045, 0.005, 1.0)
            b.inputs["Roughness"].default_value = 0.55
        OUT_DIR = os.path.join(OUT, "dark")

    # A NEUTRAL ROOM FOR INSPECTION. Cinematic light flatters; faults hide in
    # it. This is the same character under even grey illumination, which is
    # where bad geometry and a cheap material have nowhere to go.
    elif "--neutral" in argv:
        for ob in list(bpy.data.objects):
            if ob.name.startswith(("Fe_Rim", "Fe_Key", "Fe_Fill", "Fe_Back", "Fe_Pool")):
                bpy.data.objects.remove(ob, do_unlink=True)
        w = bpy.context.scene.world
        w.node_tree.nodes.clear()
        o = w.node_tree.nodes.new("ShaderNodeOutputWorld")
        b = w.node_tree.nodes.new("ShaderNodeBackground")
        b.inputs["Color"].default_value = (0.42, 0.43, 0.45, 1.0)
        b.inputs["Strength"].default_value = 1.0
        w.node_tree.links.new(b.outputs[0], o.inputs["Surface"])
        OUT_DIR = os.path.join(OUT, "neutral")
    else:
        OUT_DIR = OUT
    os.makedirs(OUT_DIR, exist_ok=True)

    # ON TRANSPARENCY, which is how he actually ships. The app composites him
    # over its own interface, so the honest preview is an alpha render laid on
    # a real screen - not a render of him standing in a dark room that happens
    # to be the same colour as the app.
    if "--transparent" in argv:
        sc.render.film_transparent = True
        for n in ("Fe_Sweep",):
            o = bpy.data.objects.get(n)
            if o: o.hide_render = True
        OUT_DIR = os.path.join(OUT, "alpha")
        os.makedirs(OUT_DIR, exist_ok=True)

    cam = bpy.data.objects["Fe_Cam"]
    for name, (az, el, dist) in ANGLES.items():
        if want and name not in want:
            continue
        place(cam, az, el, dist)
        sc.render.filepath = os.path.join(OUT_DIR, name + ".png")
        bpy.ops.render.render(write_still=True)
        bloom(sc.render.filepath)
        print("RENDERED", name)

if __name__ == "__main__":
    main()
