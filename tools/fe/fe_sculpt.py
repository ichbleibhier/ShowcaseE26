"""Block Fe in, then sculpt him with Blender's own brushes.

Runs INSIDE a live Blender application (see blender_session.py). It will not
work under the bpy module: sculpt brushes need a 3D viewport region.

    python3 tools/fe/blender_session.py start
    BLOCK=g1 python3 tools/fe/blender_session.py run tools/fe/fe_sculpt.py

WHAT A BLOCK-IN IS FOR. A sculptor does not start from a finished shape. The
lofted cage here is deliberately plain - a torso with gentle side swellings
and a rounded underside, no arms to speak of and no feet at all - because
every feature that matters is then pulled out of it by hand. The previous
round tried to arrive at the final silhouette by choosing numbers, which is
why the arms came out as fins and the base came out as a vase foot.

STROKES MUST BE SAMPLED. A brush drag emits a point every few pixels. Handed
three points, the operator produces three overlapping craters and the surface
comes out faceted - visible in the first capability render. Every path below
is interpolated to roughly one element per three pixels of screen travel.
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector, Quaternion
from bpy_extras.view3d_utils import location_3d_to_region_2d

HERE = "/home/user/ShowcaseE26/tools/fe"
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import importlib, fe_anatomy
importlib.reload(fe_anatomy)
from fe_anatomy import profile_at, ARM, ASYMMETRY

OUT = os.path.join(HERE, "build")
LOG = []
def say(*a):
    s = " ".join(str(x) for x in a)
    LOG.append(s)
    print("SCULPT:", s, flush=True)


# ------------------------------------------------------------------ block-in
# The underside is rounded and closed. No flare, no rim, no disc: both blind
# reviewers called the old flared hem a vase foot and a snow-globe base, and
# it came from running the measured profile out to its widest at z = 0.
BOTTOM_Z = 0.300     # where the measured profile hands over
BLEND_LO = 0.080     # the band over which the two are mixed
BLEND_HI = 0.380


def _ellipse(z):
    """A closed, rounded underside: a quarter ellipse standing on z = 0."""
    r0 = profile_at(BOTTOM_Z)
    t = max(0.0, 1.0 - ((BOTTOM_Z - z) / (BOTTOM_Z * 1.12)) ** 2)
    return r0 * math.sqrt(t)


def block_profile(z):
    """Measured profile above, rounded underside below, cross-faded between.

    Cross-fading matters: splicing two curves at a point leaves a change of
    slope, and a change of slope on a glass body reads in render as a
    manufactured rim. That ledge is exactly what both reviewers called a
    vase foot."""
    if z >= BLEND_HI:
        return profile_at(z)
    e = _ellipse(z)
    if z <= BLEND_LO:
        return e
    t = (z - BLEND_LO) / (BLEND_HI - BLEND_LO)
    t = t * t * (3 - 2 * t)
    return e + (profile_at(z) - e) * t


def block_in(n=56, rings=40, arm_scale=0.80, sub=2):
    """The lofted torso: measured proportions, no ornament, no feet.

    Arms are blocked in at most of their final reach because a brush cannot
    invent a limb that is not there - it can only shape one. Everything the
    reviewers rejected (the rim, the flat fins, the abrupt shoulder, the
    missing arch) is left to be sculpted rather than dialled in."""
    bm = bmesh.new()
    zs = [(i / (rings - 1)) ** 1.05 for i in range(rings)]
    zs = zs[:-1] + [0.972, 0.984, 0.993, 0.998]
    layers = []
    for z in zs:
        pts = []
        base = block_profile(z)
        for i in range(n):
            th = 2.0 * math.pi * i / n
            side = math.cos(th)
            ang = abs(side) ** ARM["sharpness"]
            bias = ASYMMETRY["arm_bias"] if side > 0 else -ASYMMETRY["arm_bias"]
            vert = math.exp(-((z - (ARM["z_centre"] + bias * 0.25))
                              / ARM["z_spread"]) ** 2)
            k = ang * vert
            r = base + ARM["reach"] * arm_scale * k * (1.0 + bias)
            x = math.cos(th) * r + ASYMMETRY["lean"] * z
            # The body is slightly flattened front to back; the arms are not,
            # or they come out as the glass flaps the brief rejects.
            depth = 0.90 + 0.10 * k
            y = math.sin(th) * r * depth
            pts.append(bm.verts.new(Vector((x, y, z))))
        layers.append(pts)
    top = bm.verts.new(Vector((ASYMMETRY["lean"], 0.0, 1.0)))
    bot = bm.verts.new(Vector((0.0, 0.0, 0.0)))
    for a, b in zip(layers, layers[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i]))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((layers[-1][i], layers[-1][j], top))
        bm.faces.new((layers[0][j], layers[0][i], bot))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Fe_Body")
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new("Fe_Body", me)
    bpy.context.collection.objects.link(ob)
    for p in me.polygons:
        p.use_smooth = True
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    # Subdivide once up front: sculpt brushes can only move vertices that
    # exist, and the loft alone is too coarse to hold a wrist.
    sub_lv = sub
    sub = ob.modifiers.new("sub", 'SUBSURF')
    sub.levels = sub_lv; sub.render_levels = sub_lv
    bpy.ops.object.modifier_apply(modifier="sub")
    say("block-in: %d verts" % len(ob.data.vertices))
    return ob



# -------------------------------------------------------- volumes, not fins
# The arms kept coming out as fins because a lofted ring can only ever swell
# sideways: there is no geometry in it that belongs to an arm. Here each arm
# and each foot is a real ellipsoid, fused into the body by a voxel remesh,
# so the limb has volume from every angle before a brush ever touches it.
# Three genuinely different builds, not three sets of strokes on one shape.
VARIANTS = {
    "g1": dict(  # soft liquid: low, heavy, generous limbs, everything molten
        arm=dict(x=0.330, z=0.395, rx=0.205, ry=0.142, rz=0.138, droop=-0.030),
        foot=dict(x=0.188, z=0.092, rx=0.190, ry=0.163, rz=0.106),
        lift=0.096),
    "g2": dict(  # sculptural premium: tidier, higher, more deliberate
        arm=dict(x=0.362, z=0.448, rx=0.172, ry=0.112, rz=0.108, droop=-0.012),
        foot=dict(x=0.172, z=0.080, rx=0.162, ry=0.140, rz=0.092),
        lift=0.078),
    "g3": dict(  # reference reconstruction
        arm=dict(x=0.345, z=0.415, rx=0.200, ry=0.126, rz=0.120, droop=-0.022),
        foot=dict(x=0.178, z=0.086, rx=0.178, ry=0.152, rz=0.100),
        lift=0.086),
}
ARM_LOBE = VARIANTS["g3"]["arm"]
FOOT_LOBE = VARIANTS["g3"]["foot"]
LIFT = VARIANTS["g3"]["lift"]


def _blob(name, centre, radii, segs=32):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=segs // 2,
                                         radius=1.0, location=centre)
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = radii
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return ob


def block_in2(n=56, rings=40, voxel=0.011):
    body = block_in(n=n, rings=rings, arm_scale=0.22, sub=1)
    body.location.z = LIFT
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
    parts = [body]
    for sgn in (-1.0, 1.0):
        a = ARM_LOBE
        parts.append(_blob("arm%+.0f" % sgn,
                           (sgn * a["x"], 0.0, a["z"] + LIFT + a["droop"]),
                           (a["rx"], a["ry"], a["rz"])))
        f = FOOT_LOBE
        parts.append(_blob("foot%+.0f" % sgn,
                           (sgn * f["x"], 0.0, f["z"]),
                           (f["rx"], f["ry"], f["rz"])))
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    ob = bpy.context.active_object
    ob.name = "Fe_Body"
    # Voxel remesh fuses the five volumes into one closed surface and leaves
    # an even, quad-dominant mesh that sculpt brushes behave predictably on.
    rm = ob.modifiers.new("remesh", 'REMESH')
    rm.mode = 'VOXEL'; rm.voxel_size = voxel; rm.use_smooth_shade = True
    bpy.ops.object.modifier_apply(modifier="remesh")
    sm = ob.modifiers.new("smooth", 'SMOOTH')
    sm.factor = 0.5; sm.iterations = 10
    bpy.ops.object.modifier_apply(modifier="smooth")
    # Normalise: the lobes stick out past z = 0 and z = 1.
    dep = bpy.context.evaluated_depsgraph_get()
    bb = [ob.matrix_world @ Vector(c) for c in ob.evaluated_get(dep).bound_box]
    z0 = min(v.z for v in bb); z1 = max(v.z for v in bb)
    k = 1.0 / (z1 - z0)
    # Done with transforms rather than by writing vertex coordinates: a direct
    # write leaves the mesh's runtime data stale, and the sculpt session then
    # raycasts against a surface that is no longer where the vertices are -
    # every brush reports FINISHED and moves nothing.
    ob.location.z -= z0
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
    ob.scale = (k, k, k)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    for pgn in ob.data.polygons:
        pgn.use_smooth = True
    ob.data.update()
    say("block-in 2: %d verts after remesh" % len(ob.data.vertices))
    return ob


# -------------------------------------------------------------- sculpt rig
class Sculptor:
    """Everything needed to put a brush on the surface and know it landed."""

    def __init__(self):
        self.win = bpy.context.window_manager.windows[0]
        self.area = next(a for a in self.win.screen.areas if a.type == 'VIEW_3D')
        self.region = next(r for r in self.area.regions if r.type == 'WINDOW')
        self.rv3d = self.area.spaces[0].region_3d
        self.ups = bpy.context.scene.tool_settings.sculpt.unified_paint_settings
        self.ups.use_unified_size = True
        self.ups.use_locked_size = 'SCENE'

    def ctx(self):
        return bpy.context.temp_override(window=self.win, area=self.area,
                                         region=self.region)

    def frame(self, obj, pull=1.6):
        # select_all only polls in object mode, and framing is also wanted
        # mid-sculpt when the view turns.
        if obj.mode == 'OBJECT':
            bpy.ops.object.select_all(action='DESELECT')
            obj.select_set(True)
            bpy.context.view_layer.objects.active = obj
        bpy.ops.view3d.view_selected()
        self.rv3d.view_distance *= pull

    def look(self, direction):
        """Put the camera on `direction`, looking back at the origin.

        A brush only reaches what the viewport can see, so the surface being
        worked has to be facing front before the stroke is issued."""
        d = Vector(direction).normalized()
        self.rv3d.view_rotation = d.to_track_quat('Z', 'Y')

    def project(self, p):
        c = location_3d_to_region_2d(self.region, self.rv3d, Vector(p))
        return (c.x, c.y) if c else None

    # The essentials library spells several brushes differently from the
    # names the old tool enum used.
    ALIAS = {"Inflate": "Inflate/Deflate", "Crease": "Crease Sharp",
             "Scrape": "Scrape/Fill", "Flatten": "Flatten/Contrast",
             "Pinch": "Pinch/Magnify", "Fill": "Fill/Deepen"}

    def brush(self, name, radius, strength):
        name = self.ALIAS.get(name, name)
        bpy.ops.brush.asset_activate(
            asset_library_type='ESSENTIALS',
            relative_asset_identifier=
            "brushes/essentials_brushes-mesh_sculpt.blend/Brush/" + name)
        br = bpy.context.tool_settings.sculpt.brush
        br.use_locked_size = 'SCENE'
        br.strength = strength
        br.use_frontface = False
        try:
            br.auto_smooth_factor = 0.35
        except Exception:
            pass
        self.ups.unprojected_size = radius
        return br

    def stroke(self, name, path, radius, strength, mode='NORMAL', per_px=3.0):
        """Interpolate `path` into a properly sampled stroke and run it."""
        br = self.brush(name, radius, strength)
        scr = []
        for p in path:
            m = self.project(p)
            if m is None:
                say("  ! %s: point off screen" % name)
                return None
            scr.append((Vector(p), m))
        els, t = [], 0.0
        for (p0, m0), (p1, m1) in zip(scr, scr[1:]):
            dist = math.hypot(m1[0] - m0[0], m1[1] - m0[1])
            steps = max(2, int(dist / per_px))
            for s in range(steps):
                f = s / steps
                els.append({
                    "name": "s", "is_start": not els,
                    "location": tuple(p0.lerp(p1, f)),
                    "mouse": (m0[0] + (m1[0] - m0[0]) * f,
                              m0[1] + (m1[1] - m0[1]) * f),
                    "mouse_event": (m0[0] + (m1[0] - m0[0]) * f,
                                    m0[1] + (m1[1] - m0[1]) * f), "pressure": 1.0,
                    "size": self.ups.size, "time": t,
                    "x_tilt": 0.0, "y_tilt": 0.0})
                t += 1.0
        els.append({"name": "s", "is_start": False,
                    "location": tuple(scr[-1][0]), "mouse": scr[-1][1],
                    "mouse_event": scr[-1][1], "pressure": 1.0,
                    "size": self.ups.size, "time": t,
                    "x_tilt": 0.0, "y_tilt": 0.0})
        r = bpy.ops.sculpt.brush_stroke(stroke=els, mode=mode)
        say("  %-12s %3d pts  r=%.3f  s=%+.2f  %s"
            % (name, len(els), radius, strength, list(r)[0] if r else "?"))
        return r


# ----------------------------------------------------------------- recipes
# Directions are where the camera stands, looking back at the character.
FRONT = (0, -1, 0.10)
FRONT_L = (-0.75, -1, 0.10)
FRONT_R = (0.75, -1, 0.10)
ABOVE = (0, -0.35, 1)
BELOW = (0, -0.9, -0.55)


# After the remesh the model is normalised to a height of 1.0, which shifts
# every landmark. These are the landmarks in the normalised model.
K = ARM_X = ARM_Z = ARM_TIP = FOOT_X = FOOT_Z = 0.0


def use_variant(tag):
    """Point the module at one variant and recompute its landmarks.

    The remesh normalises the model to a height of 1.0, which moves every
    landmark, so the stroke coordinates have to be derived rather than typed."""
    global ARM_LOBE, FOOT_LOBE, LIFT, K, ARM_X, ARM_Z, ARM_TIP, FOOT_X, FOOT_Z
    v = VARIANTS.get(tag, VARIANTS["g3"])
    ARM_LOBE, FOOT_LOBE, LIFT = v["arm"], v["foot"], v["lift"]
    K = 1.0 / (1.0 + LIFT + FOOT_LOBE["rz"] - FOOT_LOBE["z"])
    ARM_X = ARM_LOBE["x"] * K
    ARM_Z = (ARM_LOBE["z"] + LIFT + ARM_LOBE["droop"]
             + FOOT_LOBE["rz"] - FOOT_LOBE["z"]) * K
    ARM_TIP = (ARM_LOBE["x"] + ARM_LOBE["rx"]) * K
    FOOT_X = FOOT_LOBE["x"] * K
    FOOT_Z = FOOT_LOBE["rz"] * K


def _ring(cx, cz, r, n=28, phase=0.0):
    """A circle in the y-z plane: the seam where a limb meets the body."""
    return [(cx, r * math.cos(2 * math.pi * i / n + phase),
             cz + r * math.sin(2 * math.pi * i / n + phase))
            for i in range(n + 1)]


def blend_seams(sc, passes=4, arm_r=0.125, foot_r=0.130):
    """Smooth the shoulder and ankle seams until the limb is one volume.

    A voxel remesh unions volumes hard: the arm keeps its own curvature right
    up to the body and leaves a circular seam that reads, in render, as a ball
    stuck on the side. The brush traces that seam ring, viewed down the arm's
    own axis so the whole ring is on screen at once and the stroke covers it
    evenly. This is the move that turns two volumes into one limb, and the
    reason the arms are sculpted rather than modelled."""
    ob = ob_of(sc)
    for p in range(passes):
        ph = p * 0.4
        for sgn in (-1.0, 1.0):
            sc.look((sgn * 1.0, -0.40, 0.18)); sc.frame(ob, 1.35)
            sc.stroke("Smooth", _ring(sgn * ARM_X, ARM_Z, 0.118, phase=ph),
                      arm_r, 1.0)
            sc.look((sgn * 1.0, -0.40, -0.22)); sc.frame(ob, 1.35)
            sc.stroke("Smooth", _ring(sgn * FOOT_X, FOOT_Z + 0.030, 0.120,
                                      phase=ph), foot_r, 0.9)


_OB = []
def ob_of(sc):
    return _OB[0]


def crown(sc, ob, strength=0.28):
    """Broaden the dome. The measured profile narrows faster than the
    reference reads, and a narrow crown is the chess pawn the brief rejects."""
    sc.look(FRONT); sc.frame(ob, 1.55)
    sc.stroke("Inflate", [(0.0, 0.0, 0.74), (0.0, 0.0, 0.88)], 0.235, strength)
    sc.stroke("Smooth", [(0.0, 0.0, 0.70), (0.0, 0.0, 0.99)], 0.240, 0.50)


def g1(sc, ob):
    """G1 - soft liquid character.

    Everything molten: the seams are smoothed until no trace of a join is
    left, the belly is given weight, and the crown is pushed broad so the
    whole figure reads as one drop of liquid rather than a stack of parts."""
    blend_seams(sc, passes=6, arm_r=0.145, foot_r=0.145)
    sc.look(FRONT); sc.frame(ob, 1.55)
    sc.stroke("Inflate", [(0.0, 0.0, 0.34), (0.0, 0.0, 0.25)], 0.215, 0.26)
    crown(sc, ob, strength=0.34)


def g2(sc, ob):
    """G2 - sculptural premium.

    Fewer, more deliberate transitions: the seam is softened but not erased,
    a shallow scoop states the shoulder, and the arm tapers slightly towards
    its end so the limb has direction."""
    blend_seams(sc, passes=2, arm_r=0.100, foot_r=0.105)
    sc.look(FRONT); sc.frame(ob, 1.55)
    for sgn in (-1.0, 1.0):
        sc.stroke("Scrape", [(sgn * (ARM_X - 0.03), 0.0, ARM_Z + 0.165),
                             (sgn * (ARM_X + 0.08), 0.0, ARM_Z + 0.100)], 0.090, 0.16)
        sc.stroke("Pinch", [(sgn * (ARM_TIP - 0.05), 0.0, ARM_Z - 0.005)], 0.065, 0.18)
    crown(sc, ob, strength=0.18)


def g3(sc, ob):
    """G3 - reference reconstruction.

    Nothing is pulled: grabbing an arm tip puts a spike on it. The work is in
    the seam, where two volumes have to become one limb, plus a little depth
    so the arm keeps its volume in profile."""
    blend_seams(sc, passes=4)
    sc.look(ABOVE); sc.frame(ob, 1.5)
    for sgn in (-1.0, 1.0):
        sc.stroke("Inflate", [(sgn * (ARM_X + 0.09), -0.05, ARM_Z),
                              (sgn * (ARM_X + 0.09), 0.05, ARM_Z)], 0.115, 0.22)
    crown(sc, ob, strength=0.26)


RECIPES = {"g1": g1, "g2": g2, "g3": g3}


# ------------------------------------------------------------- clay renders
VIEWS = [("front", 0.0, 4.0), ("q34", 38.0, 8.0), ("side", 90.0, 5.0),
         ("rear", 180.0, 6.0), ("high", 28.0, 42.0)]


def clay_render(ob, tag, px=460, engine='BLENDER_WORKBENCH'):
    sc = bpy.context.scene
    sc.render.engine = engine
    sc.render.resolution_x = sc.render.resolution_y = px
    sc.render.film_transparent = False
    try:
        sh = sc.display.shading
        sh.light = 'STUDIO'; sh.studio_light = 'Default'
        sh.color_type = 'SINGLE'
        sh.single_color = (0.58, 0.575, 0.565)
        sh.show_cavity = True
        sh.cavity_type = 'BOTH'
        sh.show_shadows = True
    except Exception as e:
        say("shading setup:", e)
    cam = bpy.data.objects.get("ClayCam")
    if cam is None:
        cd = bpy.data.cameras.new("ClayCam"); cd.lens = 80
        cam = bpy.data.objects.new("ClayCam", cd)
        sc.collection.objects.link(cam)
    sc.camera = cam
    d = os.path.join(OUT, "sculpt", tag)
    os.makedirs(d, exist_ok=True)
    tgt = Vector((0.0, 0.0, 0.50))
    outs = []
    for name, ang, elev in VIEWS:
        a = math.radians(ang); e = math.radians(elev)
        dist = 3.0
        cam.location = tgt + Vector((math.sin(a) * math.cos(e) * dist,
                                     -math.cos(a) * math.cos(e) * dist,
                                     math.sin(e) * dist))
        cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(d, name + ".png")
        bpy.ops.render.render(write_still=True)
        outs.append(name)
    say("rendered %s: %s" % (tag, ", ".join(outs)))


def build(tag):
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    use_variant(tag)
    ob = block_in2()
    _OB[:] = [ob]
    sc = Sculptor()
    with sc.ctx():
        sc.frame(ob, 1.55)
        bpy.ops.object.mode_set(mode='SCULPT')
        say("sculpting %s" % tag.upper())
        before = [v.co.copy() for v in ob.data.vertices]
        if tag in RECIPES:
            RECIPES[tag](sc, ob)
        else:
            say("no strokes: raw block-in")
        bpy.ops.object.mode_set(mode='OBJECT')
        moved = sum(1 for a, b in zip(before, ob.data.vertices)
                    if (a - b.co).length > 1e-5)
        say("%d of %d vertices moved" % (moved, len(before)))
    dep = bpy.context.evaluated_depsgraph_get()
    bb = [ob.matrix_world @ Vector(c) for c in ob.evaluated_get(dep).bound_box]
    w = max(v.x for v in bb) - min(v.x for v in bb)
    h = max(v.z for v in bb) - min(v.z for v in bb)
    say("%s: width %.3f height %.3f  w:h %.3f (reference 1.011)"
        % (tag.upper(), w, h, w / h))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "sculpt_%s.blend" % tag))
    clay_render(ob, tag)
    return ob


_tag = globals().get("TAG", os.environ.get("BLOCK", "g3"))
build(_tag)
result = "\n".join(LOG)
