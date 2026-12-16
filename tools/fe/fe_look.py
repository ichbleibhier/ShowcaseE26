"""Fe's materials and light, built on an approved geometry checkpoint.

    python3 tools/fe/fe_look.py m1|m2|m3 [--big]

Geometry is fixed (proto_c.blend) so that what changes between runs is the
look and nothing else. Three treatments:

  m1  OPTICAL     honest thick glass. Real IOR, no tricks. The control.
  m2  DIRECTED    the same glass, with refraction turned down for camera rays
                  only, so the iron core keeps its shape.
  m3  FILM        m2 plus a lit interior and a stronger rim: appeal first.

WHY REFRACTION IS DRIVEN BY RAY TYPE. A sphere behind half a unit of IOR 1.45
glass is magnified and bent into a kidney - which is why the core kept
rendering as a melted potato no matter what was done to the metal. Blender's
Light Path node reports whether the ray being shaded came straight from the
camera, and IOR is an ordinary input socket, so the two can be wired together:
the camera sees the body at IOR ~1.05 and the core stays a sphere, while every
other ray still refracts properly and the body still behaves like glass to the
environment, to its own caustics and to itself. Reflections, Fresnel and
absorption are untouched. This is the "reduced internal refraction" the brief
asks for, and it is the standard way animated films keep a face readable
through a transparent character.

LIGHT. Every emitter here is curved. A flat rectangle reflected in a curved
body gives a hard-edged rectangular blaze, which is the single loudest CGI
tell in the earlier renders; a cylindrical strip gives a highlight that tapers
off along its length the way a real softbox bent round a subject does.
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fe_anatomy import CORE, EYES

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "build")
E26_DARK = (0.0392, 0.0392, 0.0392, 1.0)


def n(nt, t, **kw):
    x = nt.nodes.new(t)
    for k, v in kw.items():
        setattr(x, k, v)
    return x


# --------------------------------------------------------------------- glass
def glass(mode):
    m = bpy.data.materials.new("Fe_Glass")
    m.use_nodes = True
    nt = m.node_tree
    out = nt.nodes["Material Output"]
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.965, 0.962, 0.958, 1.0)
    b.inputs["Roughness"].default_value = 0.035
    b.inputs["Transmission Weight"].default_value = 1.0
    b.inputs["Metallic"].default_value = 0.0
    if "Coat Weight" in b.inputs:
        b.inputs["Coat Weight"].default_value = 0.22
        b.inputs["Coat Roughness"].default_value = 0.06

    if mode == "m1":
        b.inputs["IOR"].default_value = 1.45
    else:
        # Camera rays see almost no bending; everything else sees real glass.
        lp = n(nt, "ShaderNodeLightPath")
        mr = n(nt, "ShaderNodeMapRange")
        mr.inputs["From Min"].default_value = 0.0
        mr.inputs["From Max"].default_value = 1.0
        mr.inputs["To Min"].default_value = 1.45   # ray did not come from the camera
        mr.inputs["To Max"].default_value = 1.045  # ray came straight from the camera
        nt.links.new(lp.outputs["Is Camera Ray"], mr.inputs["Value"])
        nt.links.new(mr.outputs["Result"], b.inputs["IOR"])

    # Thickness-dependent darkening. Cycles absorbs in proportion to
    # (1 - colour), so the COLOUR is the control and the density only scales
    # it; authored near-white, absorption does nothing at any density.
    va = n(nt, "ShaderNodeVolumeAbsorption")
    if mode == "m3":
        va.inputs["Color"].default_value = (0.42, 0.47, 0.56, 1.0)
        va.inputs["Density"].default_value = 1.35
        sc = n(nt, "ShaderNodeVolumeScatter")
        sc.inputs["Color"].default_value = (1.0, 0.88, 0.72, 1.0)
        sc.inputs["Density"].default_value = 0.22
        sc.inputs["Anisotropy"].default_value = 0.55
        mix = n(nt, "ShaderNodeAddShader")
        nt.links.new(va.outputs[0], mix.inputs[0])
        nt.links.new(sc.outputs[0], mix.inputs[1])
        nt.links.new(mix.outputs[0], out.inputs["Volume"])
    else:
        va.inputs["Color"].default_value = (0.40, 0.45, 0.545, 1.0)
        va.inputs["Density"].default_value = 1.7
        nt.links.new(va.outputs[0], out.inputs["Volume"])
    return m


# ---------------------------------------------------------------------- core
def core(mode):
    """A sphere of cast iron, authored on its own before it is judged
    through anything. Transmission lifts and warms whatever sits behind it,
    so these values are cooler and darker than iron really is."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=64,
                                         radius=CORE["radius"],
                                         location=CORE["centre"])
    ob = bpy.context.active_object
    ob.name = "Fe_Core"
    bpy.ops.object.shade_smooth()
    m = bpy.data.materials.new("Fe_Iron")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Metallic"].default_value = 1.0
    tex = n(nt, "ShaderNodeTexCoord")
    # Three scales of noise: the broad unevenness of a cast surface, its
    # tooth, and the fine grain that catches a highlight.
    ramps = []
    for name, scale, det in (("broad", 3.0, 2.0), ("tooth", 26.0, 4.0), ("fine", 150.0, 2.0)):
        t = n(nt, "ShaderNodeTexNoise")
        t.inputs["Scale"].default_value = scale
        t.inputs["Detail"].default_value = det
        nt.links.new(tex.outputs["Object"], t.inputs["Vector"])
        ramps.append(t)
    mr = n(nt, "ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.30
    mr.inputs["From Max"].default_value = 0.72
    mr.inputs["To Min"].default_value = 0.19
    mr.inputs["To Max"].default_value = 0.60
    nt.links.new(ramps[1].outputs["Fac"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], b.inputs["Roughness"])
    cr = n(nt, "ShaderNodeValToRGB")
    cr.color_ramp.elements[0].color = (0.128, 0.122, 0.118, 1.0)   # bare iron
    cr.color_ramp.elements[0].position = 0.34
    cr.color_ramp.elements[1].color = (0.355, 0.228, 0.130, 1.0)   # warm oxide
    cr.color_ramp.elements[1].position = 0.74
    nt.links.new(ramps[0].outputs["Fac"], cr.inputs["Fac"])
    nt.links.new(cr.outputs["Color"], b.inputs["Base Color"])
    bp1 = n(nt, "ShaderNodeBump")
    bp1.inputs["Strength"].default_value = 0.26
    nt.links.new(ramps[1].outputs["Fac"], bp1.inputs["Height"])
    bp2 = n(nt, "ShaderNodeBump")
    bp2.inputs["Strength"].default_value = 0.09
    nt.links.new(ramps[2].outputs["Fac"], bp2.inputs["Height"])
    nt.links.new(bp1.outputs["Normal"], bp2.inputs["Normal"])
    nt.links.new(bp2.outputs["Normal"], b.inputs["Normal"])
    ob.data.materials.append(m)

    # A small warm source that lights the core and nothing else, so it reads
    # as substantial rather than as a shadow seen through a window.
    d = bpy.data.lights.new("CoreGlow", 'POINT')
    d.energy = 1.9 if mode != "m3" else 3.0
    d.color = (1.0, 0.80, 0.56)
    d.shadow_soft_size = 0.22
    g = bpy.data.objects.new("CoreGlow", d)
    g.location = (CORE["centre"][0] - 0.30, CORE["centre"][1] - 0.34,
                  CORE["centre"][2] + 0.30)
    bpy.context.collection.objects.link(g)
    return ob


# ---------------------------------------------------------------------- eyes
def eyes(mode):
    """Warm arcs opening upward, built as metaball chains.

    A bevelled curve tapers to a point at each end and reads as a stroke of
    paint; a chain of overlapping balls has constant thickness and a
    hemispherical cap, which is what makes them look like warm tubes sitting
    inside him. The pair is deliberately unmatched - in the reference the
    left arc is wider and flatter than the right."""
    mb = bpy.data.metaballs.new("Fe_EyesMB")
    mb.resolution = 0.005
    mb.render_resolution = 0.004
    ob = bpy.data.objects.new("Fe_Eyes", mb)
    bpy.context.collection.objects.link(ob)
    for sgn, span, lift in ((-1.0, EYES["span_l"], EYES["lift_l"]),
                            (1.0, EYES["span_r"], EYES["lift_r"])):
        cx = sgn * EYES["dx"]
        for i in range(13):
            t = i / 12.0
            u = (t - 0.5) * 2.0
            x = cx + u * span * 0.5
            z = EYES["z"] + lift * (1.0 - u * u) - lift * 0.5
            e = mb.elements.new(type='BALL')
            e.co = (x, EYES["y"] + abs(u) * 0.018, z)
            e.radius = EYES["tube"] * 1.9
    bpy.context.view_layer.update()
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.convert(target='MESH')
    ob = bpy.context.active_object
    if len(ob.data.vertices) == 0:
        raise SystemExit("eyes tessellated to nothing")
    bpy.ops.object.shade_smooth()
    m = bpy.data.materials.new("Fe_Eye")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    e = n(nt, "ShaderNodeEmission")
    # Warm ivory, NOT white. Pushed past 1.0 on all three channels it clips to
    # a white LED strip whatever colour it was authored.
    e.inputs["Color"].default_value = (1.0, 0.715, 0.355, 1.0)
    e.inputs["Strength"].default_value = 3.4 if mode != "m3" else 4.2
    o = n(nt, "ShaderNodeOutputMaterial")
    nt.links.new(e.outputs[0], o.inputs["Surface"])
    ob.data.materials.append(m)
    return ob


# --------------------------------------------------------------------- light
def strip(name, loc, rot, w, h, energy, colour, bend=0.55):
    """A softbox bent round the subject. The bend is the whole point: a flat
    card reflects as a hard rectangle, a cylindrical section reflects as a
    highlight that tapers away at both ends."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    cols, rows = 24, 3
    vs = []
    for j in range(rows):
        row = []
        for i in range(cols):
            u = (i / (cols - 1) - 0.5) * w
            v = (j / (rows - 1) - 0.5) * h
            # Wrap the card round an arc rather than tilting a flat panel:
            # curvature along its length is what turns a rectangular blaze
            # into a highlight that tapers away at both ends.
            ang = (u / (w * 0.5)) * bend
            row.append(bm.verts.new((math.sin(ang) * (w * 0.5) / max(bend, 1e-6),
                                     v,
                                     (math.cos(ang) - 1.0) * (w * 0.5) / max(bend, 1e-6))))
        vs.append(row)
    for j in range(rows - 1):
        for i in range(cols - 1):
            bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]))
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    ob.location = loc; ob.rotation_euler = rot
    bpy.context.collection.objects.link(ob)
    m = bpy.data.materials.new(name + "_M"); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    em = n(nt, "ShaderNodeEmission")
    em.inputs["Color"].default_value = colour
    em.inputs["Strength"].default_value = energy
    o = n(nt, "ShaderNodeOutputMaterial")
    nt.links.new(em.outputs[0], o.inputs["Surface"])
    me.materials.append(m)
    ob.visible_camera = False
    return ob


def stage(mode, neutral=False):
    sc = bpy.context.scene
    w = sc.world or bpy.data.worlds.new("W")
    sc.world = w
    w.use_nodes = True
    wnt = w.node_tree
    bg = wnt.nodes["Background"]
    if neutral:
        bg.inputs[0].default_value = (0.22, 0.22, 0.225, 1.0)
        bg.inputs[1].default_value = 1.0
        return
    bg.inputs[0].default_value = E26_DARK
    bg.inputs[1].default_value = 0.55
    # Champagne key and a restrained cool fill, both curved.
    strip("Key", (-1.55, -1.45, 1.35), (math.radians(62), 0, math.radians(-38)),
          2.1, 0.75, 46.0, (1.0, 0.885, 0.735, 1.0), bend=1.15)
    strip("RimL", (-1.35, 1.25, 0.95), (math.radians(76), 0, math.radians(-146)),
          2.4, 0.42, 34.0, (1.0, 0.93, 0.84, 1.0), bend=1.35)
    strip("RimR", (1.45, 1.05, 0.80), (math.radians(78), 0, math.radians(146)),
          2.0, 0.38, 22.0, (0.80, 0.875, 1.0, 1.0), bend=1.35)
    strip("Fill", (2.0, -1.35, 0.55), (math.radians(80), 0, math.radians(56)),
          1.7, 0.95, 5.5, (0.84, 0.90, 1.0, 1.0), bend=0.9)
    strip("Under", (0.0, -0.55, -0.22), (0, 0, 0),
          1.5, 1.1, 2.2, (1.0, 0.90, 0.78, 1.0), bend=0.7)
    # A dome of dim light the body can actually be made of. Clear glass in a
    # dark room reflects only the lamps and comes out looking like chrome;
    # something large and softly graded to refract is what makes it read as
    # glass at all. Invisible to the camera, so it never becomes a backdrop.
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=7.5)
    dome = bpy.context.active_object
    dome.name = "Dome"
    dome.visible_camera = False
    dm = bpy.data.materials.new("DomeM"); dm.use_nodes = True
    dnt = dm.node_tree; dnt.nodes.clear()
    grad = n(dnt, "ShaderNodeTexGradient", gradient_type='SPHERICAL')
    tc = n(dnt, "ShaderNodeTexCoord")
    ramp = n(dnt, "ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.10, 0.11, 0.135, 1.0)
    ramp.color_ramp.elements[1].color = (1.0, 0.94, 0.86, 1.0)
    em = n(dnt, "ShaderNodeEmission")
    em.inputs["Strength"].default_value = 0.88
    do = n(dnt, "ShaderNodeOutputMaterial")
    sep = n(dnt, "ShaderNodeSeparateXYZ")
    mrz = n(dnt, "ShaderNodeMapRange")
    mrz.inputs["From Min"].default_value = -6.0
    mrz.inputs["From Max"].default_value = 5.0
    dnt.links.new(tc.outputs["Object"], sep.inputs["Vector"])
    dnt.links.new(sep.outputs["Z"], mrz.inputs["Value"])
    dnt.links.new(mrz.outputs["Result"], ramp.inputs["Fac"])
    dnt.links.new(ramp.outputs["Color"], em.inputs["Color"])
    dnt.links.new(em.outputs[0], do.inputs["Surface"])
    dome.data.materials.append(dm)

    # A black card directly behind him, hidden from the camera. This is what
    # makes his interior dark: in the reference the darkness is not the glass
    # being murky, it is an unlit room seen straight through a clear body, so
    # the eyes have something to glow against. Absorption alone cannot do it -
    # turned up far enough to darken the middle it also kills the hem.
    bpy.ops.mesh.primitive_plane_add(size=5.0, location=(0.0, 2.2, 0.9),
                                     rotation=(math.radians(90), 0, 0))
    back = bpy.context.active_object
    back.name = "Backdrop"
    back.visible_camera = False
    bm_ = bpy.data.materials.new("BackM"); bm_.use_nodes = True
    bnt = bm_.node_tree; bnt.nodes.clear()
    be = n(bnt, "ShaderNodeEmission")
    be.inputs["Color"].default_value = (0.0, 0.0, 0.0, 1.0)
    be.inputs["Strength"].default_value = 0.0
    bo = n(bnt, "ShaderNodeOutputMaterial")
    bnt.links.new(be.outputs[0], bo.inputs["Surface"])
    back.data.materials.append(bm_)

    # A seamless sweep: a plane bent upward behind him, so there is ground and
    # contact but never a horizon line to give the set away.
    me = bpy.data.meshes.new("Sweep")
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=60, y_segments=60, size=11)
    bm.to_mesh(me); bm.free()
    sw = bpy.data.objects.new("Sweep", me)
    bpy.context.collection.objects.link(sw)
    for v in me.vertices:
        if v.co.y > 1.4:
            t = (v.co.y - 1.4) / 9.6
            v.co.z += (t ** 2) * 10.0
    sm = bpy.data.materials.new("SweepM"); sm.use_nodes = True
    sb = sm.node_tree.nodes["Principled BSDF"]
    sb.inputs["Base Color"].default_value = (0.055, 0.055, 0.058, 1.0)
    sb.inputs["Roughness"].default_value = 0.30
    me.materials.append(sm)
    for p in me.polygons:
        p.use_smooth = True


VIEWS = {
    "front":   (0.0, 6.0, 3.1),
    "q34":     (34.0, 8.0, 3.1),
    "side":    (90.0, 9.0, 3.3),
    "closeup": (16.0, 7.0, 2.0),
    "eye":     (5.0, 12.0, 1.05),
    "corecu":  (0.0, 2.0, 1.25),
}


def render(mode, big=False, views=None):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    sc.cycles.use_denoising = True
    sc.cycles.samples = 110 if big else 34
    px = 860 if big else 460
    sc.render.resolution_x = sc.render.resolution_y = px
    sc.cycles.max_bounces = 32
    sc.cycles.transmission_bounces = 28
    sc.cycles.volume_bounces = 12
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Base Contrast'
    cd = bpy.data.cameras.new("Cam"); cd.lens = 90
    cam = bpy.data.objects.new("Cam", cd)
    bpy.context.collection.objects.link(cam); sc.camera = cam
    d = os.path.join(OUT, "look", mode)
    os.makedirs(d, exist_ok=True)
    for name, (ang, elev, dist) in VIEWS.items():
        if views and name not in views:
            continue
        a = math.radians(ang)
        tgt = Vector((0.0, 0.0, 0.50))
        if name == "eye":
            tgt = Vector((0.0, 0.0, EYES["z"]))
        if name == "corecu":
            tgt = Vector(CORE["centre"])
        cam.location = Vector((math.sin(a) * dist, -math.cos(a) * dist,
                               tgt.z + math.tan(math.radians(elev)) * dist))
        cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(d, name + ".png")
        bpy.ops.render.render(write_still=True)
        print("LOOK", mode, name)
    _bloom(d)


def _bloom(d):
    """Glow, added after the render rather than in the compositor.

    Blender 5 moved the compositor onto a different API and its effect list
    would not take a node from script, so the halo around the eyes is screened
    on afterwards. It is the same operation either way: isolate what is very
    bright, blur it, screen it back. Without it the eyes render as flat ivory
    shapes - emission alone does not glow, bloom is what makes a viewer read a
    surface as a light source."""
    import subprocess, glob
    for f in glob.glob(os.path.join(d, "*.png")):
        subprocess.run(["convert", f, "(", "+clone", "-black-threshold", "82%",
                        "-blur", "0x14", ")", "-compose", "screen", "-composite",
                        "(", "+clone", "-black-threshold", "94%",
                        "-blur", "0x26", ")", "-compose", "screen", "-composite",
                        f], check=False)


if __name__ == "__main__":
    mode = (sys.argv[1] if len(sys.argv) > 1 else "m2").lower()
    big = "--big" in sys.argv
    quick = ("front", "q34", "closeup") if "--quick" in sys.argv else None
    for a in sys.argv:
        if a.startswith("--only="):
            quick = tuple(a.split("=", 1)[1].split(","))
    bpy.ops.wm.open_mainfile(filepath=os.path.join(OUT, "proto_c.blend"))
    for o in list(bpy.data.objects):
        if o.name == "Floor" or o.type == 'LIGHT':
            bpy.data.objects.remove(o, do_unlink=True)
    body = bpy.data.objects["Fe_Body"]
    body.data.materials.clear()
    body.data.materials.append(glass(mode))
    core(mode)
    eyes(mode)
    stage(mode)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "fe_%s.blend" % mode))
    render(mode, big, quick)
