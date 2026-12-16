"""Three genuinely different ways to build Fe, plus a matte clay turnaround.

    python3 tools/fe/fe_proto.py a|b|c [--clay]

The three are not variations on one system. They differ in what actually
creates the surface, because that is what decides whether his arms look grown
or glued:

  A  METABALL BLOB   merged implicit spheres, remeshed (the incumbent, as control)
  B  SKELETON+SKIN   a stick figure with a radius per joint, skinned
  C  LOFTED CAGE     quad rings lofted into one surface, arms included

C has no join anywhere by construction - the arms are the same ring of
vertices as the torso, swollen outward - which is the film-modelling answer to
the handle problem. A is the method every earlier version used, rebuilt to the
same measured anatomy so it is a fair control rather than a straw man.

Clay first, always. A transparent character hides a bad silhouette behind its
own reflections, so every candidate is judged grey and matte before it is
allowed any glass.
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fe_anatomy import profile_at, ARM, HEM, ASYMMETRY, CORE, EYES

HERE = os.path.dirname(os.path.abspath(__file__))
OUT  = os.path.join(HERE, "build")
os.makedirs(OUT, exist_ok=True)


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def arm_swell(z, theta):
    """How far the surface bulges outward at (z, theta) to make an arm.

    Angular term concentrates the swell around +/- X; the vertical term is a
    gaussian about the attachment height. Multiplying them - rather than
    adding a separate limb - is what keeps the fillet concave and the arm part
    of the body.
    """
    side = math.cos(theta)
    ang = abs(side) ** ARM["sharpness"]
    if ang < 1e-4:
        return 0.0, 0.0, 0.0
    bias = ASYMMETRY["arm_bias"] if side > 0 else -ASYMMETRY["arm_bias"]
    zc = ARM["z_centre"] + bias * 0.25
    reach = ARM["reach"] * (1.0 + bias)
    vert = math.exp(-((z - zc) / ARM["z_spread"]) ** 2)
    k = ang * vert
    return reach * k, ARM["droop"] * k, k


def hem_z(theta):
    """Height of the bottom edge: lowest at the sides, lifted front and back."""
    return HEM["arch"] * (1.0 - abs(math.cos(theta))) ** HEM["lobe_power"]


def ring(z, n):
    """One closed cross-section, as world-space points."""
    pts = []
    base = profile_at(z)
    for i in range(n):
        th = 2.0 * math.pi * i / n
        swell, droop, k = arm_swell(z, th)
        r = base + swell
        # Gentle lean and twist so no two sides match.
        lean = ASYMMETRY["lean"] * z
        tw = ASYMMETRY["twist"] * (1.0 - z) * math.sin(2.0 * th)
        r *= (1.0 + tw * 0.12)
        x = math.cos(th) * r + lean
        # The paddle is squashed front to back, which is what makes it read as
        # a hand rather than a fin running round the body.
        ysq = 0.85 * (1.0 - ARM["flatten"] * k)
        y = math.sin(th) * r * ysq + ARM["forward"] * k
        pts.append(Vector((x, y, z - droop)))
    return pts


# ----------------------------------------------------------------- C: lofted cage
def build_c(n=48, rings=34):
    """Quad rings lofted bottom to top, arms swollen out of the rings.

    Pure quads, one continuous surface, no boolean and no remesh - so the
    topology is something a rig can actually deform, and there is no seam
    where an arm meets the body because there is no arm to meet.
    """
    bm = bmesh.new()
    layers = []
    zs = [i / (rings - 1) for i in range(rings)]
    # Spend rings where the shape changes: the hem and the dome.
    zs = [z ** 1.12 for z in zs]
    # Extra rings crowded under the crown. Without them the last ring sits a
    # few percent short of the pole and the triangle fan closing it pinches
    # into a nipple, which no amount of subdivision takes out.
    zs = zs[:-1] + [0.972, 0.982, 0.990, 0.996, 1.0]
    for z in zs[:-1]:
        pts = ring(z, n)
        if z < HEM["fade_to"]:
            # Lift the hem toward the front and back over the lowest rings, not
            # just the bottom one - applied to a single ring the arch is
            # cancelled by the next ring up and no stance survives.
            f = 1.0 - z / HEM["fade_to"]
            pts = [Vector((p.x, p.y, p.z + hem_z(2 * math.pi * i / n) * f))
                   for i, p in enumerate(pts)]
        layers.append([bm.verts.new(p) for p in pts])
    top = bm.verts.new(Vector((ASYMMETRY["lean"], 0.0, 1.0)))
    bm.verts.ensure_lookup_table()
    for a, b in zip(layers, layers[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i]))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((layers[-1][i], layers[-1][j], top))
    # Close the hem with a fan to a centre lifted into the arch.
    # The underside is domed, not a flat disc with a rim.
    cen = bm.verts.new(Vector((0.0, 0.0, HEM["arch"] * 0.72 + 0.045)))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((layers[0][j], layers[0][i], cen))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Fe_Body")
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new("Fe_Body", me)
    bpy.context.collection.objects.link(ob)
    ob.modifiers.new("subsurf", 'SUBSURF').levels = 2
    ob.modifiers["subsurf"].render_levels = 3
    for p in me.polygons:
        p.use_smooth = True
    return ob


# ------------------------------------------------------- B: skeleton + skin
def build_b():
    """A stick figure with a radius at every joint, skinned and subdivided.

    The Skin modifier builds its own junction geometry where branches meet,
    which is the cheapest honest way to get a limb that flares into a torso.
    Its weakness is that it wants tubes: broad flat forms come out faceted.
    """
    bm = bmesh.new()
    spine = [(0.0, 0.0, 0.07, 0.36), (0.0, 0.0, 0.25, 0.375),
             (0.0, 0.0, 0.45, 0.335), (0.004, 0.0, 0.64, 0.305),
             (0.008, 0.0, 0.80, 0.255), (0.012, 0.0, 0.93, 0.135)]
    sv = [bm.verts.new(Vector(p[:3])) for p in spine]
    for a, b in zip(sv, sv[1:]):
        bm.edges.new((a, b))
    arms = [[(-0.30, -0.02, 0.42, 0.14), (-0.405, -0.03, 0.372, 0.105)],
            [(0.295, -0.02, 0.395, 0.132), (0.398, -0.03, 0.345, 0.098)]]
    chains = []
    for i, arm in enumerate(arms):
        prev = sv[2]
        for p in arm:
            v = bm.verts.new(Vector(p[:3]))
            bm.edges.new((prev, v)); prev = v
            chains.append((v, p[3]))
    feet = [(-0.21, 0.0, 0.055, 0.19), (0.225, 0.0, 0.050, 0.182)]
    for p in feet:
        v = bm.verts.new(Vector(p[:3]))
        bm.edges.new((sv[0], v)); chains.append((v, p[3]))
    me = bpy.data.meshes.new("Fe_Body")
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new("Fe_Body", me)
    bpy.context.collection.objects.link(ob)
    sk = ob.modifiers.new("skin", 'SKIN')
    sk.use_smooth_shade = True
    bpy.context.view_layer.objects.active = ob
    data = me.skin_vertices[0].data
    radii = [p[3] for p in spine] + [r for _, r in chains]
    for i, v in enumerate(me.vertices):
        r = radii[i] if i < len(radii) else 0.12
        data[i].radius = (r, r)
    data[0].use_root = True
    ss = ob.modifiers.new("subsurf", 'SUBSURF')
    ss.levels = 2; ss.render_levels = 3
    sm = ob.modifiers.new("smooth", 'SMOOTH')
    sm.iterations = 6; sm.factor = 0.8
    return ob


# --------------------------------------------------- A: metaball blob (control)
def build_a(n=40):
    """The incumbent construction, rebuilt to the corrected anatomy.

    WHY THIS IS NOT A SCULPT. The brief asked for an artist-directed sculpt
    using Blender's own brushes. That was attempted and it cannot be done
    here: bpy.ops.sculpt.brush_stroke fails its poll with "context is
    incorrect" because it needs a 3D viewport region, and the bpy module has
    no window manager to provide one. Brush assets themselves load fine
    (bpy.ops.brush.asset_activate against the ESSENTIALS library works), so
    the block is the stroke operator, not the brushes. Rather than move
    vertices with arithmetic and label the result a sculpt, slot A carries the
    construction every earlier version used - metaball elements merged and
    remeshed - rebuilt to the measured profile so that it is a fair control.
    If B or C cannot beat the method they are replacing, that is worth
    knowing.
    """
    mb = bpy.data.metaballs.new("Fe_MB")
    mb.resolution = 0.016
    mb.render_resolution = 0.012
    ob = bpy.data.objects.new("Fe_Body", mb)
    bpy.context.collection.objects.link(ob)
    # Sample the same measured profile the other two use, so the comparison is
    # between constructions and not between anatomies.
    for i in range(16):
        z = 0.055 + 0.90 * i / 15.0
        r = profile_at(z)
        e = mb.elements.new(type='BALL')
        e.co = (ASYMMETRY["lean"] * z, 0.0, z)
        e.radius = r * 1.52
    for sgn in (-1.0, 1.0):
        bias = 1.0 + (ASYMMETRY["arm_bias"] if sgn > 0 else -ASYMMETRY["arm_bias"])
        for k, (dx, dz, rr) in enumerate(((0.80, 0.010, 0.60), (1.00, -0.030, 0.46))):
            e = mb.elements.new(type='BALL')
            reach = (profile_at(ARM["z_centre"]) + ARM["reach"] * bias) * dx
            e.co = (sgn * reach, ARM["forward"], ARM["z_centre"] + dz)
            e.radius = ARM["reach"] * rr * 2.6
            e.stiffness = 2.5
    bpy.context.view_layer.update()
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.convert(target='MESH')
    ob = bpy.context.active_object
    ob.name = "Fe_Body"
    if len(ob.data.vertices) == 0:
        raise SystemExit("PROTO A: metaball tessellated to nothing.")
    rm = ob.modifiers.new("remesh", 'REMESH')
    rm.mode = 'VOXEL'; rm.voxel_size = 0.016
    sm = ob.modifiers.new("smooth", 'SMOOTH')
    sm.iterations = 12; sm.factor = 0.9
    for p in ob.data.polygons:
        p.use_smooth = True
    # A metaball's surface lies outside the elements that generate it, so the
    # blob comes out larger than the profile it was sampled from - the lowest
    # element alone balloons half its radius below the ground. Normalise to
    # the same height and footing as the other two, or the comparison is
    # between sizes rather than between constructions.
    dep = bpy.context.evaluated_depsgraph_get()
    bb = [ob.matrix_world @ Vector(c) for c in ob.evaluated_get(dep).bound_box]
    z0 = min(v.z for v in bb); z1 = max(v.z for v in bb)
    k = 1.0 / (z1 - z0)
    for v in ob.data.vertices:
        v.co = Vector(((v.co.x) * k, v.co.y * k, (v.co.z - z0) * k))
    return ob


# ------------------------------------------------------------------- clay stage
def clay(ob):
    m = bpy.data.materials.new("Clay")
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.58, 0.575, 0.565, 1.0)
    b.inputs["Roughness"].default_value = 0.62
    for k, v in (("Specular IOR Level", 0.28), ("Metallic", 0.0)):
        if k in b.inputs:
            b.inputs[k].default_value = v
    ob.data.materials.append(m)


def stage():
    """Neutral inspection light: broad, soft, no character, no mood.

    Deliberately boring. Cinematic light flatters a silhouette, and the whole
    point of a clay pass is to find out whether the silhouette needs it.
    """
    w = bpy.context.scene.world or bpy.data.worlds.new("W")
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.26, 0.265, 0.275, 1.0)
    bg.inputs[1].default_value = 1.0
    def lamp(name, loc, energy, size):
        d = bpy.data.lights.new(name, 'AREA'); d.energy = energy
        d.size = size; d.shape = 'DISK'
        o = bpy.data.objects.new(name, d)
        o.location = loc
        bpy.context.collection.objects.link(o)
        dirv = Vector((0, 0, 0.45)) - Vector(loc)
        o.rotation_euler = dirv.to_track_quat('-Z', 'Y').to_euler()
    lamp("Key", (-2.2, -2.6, 2.4), 260, 2.6)
    lamp("Fill", (2.6, -1.6, 1.1), 90, 3.0)
    lamp("Rim", (0.6, 3.0, 1.9), 150, 2.2)
    me = bpy.data.meshes.new("Floor")
    bmf = bmesh.new()
    bmesh.ops.create_grid(bmf, x_segments=1, y_segments=1, size=14)
    bmf.to_mesh(me); bmf.free()
    fl = bpy.data.objects.new("Floor", me)
    bpy.context.collection.objects.link(fl)
    fm = bpy.data.materials.new("FloorM"); fm.use_nodes = True
    fb = fm.node_tree.nodes["Principled BSDF"]
    fb.inputs["Base Color"].default_value = (0.30, 0.30, 0.31, 1.0)
    fb.inputs["Roughness"].default_value = 0.85
    me.materials.append(fm)


VIEWS = {"front": 0.0, "q34": 36.0, "side": 90.0, "back": 180.0}


def render(tag, px=560, samples=28):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    sc.cycles.samples = samples; sc.cycles.use_denoising = True
    sc.render.resolution_x = sc.render.resolution_y = px
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Base Contrast'
    cam_d = bpy.data.cameras.new("Cam"); cam_d.lens = 85
    cam = bpy.data.objects.new("Cam", cam_d)
    bpy.context.collection.objects.link(cam); sc.camera = cam
    target = Vector((0.0, 0.0, 0.47))
    out = os.path.join(OUT, "clay", tag)
    os.makedirs(out, exist_ok=True)
    for name, ang in VIEWS.items():
        a = math.radians(ang)
        dist, elev = 3.5, 0.30
        cam.location = Vector((math.sin(a) * dist, -math.cos(a) * dist, target.z + elev))
        cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(out, name + ".png")
        bpy.ops.render.render(write_still=True)
        print("  rendered", tag, name)


if __name__ == "__main__":
    which = (sys.argv[1] if len(sys.argv) > 1 else "c").lower()
    clear()
    ob = {"a": build_a, "b": build_b, "c": build_c}[which]()
    bpy.context.view_layer.update()
    clay(ob); stage()
    dep = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dep)
    bb = [ob.matrix_world @ Vector(c) for c in ev.bound_box]
    sx = max(v.x for v in bb) - min(v.x for v in bb)
    sz = max(v.z for v in bb) - min(v.z for v in bb)
    print("PROTO %s  width %.3f  height %.3f  w:h %.3f (reference 1.011)"
          % (which.upper(), sx, sz, sx / sz))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "proto_%s.blend" % which))
    render(which)
