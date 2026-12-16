"""Fe - material development.

Geometry and material are developed together from here on. This module owns
the three glass treatments, the iron core, the eyes and the lighting, and it
can render any of them on their own so a decision is made by looking at the
thing itself rather than at the character wrapped around it.

Run it inside the full Blender application:

    blender -b --python tools/fe/fe_material.py -- <job> [options]

Jobs:
    iron      four iron candidates as bare spheres, side by side
    eyes      three eye treatments, at render size and at 48 px
    look      a full Fe: --geo=<blend> --glass=m4|m5|m6 --iron=.. --eye=..
"""
import os
import sys
import math
import bpy
import bmesh
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "build")
E26_DARK = (0.0392, 0.0392, 0.0392, 1.0)


def n(nt, t, **kw):
    x = nt.nodes.new(t)
    for k, v in kw.items():
        setattr(x, k, v)
    return x


def mixc(nt, blend='MIX'):
    """A colour Mix node, with its colour sockets.

    ShaderNodeMix carries one set of sockets per data type and they all share
    the same names, so inputs["A"] hands back the FLOAT A and outputs["Result"]
    the float result. Linking those into a colour input silently gives grey -
    which is what flattened the world gradient into a studio backdrop and put
    black blotches on the metal. The colour sockets are 6, 7 and 2."""
    m = n(nt, "ShaderNodeMix", data_type='RGBA', blend_type=blend)
    return m, m.inputs[6], m.inputs[7], m.outputs[2]


def clear():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)


# ----------------------------------------------------------------- the iron
IRONS = ("forged", "graphite", "blackened", "ember")


def iron(variant):
    """Fe's heart, as four readings of the same metal.

    The core that was rejected was a brown marble, and the cause was in the
    authoring rather than the lighting: three octaves of noise driving a
    colour ramp from bare iron to warm oxide. Ramping the BASE COLOUR of a
    metal between two hues is what makes it look like stone - a real forged
    surface is one colour and varies in how it scatters, not in what it is
    made of. So in all four of these the base colour is flat and neutral and
    every variation rides on roughness instead.

    Warmth, where it appears, is a grazing-angle reflection or a contained
    glow, never pigment."""
    m = bpy.data.materials.new("Fe_Iron_" + variant)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Metallic"].default_value = 1.0
    b.inputs["IOR"].default_value = 2.6

    tex = n(nt, "ShaderNodeTexCoord")
    grain = n(nt, "ShaderNodeTexNoise")
    grain.inputs["Scale"].default_value = 34.0
    grain.inputs["Detail"].default_value = 2.0
    grain.inputs["Roughness"].default_value = 0.45
    nt.links.new(tex.outputs["Object"], grain.inputs["Vector"])

    base, rlo, rhi, bump = {
        # dark forged iron: the roughest, and the only one with any relief
        "forged":    ((0.074, 0.072, 0.070, 1.0), 0.30, 0.44, 0.09),
        # refined graphite: smoother, cooler, almost featureless
        "graphite":  ((0.112, 0.113, 0.120, 1.0), 0.19, 0.27, 0.0),
        # blackened metal: darkest, tightest highlight
        "blackened": ((0.044, 0.043, 0.044, 1.0), 0.13, 0.21, 0.0),
        # blackened, with warmth contained inside it
        "ember":     ((0.048, 0.046, 0.045, 1.0), 0.14, 0.23, 0.0),
    }[variant]
    b.inputs["Base Color"].default_value = base

    mr = n(nt, "ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.34
    mr.inputs["From Max"].default_value = 0.68
    mr.inputs["To Min"].default_value = rlo
    mr.inputs["To Max"].default_value = rhi
    mr.clamp = True
    nt.links.new(grain.outputs["Fac"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], b.inputs["Roughness"])

    if bump:
        bp = n(nt, "ShaderNodeBump")
        bp.inputs["Strength"].default_value = bump
        bp.inputs["Distance"].default_value = 0.004
        nt.links.new(grain.outputs["Fac"], bp.inputs["Height"])
        nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])

    if variant in ("blackened", "ember"):
        # A copper-coloured sheen that only exists at grazing angles. Tinting
        # the base colour instead turns the whole sphere into a penny; this
        # leaves it black where you look straight at it and warm round the
        # edge, which is how blackened steel actually behaves.
        fr = n(nt, "ShaderNodeFresnel")
        fr.inputs["IOR"].default_value = 1.9
        mix, ma, mb, mout = mixc(nt)
        ma.default_value = base
        mb.default_value = (0.345, 0.205, 0.128, 1.0)
        nt.links.new(fr.outputs["Fac"], mix.inputs[0])
        nt.links.new(mout, b.inputs["Base Color"])

    if variant == "ember":
        # Subtle internal warmth. Emission on the surface of a metal reads as
        # paint, so this is a spherical gradient that only lifts the centre,
        # faintly, and falls to nothing well before the rim.
        tc2 = n(nt, "ShaderNodeTexCoord")
        gr = n(nt, "ShaderNodeTexGradient", gradient_type='SPHERICAL')
        nt.links.new(tc2.outputs["Object"], gr.inputs["Vector"])
        pw = n(nt, "ShaderNodeMath", operation='POWER')
        pw.inputs[1].default_value = 5.0
        nt.links.new(gr.outputs["Fac"], pw.inputs[0])
        ml = n(nt, "ShaderNodeMath", operation='MULTIPLY')
        ml.inputs[1].default_value = 0.22
        nt.links.new(pw.outputs[0], ml.inputs[0])
        b.inputs["Emission Color"].default_value = (1.0, 0.44, 0.17, 1.0)
        nt.links.new(ml.outputs[0], b.inputs["Emission Strength"])
    return m


# -------------------------------------------------------------- the lighting
def env(kind="premium", strength=1.0):
    """Two environments: one to look at Fe in, one to inspect him in.

    The previous set was studio photography of a glass collectible - two
    bent softboxes, a floor and a sweep - and it showed: rectangular
    reflections, a bright floor, a horizon line behind him. This one has no
    cards and no floor. Everything Fe reflects is a single enclosing gradient
    with a few soft pools of light painted into it, so there are no edges in
    the environment for the glass to find.
    """
    sc = bpy.context.scene
    w = sc.world or bpy.data.worlds.new("W")
    sc.world = w
    w.use_nodes = True
    wnt = w.node_tree
    wnt.nodes.clear()
    o = n(wnt, "ShaderNodeOutputWorld")
    bg = n(wnt, "ShaderNodeBackground")
    wnt.links.new(bg.outputs[0], o.inputs["Surface"])

    if kind == "neutral":
        bg.inputs[0].default_value = (0.20, 0.20, 0.205, 1.0)
        bg.inputs[1].default_value = 1.0
        return

    # The world is a vertical gradient from near-black at the bottom to a
    # dim cool grey overhead, with two warm pools and one cool one placed by
    # direction rather than by geometry.
    # The ray's own direction, not Generated. What Generated means on a
    # world has changed between versions and reads 0..1 here, so a gradient
    # built on it puts the whole sky at the bright end of the ramp - which
    # turned this environment back into the flat studio it was meant to
    # replace. Incoming is unambiguous: a unit vector, pointing out.
    geo = n(wnt, "ShaderNodeNewGeometry")
    sep = n(wnt, "ShaderNodeSeparateXYZ")
    wnt.links.new(geo.outputs["Incoming"], sep.inputs["Vector"])
    ramp = n(wnt, "ShaderNodeValToRGB")
    # Three stops, not two. A gradient that runs straight from black to grey
    # leaves the lower hemisphere black, and a transmissive body reflects
    # that back as the thick dark perimeter the review objected to: at
    # grazing angles almost everything a glass surface shows is reflection,
    # so if there is nothing below it there is nothing to see. A soft band
    # of light just under the horizon gives the rim something to carry.
    ramp.color_ramp.elements[0].position = 0.10
    ramp.color_ramp.elements[0].color = (0.020, 0.021, 0.026, 1.0)
    e_mid = ramp.color_ramp.elements.new(0.46)
    e_mid.color = (0.300, 0.300, 0.318, 1.0)
    ramp.color_ramp.elements[2].position = 0.95
    ramp.color_ramp.elements[2].color = (0.105, 0.112, 0.132, 1.0)
    mrz = n(wnt, "ShaderNodeMapRange")
    # On a world, Generated is the normalised view direction, so it runs
    # -1..1 and not 0..1. Mapped as 0..1 the whole sky lands at the bright
    # end of the ramp and the result is a flat light-grey studio again.
    mrz.inputs["From Min"].default_value = -0.85
    mrz.inputs["From Max"].default_value = 0.85
    mrz.clamp = True
    wnt.links.new(sep.outputs["Z"], mrz.inputs["Value"])
    wnt.links.new(mrz.outputs["Result"], ramp.inputs["Fac"])

    acc_out = ramp.outputs["Color"]
    for vec, size, power, colour in (
            ((-0.62, -0.58, 0.52), 0.55, 3.0, (1.00, 0.84, 0.62)),
            ((0.70, 0.35, 0.30), 0.80, 2.2, (0.62, 0.74, 1.00)),
            ((-0.25, 0.80, 0.45), 0.70, 2.6, (1.00, 0.90, 0.78))):
        d = n(wnt, "ShaderNodeVectorMath", operation='DOT_PRODUCT')
        d.inputs[1].default_value = Vector(vec).normalized()
        wnt.links.new(geo.outputs["Incoming"], d.inputs[0])
        mr = n(wnt, "ShaderNodeMapRange")
        mr.inputs["From Min"].default_value = 1.0 - size
        mr.inputs["From Max"].default_value = 1.0
        mr.clamp = True
        wnt.links.new(d.outputs["Value"], mr.inputs["Value"])
        pw = n(wnt, "ShaderNodeMath", operation='POWER')
        pw.inputs[1].default_value = power
        wnt.links.new(mr.outputs["Result"], pw.inputs[0])
        tint, ta, tb, tout = mixc(wnt)
        ta.default_value = (0.0, 0.0, 0.0, 1.0)
        tb.default_value = (colour[0], colour[1], colour[2], 1.0)
        wnt.links.new(pw.outputs[0], tint.inputs[0])
        add, aa, ab, aout = mixc(wnt, 'ADD')
        add.inputs[0].default_value = 1.0
        wnt.links.new(acc_out, aa)
        wnt.links.new(tout, ab)
        acc_out = aout
    wnt.links.new(acc_out, bg.inputs["Color"])
    bg.inputs[1].default_value = strength


def camera(px=512, samples=96, lens=90.0):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.use_denoising = True
    sc.cycles.samples = samples
    sc.cycles.max_bounces = 24
    sc.cycles.transmission_bounces = 20
    sc.cycles.volume_bounces = 8
    sc.render.resolution_x = sc.render.resolution_y = px
    sc.render.film_transparent = False
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Base Contrast'
    cd = bpy.data.cameras.new("Cam")
    cd.lens = lens
    cam = bpy.data.objects.new("Cam", cd)
    bpy.context.collection.objects.link(cam)
    sc.camera = cam
    return cam


def aim(cam, at, ang_deg, elev_deg, dist):
    a = math.radians(ang_deg)
    e = math.radians(elev_deg)
    cam.location = (math.sin(a) * dist * math.cos(e),
                    -math.cos(a) * dist * math.cos(e),
                    at[2] + math.sin(e) * dist)
    d = Vector(at) - cam.location
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()


def shoot(path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("SHOT " + path)


# ---------------------------------------------------------------- the jobs
def job_iron():
    """The four irons as bare spheres, judged before they go inside anything.

    Transmission lifts and warms whatever sits behind it, so a core chosen
    through the body is chosen through a filter. These are lit by the same
    environment Fe is."""
    clear()
    env("premium", 1.0)
    for i, v in enumerate(IRONS):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=64,
                                             radius=0.42,
                                             location=((i - 1.5) * 1.02, 0, 0))
        ob = bpy.context.active_object
        ob.name = "iron_" + v
        bpy.ops.object.shade_smooth()
        ob.data.materials.append(iron(v))
    cam = camera(px=1180, samples=140, lens=55.0)
    bpy.context.scene.render.resolution_x = 1600
    bpy.context.scene.render.resolution_y = 470
    aim(cam, (0.0, 0.0, 0.0), 0.0, 5.0, 6.6)
    shoot(os.path.join(OUT, "mat", "iron_row.png"))
    for i, v in enumerate(IRONS):
        bpy.context.scene.render.resolution_x = 520
        bpy.context.scene.render.resolution_y = 520
        aim(cam, ((i - 1.5) * 1.02, 0.0, 0.0), 0.0, 8.0, 1.70)
        shoot(os.path.join(OUT, "mat", "iron_%s.png" % v))





# ---------------------------------------------------------------- the glass
GLASSES = ("m4", "m5", "m6")


def glass(kind):
    """Three readings of liquid glass, built differently rather than tuned
    differently.

    All three keep one trick from the earlier work, because it is the only
    reason the core and the eyes stay readable at all: refraction is driven
    by ray type, so the camera sees the body at an IOR near 1 and everything
    else still sees real glass. What changes between them is the construction
    on top of that.

    The faults being designed out are specific: a thick black perimeter, hard
    white reflections, dark patches across the torso and bright vertical
    bands beside the arms. All four are the same defect - a deep absorbing
    volume inside a shape of uneven thickness, which makes the body dark
    exactly where it is thick and leaves a black rim everywhere the surface
    turns away. So none of these carries a dense volume. The depth comes from
    a Fresnel-weighted tint at the surface, which follows the silhouette
    instead of the thickness and therefore cannot band.
    """
    m = bpy.data.materials.new("Fe_Glass_" + kind)
    m.use_nodes = True
    nt = m.node_tree
    out = nt.nodes["Material Output"]
    b = nt.nodes["Principled BSDF"]
    b.inputs["Metallic"].default_value = 0.0
    b.inputs["Transmission Weight"].default_value = 1.0

    # art-directed refraction: camera rays barely bend, every other ray does
    lp = n(nt, "ShaderNodeLightPath")
    mr = n(nt, "ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.0
    mr.inputs["From Max"].default_value = 1.0
    nt.links.new(lp.outputs["Is Camera Ray"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], b.inputs["IOR"])

    lw = n(nt, "ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.42

    if kind == "m4":
        # Pearlescent. Clear through the middle, with a thin cool-to-warm
        # shift riding the edge - the colour belongs to the surface, not to
        # a volume, so there is nothing to darken the body as it thickens.
        mr.inputs["To Min"].default_value = 1.42
        mr.inputs["To Max"].default_value = 1.035
        b.inputs["Roughness"].default_value = 0.045
        b.inputs["Base Color"].default_value = (0.985, 0.983, 0.980, 1.0)
        if "Coat Weight" in b.inputs:
            b.inputs["Coat Weight"].default_value = 0.12
            b.inputs["Coat Roughness"].default_value = 0.05
        edge, ea, eb, eout = mixc(nt)
        ea.default_value = (0.985, 0.983, 0.980, 1.0)
        eb.default_value = (0.760, 0.845, 0.995, 1.0)
        nt.links.new(lw.outputs["Facing"], edge.inputs[0])
        nt.links.new(eout, b.inputs["Base Color"])
        if "Sheen Weight" in b.inputs:
            b.inputs["Sheen Weight"].default_value = 0.18
            b.inputs["Sheen Roughness"].default_value = 0.30
            b.inputs["Sheen Tint"].default_value = (1.0, 0.86, 0.95, 1.0)
    elif kind == "m5":
        # Smoky optical. A darker body, but the darkness is a Fresnel tint
        # and a very light absorption, not the dense volume that banded.
        mr.inputs["To Min"].default_value = 1.46
        mr.inputs["To Max"].default_value = 1.075
        b.inputs["Roughness"].default_value = 0.035
        edge, ea, eb, eout = mixc(nt)
        ea.default_value = (0.600, 0.625, 0.690, 1.0)
        eb.default_value = (0.880, 0.900, 0.945, 1.0)
        nt.links.new(lw.outputs["Facing"], edge.inputs[0])
        nt.links.new(eout, b.inputs["Base Color"])
        va = n(nt, "ShaderNodeVolumeAbsorption")
        va.inputs["Color"].default_value = (0.80, 0.82, 0.87, 1.0)
        va.inputs["Density"].default_value = 0.45
        nt.links.new(va.outputs[0], out.inputs["Volume"])
    else:
        # Art-directed character glass. Transmission is mixed against a
        # transparent shader by facing angle, so the middle of the body is
        # as clear as a window and only the rim carries glass weight. It is
        # not physically consistent and it is not meant to be: it is the
        # treatment that keeps the eyes and the core readable at 48 px.
        mr.inputs["To Min"].default_value = 1.30
        mr.inputs["To Max"].default_value = 1.015
        b.inputs["Roughness"].default_value = 0.075
        b.inputs["Base Color"].default_value = (0.97, 0.975, 0.99, 1.0)
        if "Coat Weight" in b.inputs:
            b.inputs["Coat Weight"].default_value = 0.45
            b.inputs["Coat Roughness"].default_value = 0.09
        tr = n(nt, "ShaderNodeBsdfTransparent")
        tr.inputs["Color"].default_value = (0.97, 0.98, 1.0, 1.0)
        mix = n(nt, "ShaderNodeMixShader")
        pw = n(nt, "ShaderNodeMath", operation='POWER')
        pw.inputs[1].default_value = 2.2
        nt.links.new(lw.outputs["Facing"], pw.inputs[0])
        nt.links.new(pw.outputs[0], mix.inputs[0])
        nt.links.new(b.outputs[0], mix.inputs[2])
        nt.links.new(tr.outputs[0], mix.inputs[1])
        nt.links.new(mix.outputs[0], out.inputs["Surface"])
    return m


# ----------------------------------------------------------------- the eyes
EYE_KINDS = ("e1", "e2", "e3")


def eyes(body, kind="e2", z=0.715, dx=0.112, inset=0.072):
    """Warm crescents, placed against the body rather than at fixed numbers.

    The earlier eyes were authored for a model of a different depth and sat
    at a hard-coded y, which is why they read as tubes parked inside the
    head. Here the front of the body is measured at the eye's own height and
    the arc is set just inside it, so the glass in front of them is thin and
    the shape stays crisp however deep the body becomes."""
    tube, span_l, span_r, lift_l, lift_r, strength = {
        "e1": (0.0135, 0.148, 0.130, 0.040, 0.046, 1.35),   # thin, tapered
        "e2": (0.0190, 0.150, 0.132, 0.046, 0.052, 1.55),   # fuller
        "e3": (0.0165, 0.146, 0.128, 0.043, 0.049, 1.15),   # golden ivory
    }[kind]
    colour = {"e1": (1.0, 0.715, 0.400, 1.0),
              "e2": (1.0, 0.730, 0.430, 1.0),
              "e3": (1.0, 0.845, 0.600, 1.0)}[kind]

    # The front of the body is measured at each bead's own x and z, not once
    # for the whole arc. Measured once at the centre, the ends of the
    # crescent - which sit 0.08 further out, where the face has already
    # curved away - end up outside the body, and in three-quarter view an
    # eye hangs off the cheek. Nothing about that is visible from the front,
    # which is how it survived the last pass.
    verts = [(v.co.x, v.co.y, v.co.z) for v in body.data.vertices]

    def front_at(x, zz):
        best = 0.0
        for vx, vy, vz in verts:
            if abs(vx - x) < 0.055 and abs(vz - zz) < 0.045:
                best = min(best, vy)
        return best

    mb = bpy.data.metaballs.new("EyesMB")
    mb.resolution = 0.0045
    mb.render_resolution = 0.0035
    ob = bpy.data.objects.new("Fe_Eyes", mb)
    bpy.context.collection.objects.link(ob)
    for sgn, span, lift in ((-1.0, span_l, lift_l), (1.0, span_r, lift_r)):
        cx = sgn * dx
        for i in range(15):
            t = i / 14.0
            u = (t - 0.5) * 2.0
            x = cx + u * span * 0.5
            zz = z + lift * (1.0 - u * u) - lift * 0.5
            e = mb.elements.new(type='BALL')
            e.co = (x, front_at(x, zz) + inset, zz)
            # taper toward the ends: a constant-thickness chain reads as a
            # neon tube, which the review named directly
            taper = 1.0 - 0.45 * abs(u) ** 2.2 if kind != "e2" else \
                1.0 - 0.22 * abs(u) ** 2.4
            e.radius = tube * 1.9 * taper
    bpy.context.view_layer.update()
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.convert(target='MESH')
    ob = bpy.context.active_object
    if not len(ob.data.vertices):
        raise RuntimeError("eyes tessellated to nothing")
    bpy.ops.object.shade_smooth()
    m = bpy.data.materials.new("Fe_Eye_" + kind)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    em = n(nt, "ShaderNodeEmission")
    em.inputs["Color"].default_value = colour
    em.inputs["Strength"].default_value = strength
    o = n(nt, "ShaderNodeOutputMaterial")
    nt.links.new(em.outputs[0], o.inputs["Surface"])
    ob.data.materials.append(m)
    ob.visible_shadow = False
    return ob


def core_ball(variant="blackened", centre=(0.045, 0.030, 0.400), radius=0.138):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=64,
                                         radius=radius, location=centre)
    ob = bpy.context.active_object
    ob.name = "Fe_Core"
    bpy.ops.object.shade_smooth()
    ob.data.materials.append(iron(variant))
    d = bpy.data.lights.new("CoreGlow", 'POINT')
    d.energy = 1.4
    d.color = (1.0, 0.82, 0.60)
    d.shadow_soft_size = 0.18
    g = bpy.data.objects.new("CoreGlow", d)
    g.location = (centre[0] - 0.26, centre[1] - 0.30, centre[2] + 0.26)
    bpy.context.collection.objects.link(g)
    return ob


def face_field(z=0.700, depth=0.09):
    """A soft dark volume inside the head, so the eyes have something of
    Fe's own to read against and it turns when he does."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32,
                                         radius=1.0, location=(0.0, depth, z))
    ob = bpy.context.active_object
    ob.name = "Fe_FaceField"
    ob.scale = (0.255, 0.205, 0.200)
    bpy.ops.object.shade_smooth()
    m = bpy.data.materials.new("FaceField")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    tr = n(nt, "ShaderNodeBsdfTransparent")
    va = n(nt, "ShaderNodeVolumeAbsorption")
    va.inputs["Color"].default_value = (0.060, 0.066, 0.086, 1.0)
    tc = n(nt, "ShaderNodeTexCoord")
    gr = n(nt, "ShaderNodeTexGradient", gradient_type='SPHERICAL')
    nt.links.new(tc.outputs["Object"], gr.inputs["Vector"])
    pw = n(nt, "ShaderNodeMath", operation='POWER')
    pw.inputs[1].default_value = 1.6
    nt.links.new(gr.outputs["Fac"], pw.inputs[0])
    ml = n(nt, "ShaderNodeMath", operation='MULTIPLY')
    ml.inputs[1].default_value = 19.0
    nt.links.new(pw.outputs[0], ml.inputs[0])
    nt.links.new(ml.outputs[0], va.inputs["Density"])
    o = n(nt, "ShaderNodeOutputMaterial")
    nt.links.new(tr.outputs[0], o.inputs["Surface"])
    nt.links.new(va.outputs[0], o.inputs["Volume"])
    ob.data.materials.append(m)
    ob.visible_shadow = False
    return ob


# --------------------------------------------------------------- the figure
LOOK_VIEWS = {
    "front":  (0.0, 5.0, 3.05),
    "q34":    (36.0, 7.0, 3.10),
    "side":   (90.0, 5.0, 3.20),
    "rear":   (180.0, 6.0, 3.15),
    "face":   (8.0, 10.0, 1.55),
    "arm":    (62.0, -4.0, 1.45),
    "lower":  (20.0, -16.0, 1.50),
    "corecu": (6.0, 2.0, 1.00),
}


def assemble(geo, kind, iron_v, eye_k):
    bpy.ops.wm.open_mainfile(filepath=geo)
    bpy.context.scene.render.engine = 'CYCLES'
    for o in list(bpy.data.objects):
        if o.name != "Fe_Body":
            bpy.data.objects.remove(o, do_unlink=True)
    body = bpy.data.objects["Fe_Body"]
    body.data.materials.clear()
    body.data.materials.append(glass(kind))
    core_ball(iron_v)
    face_field()
    eyes(body, eye_k)
    return body


def job_look():
    geo = os.path.join(OUT, "sculpt_g4.blend")
    kinds, irons, eyek = list(GLASSES), ["blackened"], ["e2"]
    views = ("front", "q34", "side")
    dark = False
    for a in sys.argv:
        if a.startswith("--geo="):
            geo = a.split("=", 1)[1]
        if a.startswith("--glass="):
            kinds = a.split("=", 1)[1].split(",")
        if a.startswith("--iron="):
            irons = a.split("=", 1)[1].split(",")
        if a.startswith("--eye="):
            eyek = a.split("=", 1)[1].split(",")
        if a.startswith("--views="):
            views = tuple(a.split("=", 1)[1].split(","))
        if a == "--dark":
            dark = True
    px = 560
    for a in sys.argv:
        if a.startswith("--px="):
            px = int(a.split("=", 1)[1])
    tag = os.path.splitext(os.path.basename(geo))[0]
    for kind in kinds:
        for iv in irons:
            for ek in eyek:
                assemble(geo, kind, iv, ek)
                env("premium", 0.30 if dark else 1.0)
                cam = camera(px=px, samples=120, lens=85.0)
                name = "%s_%s_%s_%s%s" % (tag, kind, iv, ek,
                                          "_dark" if dark else "")
                for v in views:
                    ang, elev, dist = LOOK_VIEWS[v]
                    at = (0.0, 0.0, 0.52)
                    if v == "face":
                        at = (0.0, 0.0, 0.72)
                    elif v == "corecu":
                        at = (0.045, 0.0, 0.40)
                    elif v == "lower":
                        at = (0.0, 0.0, 0.18)
                    elif v == "arm":
                        at = (0.33, 0.0, 0.42)
                    aim(cam, at, ang, elev, dist)
                    shoot(os.path.join(OUT, "mat", name, v + ".png"))
                bpy.ops.wm.save_as_mainfile(
                    filepath=os.path.join(OUT, "mat", name + ".blend"))


def job_eyes():
    geo = os.path.join(OUT, "sculpt_g4.blend")
    for a in sys.argv:
        if a.startswith("--geo="):
            geo = a.split("=", 1)[1]
    for ek in EYE_KINDS:
        assemble(geo, "m6", "blackened", ek)
        env("premium", 1.0)
        cam = camera(px=640, samples=110, lens=85.0)
        aim(cam, (0.0, 0.0, 0.72), 8.0, 10.0, 1.55)
        shoot(os.path.join(OUT, "mat", "eye_" + ek, "face.png"))
        aim(cam, (0.0, 0.0, 0.52), 0.0, 5.0, 3.05)
        shoot(os.path.join(OUT, "mat", "eye_" + ek, "front.png"))


if __name__ == "__main__":
    job = "iron"
    for a in sys.argv:
        if a in ("iron", "eyes", "look"):
            job = a
    {"iron": job_iron, "look": job_look, "eyes": job_eyes}[job]()
