"""Sculpt Fe out of one mass of liquid.

Runs INSIDE a live Blender application (see blender_session.py). It will not
work under the bpy module: sculpt brushes need a 3D viewport region.

    python3 tools/fe/blender_session.py start
    python3 tools/fe/fe_sculpt.py g3a            # drives the live session

HOW THIS DIFFERS FROM THE LAST PASS. Fusing ellipsoids and smoothing the
intersections gave a body with an arm pressed onto it and a shoe under it; the
join was always going to be legible because the two volumes never belonged to
each other. Here there is one volume. The arms and the contact lobes are drawn
OUT of it with Elastic Grab, which carries a wide region of surrounding
surface along with the pull - so the root is broad and continuous by
construction rather than by smoothing - and the stretched area is then
re-meshed and rebuilt with Clay Strips, exactly as the limb of a sculpted
character is made by hand.

THE PHASES.
    0  base mass      one asymmetric lofted volume, no limbs at all
    1  draw           Elastic Grab pulls arms and lobes out of it; remesh
    2  mass           Clay Strips and Inflate build the volume back up
    3  planes         Scrape and Flatten break the egg and seat the feet
    4  resolve        Pinch the central separation, Smooth, remesh, subdivide

STROKES MUST BE SAMPLED AND CARRY A CURSOR. A brush drag emits a point every
few pixels, so every path below is interpolated to about one element per three
pixels of screen travel; and every element needs mouse_event to hold the real
cursor position, or the operator reports FINISHED and moves nothing at all.
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector
from bpy_extras.view3d_utils import location_3d_to_region_2d

HERE = "/home/user/ShowcaseE26/tools/fe"
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import importlib, fe_anatomy
importlib.reload(fe_anatomy)
from fe_anatomy import profile_at

OUT = os.path.join(HERE, "build")
LOG = []
def say(*a):
    s = " ".join(str(x) for x in a)
    # Per-stroke lines (indented) go to Blender's stdout only. The socket
    # bridge truncates a long reply, and a sculpt is hundreds of strokes.
    if not s.startswith("  "):
        LOG.append(s)
        print("SCULPT:", s, flush=True)
    elif globals().get("DEBUG_STROKES"):
        print("SCULPT:", s, flush=True)


# ------------------------------------------------------------- phase 0: mass
# Measured off the reference mask, scanline by scanline, in body heights.
# This replaces the older table, which was measured from a different crop and
# put the widest point of the body at 56% of the height. The reference is not
# built that way: it is bottom-heavy, widest at about 40%, with a soft waist
# just above the ground and a gentle flare where the weight settles. Both
# reviewers said the candidates were "tall and narrow where the reference is
# wide and squat" - this table is why they were right.
# Measured off the reference mask, then corrected for what a lathe can
# honestly carry. Two of the measurements are not body width at all: the
# widening below z=0.20 is the two feet standing side by side, and the dip at
# z=0.16 is the gap between them. Spun around the axis they become a skirt
# with a horizontal lip - a lamp base, which is exactly what the last preview
# produced. So the lathe tapers smoothly to a narrow rounded bottom and the
# width down there is built later, as two lobes, which is also where the
# central valley comes from.
#
# The crown is held full further up than the raw measurement, and then turned
# over quickly. Measured width falling steadily from mid-body gives a cone;
# a dome is wide almost to the top and then closes fast.
# Third correction, and the same mistake each time: a silhouette mask is not
# a body profile. The mask's widening below z=0.20 is the two feet standing
# side by side, and its bulge between z=0.32 and z=0.56 is the ARMS. Spun
# round the axis the first became a lamp base and the second made the torso
# as wide at the shoulder as the whole figure should be - at which point an
# arm of honest length has nowhere to protrude to and sinks back into the
# body, which is exactly what happened. The torso here is the body only; the
# feet and the arms add their own width, as they do in the drawing.
REF_PROFILE = [
    (0.000, 0.196), (0.040, 0.218), (0.090, 0.235), (0.160, 0.252),
    (0.240, 0.270), (0.320, 0.288), (0.400, 0.299), (0.470, 0.304),
    (0.540, 0.304), (0.620, 0.300), (0.700, 0.291), (0.780, 0.279),
    (0.850, 0.261), (0.900, 0.239), (0.940, 0.199), (0.970, 0.148),
    (0.990, 0.090), (1.000, 0.000),
]
# Narrower again, and this time for a reason that only the overlay could
# show. For a hanging arm to read at all there has to be air between it and
# the flank, and an implicit surface gives none: two volumes closer than
# about one and a half radii simply merge. With a torso half-width of 0.36
# the arm had to sit at 0.53 to clear it, which makes the whole figure 1.27
# wide against the reference's 1.01. The reference resolves this by having a
# narrower body than the silhouette suggests - the width in the drawing is
# the arms hanging beside it, not the torso.


def body_radius(z):
    """Catmull-Rom through the measured points.

    Linear interpolation into a zero-radius crown gives a cone; that is how
    the first construction became a chess pawn. The spline keeps the dome
    broad until it closes."""
    z = min(max(z, 0.0), 1.0)
    pts = REF_PROFILE
    for i in range(len(pts) - 1):
        z0, r0 = pts[i]
        z1, r1 = pts[i + 1]
        if z <= z1:
            t = (z - z0) / (z1 - z0) if z1 > z0 else 0.0
            pm = pts[i - 1] if i > 0 else pts[i]
            pp = pts[i + 2] if i + 2 < len(pts) else pts[i + 1]
            m0 = (r1 - pm[1]) * 0.5
            m1 = (pp[1] - r0) * 0.5
            t2, t3 = t * t, t * t * t
            return ((2 * t3 - 3 * t2 + 1) * r0 + (t3 - 2 * t2 + t) * m0
                    + (-2 * t3 + 3 * t2) * r1 + (t3 - t2) * m1)
    return 0.0


# A metaball BALL does not put its surface at its radius. Measured here:
# an isolated element of radius R at threshold 0.6 and stiffness 2.0 gives a
# sphere of radius 0.575 R, and inside a densely sampled chain, where
# neighbouring elements add to each other, it settles near 0.70 R.
MB_GAIN = 0.70


def _bezier3(p0, p1, p2, p3, t):
    u = 1.0 - t
    return tuple(u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c
                 + t ** 3 * d for a, b, c, d in zip(p0, p1, p2, p3))


def _bezier(p0, p1, p2, t):
    u = 1.0 - t
    return tuple(u * u * a + 2 * u * t * b + t * t * c
                 for a, b, c in zip(p0, p1, p2))


def skeleton(spec):
    """Where Fe's volume lives, as a list of (centre, radius) along a spine.

    This replaces growing the limbs out of a finished torso with sculpt
    strokes, which is what five passes of this work kept failing at. The
    failure was not in the tuning. A brush that pulls a limb out of a body
    wall picks up a disc of the wall and carries it, so what arrives is a
    sphere joined by a neck; a brush that fills instead of pulls will not
    carry material past the end of the form at all; and a brush wide enough
    to move the whole shoulder moves the torso with it. The arms were a
    sphere on a stem, then nothing, then a swelling indistinguishable from
    the body.

    So the arms and the contact lobes are part of the volume from the start.
    The body is a skeleton - a spine, two arm curves, two lobes - thickened
    into one implicit surface. The union of implicit volumes is smooth
    everywhere by construction: there is no seam to hide, no intersection to
    smooth out and no horizontal shoulder ridge, because nothing is ever
    joined. That is also, literally, what the brief asks for - one living
    volume of liquid - rather than a description of one.

    The asymmetry is built in here too, as different numbers for the two
    sides, which is cheaper and far more convincing than trying to break a
    mirrored mesh afterwards."""
    a, f = spec["arm"], spec["foot"]
    lean, sag = spec["lean"], spec["sag"]
    el = []

    # --- spine
    # The spine carries the INSCRIBED radius, not the profile half-width.
    # This is the difference between a dome and an egg: a sphere of the
    # profile's own radius sitting at z=0.96 reaches up to z=1.15, so a
    # spine built straight off the profile grows a tall ovoid crown no
    # matter what the profile says. The largest sphere that fits inside the
    # surface at a given height is the right radius, and the union of those
    # spheres is the body.
    crown = spec.get("crown", 1.0)

    dome = spec.get("dome", 0.0)

    def cf(zz):
        # how much of the crown's width this candidate keeps
        u = min(1.0, max(0.0, (zz - 0.52) / 0.40))
        k = 1.0 + (crown - 1.0) * (u * u * (3.0 - 2.0 * u))
        # and a separate fullness high in the body that falls away again
        # before the apex. Widening the whole crown makes the head bigger;
        # this makes it rounder - fuller through the upper body, turning
        # over sooner at the top - which is the difference between a relaxed
        # dome and a tall egg. It stops short of the apex deliberately: a
        # bulge that reached it would be a forehead.
        v = min(1.0, max(0.0, (zz - 0.60) / 0.37))
        return k * (1.0 + dome * math.sin(math.pi * v))

    def inscribed(zc):
        best = 1e9
        k = 0
        while k <= 120:
            zz = k / 120.0
            d = math.hypot(body_radius(zz) * cf(zz) * (1.0 + sag * 0.5 *
                           (1.0 + math.cos(math.pi * min(1.0, zz / 0.78)))),
                           zz - zc)
            best = min(best, d)
            k += 1
        return min(best, abs(zc) + body_radius(0.0), abs(1.0 - zc))

    # Curvature variation along the spine, and a forward carriage low in
    # the body. Neither is anatomy: there is no chest, no hip and no waist
    # here, only a volume that is fuller in one place than another, which is
    # what stops the torso reading as a revolved ellipse. The crown leans
    # back by a fraction of the same amount, so the whole figure sits rather
    # than stands to attention.
    belly = spec.get("belly", 0.0)
    wave = spec.get("wave", 0.0)
    z = 0.02
    while z <= 0.985:
        r = inscribed(z)
        if r > 0.012:
            u = min(1.0, max(0.0, (z - 0.06) / 0.62))
            yoff = -belly * math.sin(math.pi * u)
            v = min(1.0, max(0.0, (z - 0.68) / 0.30))
            yoff += belly * 0.15 * v * v * (3.0 - 2.0 * v)
            rr = r * (1.0 + wave * math.sin(2.0 * math.pi * (z * 1.1 + 0.18))
                      * (1.0 - 0.30 * z))
            el.append(((lean * math.sin(math.pi * z), yoff, z),
                       rr / MB_GAIN))
        z += 0.013

    for sgn in (-1.0, 1.0):
        # The two sides are deliberately not the same. One arm hangs a
        # little lower and reaches a little further, one lobe is set wider.
        side = 1.0 if sgn > 0 else 0.0
        az = a["z"] + (0.007 if side else -0.005)
        drop = a["drop"] * (1.06 if side else 0.94)
        # Reach is now the protrusion itself. The silhouette overlay against
        # the approved reference settled both this and the arm's gesture:
        # the drawing's arms leave the body high, near the shoulder of the
        # dome, and HANG - out a little and then down the flank to about a
        # third of the height. Every version of this so far has had them
        # sticking out sideways at mid-body, which is why the overlay showed
        # the reference bulging from 0.32 to 0.56 where the model was
        # straight: that bulge is a hanging arm, not a wide torso.
        out = a["reach"] + (0.008 if side else 0.0)
        x0 = body_radius(az)
        p0 = (sgn * x0 * 0.55, 0.0, az)
        # The control point sits outboard and barely below the shoulder, so
        # the arm swings out first and then falls. A control point close to
        # the body gives a limb that drops straight down the flank and
        # disappears into it.
        p1 = (sgn * (x0 + out * 0.98), -0.012, az - drop * 0.10)
        p2 = (sgn * (x0 + out * 1.10), -0.022, az - drop * 0.62)
        p3 = (sgn * (x0 + out * 0.96),
              -0.030 + 0.012 * sgn * (1.0 if side else -0.6), az - drop)
        steps = 22
        for i in range(steps + 1):
            t = i / float(steps)
            c = _bezier3(p0, p1, p2, p3, t)
            # Broad at the root, thinnest two thirds along, a little fuller
            # again at the hand: a mitten, not a cone and not a knob. The
            # numbers matter more than the shape of the curve. At a root
            # radius of 0.43 against a torso of 0.36 the arm was wider than
            # the body it left, so however far it reached it read as a
            # shoulder and not a limb - which is why three passes of
            # lengthening and shortening it changed nothing.
            base = a["tip_r"]
            if t < 0.35:                       # broad organic root
                r = base * (1.45 - 0.55 * t / 0.35)
            elif t < 0.65:                     # soft taper, no wrist
                r = base * (0.90 - 0.12 * (t - 0.35) / 0.30)
            else:                              # rounded terminal form
                r = base * (0.78 + 0.34 * math.sin(
                    math.pi * (t - 0.65) / 0.70))
            el.append((c, r / MB_GAIN))

        # --- contact lobe
        lx = f["x"] * (1.05 if side else 0.96)
        q0 = (sgn * lx * 0.35, 0.0, f["z0"] + 0.085)
        q1 = (sgn * (lx + f["spread"] * 0.55), 0.0, f["z0"] * 0.55)
        q2 = (sgn * (lx + f["spread"]), 0.006 * sgn, 0.052)
        steps = 14
        for i in range(steps + 1):
            t = i / float(steps)
            c = _bezier(q0, q1, q2, t)
            # Flatter than before. The swell at the middle of the curve was
            # reading as a cheek rather than as weight settling.
            r = f["mass_r"] * (0.80 + 0.15 * math.sin(math.pi * t ** 1.25))
            el.append((c, r / MB_GAIN))
    return el


def base_mass(spec, voxel=0.0105, resolution=0.009):
    """Thicken the skeleton into one surface and hand it to the sculptor."""
    el = skeleton(spec)
    mb = bpy.data.metaballs.new("Fe")
    mb.resolution = resolution
    mb.render_resolution = resolution
    mb.threshold = 0.6
    mob = bpy.data.objects.new("Fe_MB", mb)
    bpy.context.collection.objects.link(mob)
    for c, r in el:
        e = mb.elements.new(type='BALL')
        e.co = Vector(c)
        e.radius = r
        e.stiffness = 2.0
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(mob.evaluated_get(dg))
    me.name = "Fe_Body"
    if not len(me.vertices):
        raise RuntimeError("metaball tessellated to nothing")
    bpy.data.objects.remove(mob, do_unlink=True)
    ob = bpy.data.objects.new("Fe_Body", me)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    # The back is flattened here rather than with a brush: scaling y about
    # the body's own axis keeps every transition continuous, where a Scrape
    # pass leaves a plane with an edge where it stopped.
    # Depth. The reference is a front elevation and says nothing about how
    # deep Fe is, and left to itself an implicit body of circular section is
    # exactly as deep as the torso is wide - which, against arms that reach
    # out sideways, makes the whole figure read in profile as a thick
    # optical lens. The interpretation taken here is that Fe is slightly
    # deeper than he is wide: a drop of liquid resting on a surface is, and
    # it gives the three-quarter view something to turn through. The back is
    # still the flatter side, but much less so than before.
    back = spec["back"]
    depth = spec.get("depth", 1.0)
    for v in me.vertices:
        if v.co.y > 0.0:
            v.co.y *= back
        v.co.y *= depth
    me.remesh_voxel_size = voxel
    me.remesh_voxel_adaptivity = 0.0
    bpy.ops.object.voxel_remesh()
    bpy.ops.object.shade_smooth()
    say("base mass: %d elements -> %d verts" % (len(el),
                                                len(ob.data.vertices)))
    return ob


# -------------------------------------------------------------- sculpt rig
FRONT = (0.0, -1.0, 0.10)
FRONT_L = (-0.80, -1.0, 0.10)
FRONT_R = (0.80, -1.0, 0.10)
ABOVE = (0.0, -0.30, 1.0)
BELOW = (0.0, -0.75, -0.72)
LEFT = (-1.0, -0.35, 0.12)
RIGHT = (1.0, -0.35, 0.12)
BACK = (0.0, 1.0, 0.12)


class Sculptor:
    """Everything needed to put a brush on the surface and know it landed."""

    ALIAS = {"Inflate": "Inflate/Deflate", "Crease": "Crease Sharp",
             "Scrape": "Scrape/Fill", "Flatten": "Flatten/Contrast",
             "Pinch": "Pinch/Magnify", "Fill": "Fill/Deepen",
             "Elastic": "Elastic Grab", "Hook": "Elastic Snake Hook",
             "SHook": "Snake Hook"}

    def __init__(self):
        self.win = bpy.context.window_manager.windows[0]
        self.area = next(a for a in self.win.screen.areas if a.type == 'VIEW_3D')
        self.region = next(r for r in self.area.regions if r.type == 'WINDOW')
        self.rv3d = self.area.spaces[0].region_3d
        ts = bpy.context.scene.tool_settings
        self.ts = ts
        self.ups = ts.sculpt.unified_paint_settings
        self.ups.use_unified_size = True
        self.ups.use_locked_size = 'SCENE'
        ts.sculpt.use_symmetry_x = False
        self.ob = None

    def ctx(self):
        return bpy.context.temp_override(window=self.win, area=self.area,
                                         region=self.region)

    # -- view ------------------------------------------------------------
    def frame(self, pull=1.5):
        ob = self.ob
        if ob.mode == 'OBJECT':
            bpy.ops.object.select_all(action='DESELECT')
            ob.select_set(True)
            bpy.context.view_layer.objects.active = ob
        bpy.ops.view3d.view_selected()
        self.rv3d.view_distance *= pull

    def look(self, direction, pull=1.5):
        """Put the viewpoint on `direction`, looking back at the character.

        A brush only reaches what the viewport can see, and it raycasts from
        the cursor, so the surface being worked has to face the view before
        the stroke is issued."""
        d = Vector(direction).normalized()
        self.rv3d.view_rotation = d.to_track_quat('Z', 'Y')
        self.frame(pull)

    def project(self, p):
        c = location_3d_to_region_2d(self.region, self.rv3d, Vector(p))
        return (c.x, c.y) if c else None

    # -- brushes ----------------------------------------------------------
    def brush(self, name, radius, strength, front_only=False, **kw):
        bpy.ops.brush.asset_activate(
            asset_library_type='ESSENTIALS',
            relative_asset_identifier=
            "brushes/essentials_brushes-mesh_sculpt.blend/Brush/"
            + self.ALIAS.get(name, name))
        br = self.ts.sculpt.brush
        br.use_locked_size = 'SCENE'
        br.strength = abs(strength)
        # Not every brush has a direction (Elastic Grab does not), and the
        # ones that do do not all spell it the same way.
        if strength < 0:
            try:
                br.direction = 'SUBTRACT'
            except TypeError:
                br.strength = strength
        br.use_frontface = front_only
        for k, v in kw.items():
            try:
                setattr(br, k, v)
            except Exception as e:
                say("  ! %s.%s: %s" % (name, k, e))
        # MEASURED, not assumed. unprojected_size is not the world radius:
        # the patch a dab actually moves comes out at about 0.55 of it, and
        # anything under ~0.18 moves nothing at all while the operator still
        # reports FINISHED. Every radius in this file is the real one, in
        # body heights, and is converted here.
        self.ups.unprojected_size = max(0.19, radius / 0.55)
        return br

    def stroke(self, name, path, radius, strength, per_px=3.0,
               passes=1, **kw):
        """Interpolate a path into a properly sampled stroke and run it."""
        self.brush(name, radius, strength, **kw)
        scr = []
        for p in path:
            m = self.project(p)
            if m is None:
                say("  ! %s: point off screen" % name)
                return None
            scr.append((Vector(p), m))
        els, t = [], 0.0

        def el(loc, mouse, start=False):
            return {"name": "s", "is_start": start, "location": tuple(loc),
                    "mouse": mouse, "mouse_event": mouse, "pressure": 1.0,
                    "size": self.ups.size, "time": t,
                    "x_tilt": 0.0, "y_tilt": 0.0}

        if len(scr) == 1:
            # A one-element stroke that is not a stroke start does nothing at
            # all: the operator needs a start and at least one dab after it.
            p0, m0 = scr[0]
            for i in range(6):
                els.append(el(p0, m0, not els))
                t += 1.0
        for (p0, m0), (p1, m1) in zip(scr, scr[1:]):
            dist = math.hypot(m1[0] - m0[0], m1[1] - m0[1])
            steps = max(2, int(dist / per_px))
            for s in range(steps):
                f = s / steps
                mouse = (m0[0] + (m1[0] - m0[0]) * f,
                         m0[1] + (m1[1] - m0[1]) * f)
                els.append(el(p0.lerp(p1, f), mouse, not els))
                t += 1.0
        els.append(el(scr[-1][0], scr[-1][1], not els))
        if passes > 1:
            # Surface brushes move the surface a fraction of the brush radius
            # per dab. One pass of a short path is a whisper; building real
            # mass means going over the form repeatedly, the way a sculptor
            # does, not turning the strength up until it tears.
            out = None
            for _ in range(passes):
                out = self.stroke(name, path, radius, strength,
                                  per_px=per_px, **kw)
            return out
        dbg = globals().get("DEBUG_STROKES")
        pre = [v.co.copy() for v in self.ob.data.vertices] if dbg else None
        r = bpy.ops.sculpt.brush_stroke(stroke=els, mode='NORMAL')
        extra = ""
        if dbg:
            d = [(a - v.co).length for a, v in zip(pre, self.ob.data.vertices)]
            extra = "  moved %d  max %.4f" % (sum(1 for x in d if x > 1e-5),
                                              max(d) if d else 0.0)
        say("  %-13s %3d pts  r=%.3f  s=%+.2f  %s%s"
            % (name, len(els), radius, strength, list(r)[0] if r else "?", extra))
        return r

    # -- housekeeping ------------------------------------------------------
    def remesh(self, voxel, adaptivity=0.0):
        """Re-even the mesh between phases.

        Drawing a limb out of a wall stretches the quads there to several
        times their neighbours' size, and every brush after that behaves
        differently on the stretched patch. Remeshing between phases is not
        tidying, it is what makes the later strokes predictable."""
        mode = self.ob.mode
        if mode != 'OBJECT':
            bpy.ops.object.mode_set(mode='OBJECT')
        me = self.ob.data
        me.remesh_voxel_size = voxel
        me.remesh_voxel_adaptivity = adaptivity
        bpy.ops.object.voxel_remesh()
        bpy.ops.object.shade_smooth()
        if mode != 'OBJECT':
            bpy.ops.object.mode_set(mode=mode)
        say("  remesh %.4f -> %d verts" % (voxel, len(me.vertices)))


LOWFRONT = (0.0, -0.88, -0.42)


def limb_tip(ob, sgn, z_lo, z_hi):
    """Where the limb actually ends, measured off the mesh.

    This matters more than it sounds. A hook stroke never reaches the end of
    the path it was given - the material lags behind the cursor - so a later
    stroke aimed at the path's end raycasts into empty air, reports FINISHED
    and does nothing. Every stroke after a draw is aimed at measured
    geometry, not at the number that was asked for."""
    best = None
    for v in ob.data.vertices:
        if z_lo <= v.co.z <= z_hi:
            if best is None or sgn * v.co.x > sgn * best.x:
                best = v.co.copy()
    return best


def lobe_tip(ob, sgn):
    """The outermost low point of a contact lobe."""
    best, score = None, -1e9
    for v in ob.data.vertices:
        if v.co.z < 0.22:
            sc_ = sgn * v.co.x - 1.4 * v.co.z
            if sc_ > score:
                score, best = sc_, v.co.copy()
    return best


# ------------------------------------------------------- phase 1: drawing
def thicken(sc, path, radius, cycles, smooth=0.30):
    """Alternate Inflate with a light Smooth to actually build volume.

    Inflate pushes along the normal, so it flattens the curvature it is
    working on and converges after two or three passes - the displacement
    falls off tenfold while the log still says FINISHED. Smoothing between
    passes restores the curvature and the next Inflate bites again. This is
    how a thin drawn limb is fattened into one with substance."""
    for _ in range(cycles):
        sc.stroke("Inflate", path, radius, 1.0)
        sc.stroke("Smooth", path, radius * 0.95, smooth)


def grow(sc, sgn, tip_of, direction, out, r0, r1, max_steps=9,
         settle=0.12, vp=0.70):
    """Extend a limb a measured step at a time until it has gone far enough.

    Two things make this work where every earlier attempt failed.

    The first is volume preservation. Elastic Grab's
    elastic_deform_volume_preservation is not a finishing touch, it is the
    gain control: at 0.78 with GRAB_BISCALE the same stroke that moves the
    surface 0.82 at 0.0 moves it 0.012, which is why hours of stroke tuning
    produced arms that did not exist. Measured, at a fixed path: 0.0 -> 0.82,
    0.30 -> 0.50, 0.45 -> 0.42, 0.60 -> 0.29, 0.70 -> 0.17.

    The second is that the loop is closed. The relation between the path
    asked for and the distance the surface travels is strongly non-linear and
    changes as the limb thins, so nothing here is open-loop: each step pulls
    a little, the mesh is re-measured, and the loop stops when the limb has
    reached where it was meant to go. That is also what keeps the limb from
    becoming a sphere - a single long pull translates one region and necks
    the material behind it, while a series of short pulls keeps picking up
    new material at the advancing end.

    Clay Strips fills the step behind each pull. It cannot grow the limb on
    its own: it levels toward the surface it finds and will not carry
    material past the end of the form - asked to do that, it quietly did
    nothing and the arms vanished."""
    dx, dz = direction
    t0 = tip_of()
    goal = abs(t0.x) + out
    for i in range(max_steps):
        t = tip_of()
        done = (abs(t.x) - abs(t0.x)) / max(out, 1e-6)
        if done >= 1.0:
            break
        f = min(1.0, max(0.0, done))
        r = r0 + (r1 - r0) * f
        step = 0.018 * (1.0 - 0.35 * f)
        back = (t.x - dx * step * 1.2, 0.0, t.z - dz * step * 1.2)
        sc.stroke("Elastic",
                  [(t.x - dx * step * 0.25, 0.0, t.z - dz * step * 0.25),
                   (t.x + dx * step * 0.5, 0.0, t.z + dz * step * 0.5),
                   (t.x + dx * step, 0.0, t.z + dz * step)],
                  r, 1.0, elastic_deform_type='GRAB',
                  elastic_deform_volume_preservation=vp)
        t2 = tip_of()
        pm = ((back[0] + t2.x) * 0.5, 0.0, (back[2] + t2.z) * 0.5)
        sc.stroke("Clay Strips", [back, pm, (t2.x * 0.94, 0.0, t2.z)],
                  r * 0.90, 0.45, tip_roundness=1.0, passes=2)
        sc.stroke("Smooth", [back, pm], r * 0.80, settle)
    say("  grew to %.3f (goal %.3f)" % (abs(tip_of().x), goal))


def draw_arm(sc, sgn, a):
    """Grow an arm out of the body wall as one tapering volume.

    Fe's arm is a mitten drawn out of liquid: broad where it leaves the body,
    curving down and out, a little flattened at the end. There is no shoulder
    and no wrist, so nothing here states one - the limb is the same material
    continuing, and the only thing that changes along it is how much of it
    there is."""
    z, reach, drop = a["z"], a["reach"], a["drop"]
    x0 = body_radius(z)
    ob = sc.ob
    sc.look(FRONT, 1.6)

    # The root. One wide, soft deposit against the body wall, so the arm
    # leaves the torso from a broad base rather than a socket.
    sc.stroke("Clay Strips",
              [(sgn * (x0 - 0.05), 0.0, z + 0.075),
               (sgn * (x0 - 0.02), 0.0, z),
               (sgn * (x0 - 0.05), 0.0, z - 0.080)],
              a["mass_r"], 0.70, tip_roundness=1.0, passes=4)
    sc.stroke("Smooth", [(sgn * (x0 - 0.04), 0.0, z)], a["mass_r"], 0.20)

    # The limb. Direction is out and slightly down; the radius shrinks along
    # it, which is the taper.
    # How far the arm travels is a small number, and getting it wrong in
    # either direction is what produced both of the last two failures. The
    # reference's widest body point is at half-width 0.42 and its overall
    # width:height is 1.01, so the hands reach only about 0.09 past the
    # torso. Longer than that and the arms stop being mittens; the brush
    # radius then has to shrink to match, because a grab wider than the limb
    # it is growing picks up the torso and moves that instead.
    # How far the arm travels is a small number, and getting it wrong in
    # either direction produced both of the last two failures. The
    # reference's widest body point sits at half-width 0.42 and its overall
    # width:height is 1.01, so the hands reach only about 0.09 past the
    # torso. Longer and the arms stop being mittens; the brush then has to
    # shrink to match, because a grab wider than the limb it is growing
    # picks up the torso and moves that instead.
    out = reach + 0.040
    dz = -drop / max(out + 0.14, 1e-6)
    dx = sgn * (1.0 - min(0.45, abs(dz)))
    band = (z - 0.30, z + 0.22)
    grow(sc, sgn, lambda: limb_tip(ob, sgn, band[0], band[1]),
         (dx, dz), out, a["tip_r"] * 1.05, a["tip_r"] * 0.80)

    # Curvature. A short Elastic Grab at the end only, enough to bend the
    # limb rather than translate it.
    t = limb_tip(ob, sgn, band[0], band[1])
    sc.stroke("Elastic", [(t.x * 0.94, 0.0, t.z),
                          (t.x * 0.98, 0.0, t.z - drop * 0.55)],
              a["tip_r"] * 1.5, 0.65, elastic_deform_type='GRAB_BISCALE',
              elastic_deform_volume_preservation=0.80)

    # The end is flattened, not rounded off: a hand-shaped paddle reads as a
    # hand, a sphere reads as a bead.
    t = limb_tip(ob, sgn, band[0] - 0.08, band[1])
    sc.look(RIGHT if sgn > 0 else LEFT, 1.5)
    sc.stroke("Flatten", [(t.x * 0.985, -0.045, t.z),
                          (t.x * 0.985, 0.045, t.z)],
              a["tip_r"] * 1.1, 0.40, passes=2)

    # The undercut. Without a concave transition beneath it, a limb grown out
    # of a body is only a swelling - which is exactly what the previous pass
    # produced: soft, continuous and completely unreadable as an arm. A
    # shallow valley under the root is the one feature that makes it read,
    # and it stays shallow because Fe has no shoulder joint to state.
    t = limb_tip(ob, sgn, band[0], band[1])
    sc.look(FRONT, 1.6)
    sc.stroke("Scrape", [(sgn * (x0 - 0.045), 0.0, z - 0.090),
                         (t.x * 0.70, 0.0, t.z - 0.075)],
              a["tip_r"] * 0.95, 0.50, passes=2)
    sc.stroke("Smooth", [(sgn * (x0 - 0.045), 0.0, z - 0.090),
                         (t.x * 0.70, 0.0, t.z - 0.075)],
              a["tip_r"] * 0.70, 0.18)

    # The junction is unified last - gently. Three wide smoothing passes at
    # full strength is what erased the arms into the torso: a smooth with a
    # radius larger than the limb does not blend the limb, it removes it.
    for d in (FRONT, FRONT_L, FRONT_R):
        sc.look(d, 1.6)
        sc.stroke("Smooth", [(sgn * (x0 - 0.04), 0.0, z + 0.055),
                             (sgn * (x0 + 0.02), 0.0, z + 0.015)],
                  a["root_r"] * 0.70, 0.26)


def widen_base(sc, sgn, f):
    """Let the lower body divide into a contact lobe.

    A lobe is not a limb. It is what the bottom of a heavy liquid body does
    when it rests on something, so nothing is pulled down here and nothing is
    inflated into a ball: material is laid outward and downward along the
    lower flank with the same Clay Strips pass the arm uses, the underside is
    flattened where it meets the ground, and the valley between the two lobes
    is cut later from below, out of that one continuous floor."""
    ob = sc.ob
    sc.look(LOWFRONT, 1.5)
    x0 = body_radius(f["z0"])
    sc.stroke("Clay Strips",
              [(sgn * (x0 - 0.04), 0.0, f["z0"] + 0.06),
               (sgn * (x0 - 0.01), 0.0, f["z0"]),
               (sgn * (x0 - 0.03), 0.0, f["z0"] - 0.055)],
              f["mass_r"], 0.55, tip_roundness=1.0, passes=3)
    grow(sc, sgn, lambda: lobe_tip(ob, sgn), (sgn * 0.86, -0.51),
         f["spread"], f["mass_r"] * 0.80, f["mass_r"] * 0.55,
         settle=0.18, vp=0.76)
    sc.look(BELOW, 1.45)
    lt = lobe_tip(ob, sgn)
    sc.stroke("Flatten", [(lt.x * 0.72, -0.075, lt.z + 0.015),
                          (lt.x * 0.72, 0.075, lt.z + 0.015)],
              f["sole_r"], 0.55, passes=3)
    sc.look(LOWFRONT, 1.5)
    sc.stroke("Smooth", [(sgn * (x0 - 0.02), 0.0, f["z0"] + 0.05),
                         (sgn * (x0 + 0.04), 0.0, f["z0"] - 0.02)],
              f["mass_r"] * 1.15, 0.40, passes=2)


# ---------------------------------------------------------- phase 2: mass
def build_mass(sc, spec):
    """Give the limbs depth, so they are solid in glass and not flanges.

    The glass diagnostic was unambiguous: candidates that looked acceptable
    in grey showed the arms as transparent fins, because there was not
    enough material front to back for refraction to register at all.

    The depth is laid with Clay Strips viewed from in front and from behind,
    which deposits toward the viewer. Inflate was the obvious choice and is
    the wrong one - it pushes along the surface normal, so on a limb that
    already points sideways it only makes the limb wider, and repeated it
    turns the limb into a ball. Everything that used to inflate here is
    gone."""
    a, f = spec["arm"], spec["foot"]
    ob = sc.ob
    z, x0 = a["z"], body_radius(a["z"])
    sgn = 1.0
    t = limb_tip(ob, sgn, z - 0.30, z + 0.22)
    root = (sgn * (x0 - 0.01), 0.0, z - 0.01)
    mid = ((t.x + root[0]) * 0.5, 0.0, (t.z + root[2]) * 0.5)
    arm = [root, mid, (t.x * 0.93, 0.0, t.z)]
    lobe = [(sgn * (f["x"] + f["spread"] * 0.30), 0.0, f["z0"] * 0.85),
            (sgn * (f["x"] + f["spread"] * 0.95), 0.0, f["z0"] * 0.35)]
    for d in (FRONT, BACK):
        sc.look(d, 1.6)
        sc.stroke("Clay Strips", arm, a["depth_r"], a["depth_s"] * 0.50,
                  tip_roundness=1.0, passes=max(2, a["depth_n"] // 2))
        sc.stroke("Smooth", arm, a["depth_r"] * 0.95, 0.22)
        sc.stroke("Clay Strips", lobe, f["clay_r"], 0.50,
                  tip_roundness=1.0, passes=2)
        sc.stroke("Smooth", lobe, f["clay_r"] * 0.95, 0.22)
    sc.look(FRONT, 1.6)
    sc.stroke("Smooth", arm, a["clay_r"] * 1.30, 0.45, passes=2)
    sc.stroke("Smooth", lobe, f["clay_r"] * 1.25, 0.45, passes=2)


def shape_hands(sc, spec):
    """Flatten the ends of the arms and settle the undersides.

    The hands are the only part of Fe that is not a round section. A rounded
    end reads as a bead on a stem however well the limb behind it is formed,
    so each one is pressed flat along the arm's own axis and given a slight
    downward turn."""
    a = spec["arm"]
    ob = sc.ob
    for sgn in (1.0, -1.0):
        band = (a["z"] - 0.34, a["z"] + 0.22)
        t = limb_tip(ob, sgn, band[0], band[1])
        sc.look(RIGHT if sgn > 0 else LEFT, 1.5)
        sc.stroke("Flatten", [(t.x * 0.985, -0.050, t.z + 0.010),
                              (t.x * 0.985, 0.050, t.z - 0.010)],
                  a["tip_r"] * 1.25, 0.45, passes=2)
        sc.look(FRONT, 1.6)
        sc.stroke("Smooth", [(t.x * 0.92, 0.0, t.z)], a["tip_r"] * 1.1, 0.25)


# -------------------------------------------------------- phase 3: planes
def cut_planes(sc, spec):
    """Break the egg.

    An ovoid reads as manufactured because nothing on it is ever flat. These
    are shallow - a plane on the back, a softer one across the face, and the
    contact patches under the lobes - but they are what give the form a front,
    a back and a weight."""
    p = spec["planes"]
    sc.look(BACK, 1.6)
    sc.stroke("Scrape", [(0.0, 0.0, 0.84), (0.03, 0.0, 0.58)],
              p["back_r"], p["back_s"], passes=p["n"])
    sc.look(FRONT, 1.6)
    sc.stroke("Flatten", [(-0.05, 0.0, 0.78), (0.05, 0.0, 0.64)],
              p["face_r"], p["face_s"], passes=p["n"])
    sc.look(BELOW, 1.45)
    for sgn in (1.0,):
        lt = lobe_tip(sc.ob, sgn)
        sc.stroke("Flatten", [(lt.x * 0.9, -0.05, lt.z + 0.008),
                              (lt.x * 0.9, 0.05, lt.z + 0.008)],
                  p["sole_r"], p["sole_s"], passes=p["n"])


# ------------------------------------------------------- phase 4: resolve
def _ring(cx, cz, rad, n=26, phase=0.0):
    """A circle in the y-z plane, viewed down the limb's own axis."""
    return [(cx, rad * math.cos(2 * math.pi * i / n + phase),
             cz + rad * math.sin(2 * math.pi * i / n + phase))
            for i in range(n + 1)]


def resolve(sc, spec):
    """The central valley, then settle whatever is still raw.

    This phase used to carry the symmetry-breaking as well: a grab that
    carried the upper body sideways, another at the apex, an inflated lump
    on one temple, one arm pulled lower than the other. None of it is here
    any more. The asymmetry is in the skeleton now, where it costs nothing
    and reads as the body having grown that way, and the apex grab in
    particular was what pulled the crown into the lopsided point that
    appeared in every candidate."""
    rs = spec["resolve"]
    a = spec["arm"]
    x0 = body_radius(a["z"])
    floor = min(v.co.z for v in sc.ob.data.vertices)
    # the separation between the two contact lobes, cut from below out of
    # one continuous floor rather than left as a gap between two shapes
    sc.look(LOWFRONT, 1.5)
    sc.stroke("Crease", [(0.0, -0.03, floor + 0.012),
                         (0.0, 0.11, floor + 0.045)],
              rs["crease_r"], rs["crease_s"], passes=4)
    sc.look(FRONT, 1.6)
    sc.stroke("Grab", [(0.0, 0.0, floor + 0.015),
                       (0.0, 0.0, floor + 0.015 + rs["arch"])],
              rs["arch_r"], 0.85)
    for sgn in (1.0, -1.0):
        sc.look((sgn * 1.0, -0.42, 0.16), 1.35)
        sc.stroke("Smooth", _ring(sgn * (x0 + 0.015), a["z"] - 0.015, 0.125),
                  rs["seam_r"], rs["seam_s"])
    sc.look(FRONT, 1.6)
    sc.stroke("Smooth", [(0.0, 0.0, 0.72), (0.0, 0.0, 0.99)],
              rs["crown_r"], rs["crown_s"])
    # A last unifying pass over the whole figure. Clay Strips and Scrape both
    # leave facets, and a facet on a glass body shows up as a hard
    # reflection.
    for d in (FRONT, FRONT_L, FRONT_R, BACK):
        sc.look(d, 1.6)
        sc.stroke("Smooth", [(0.0, 0.0, 0.18), (0.0, 0.0, 0.92)],
                  rs["unify_r"], rs["unify_s"], passes=rs["unify_n"])


# --------------------------------------------------------------- candidates
# Three readings of the same character, different in form rather than in
# dimension. Each is a complete sculpt from the same single mass.
def _spec(**kw):
    base = dict(
        lean=0.022, back=0.88, sag=0.10, apex=-0.018, crown=1.0,
        dome=0.0, belly=0.0, wave=0.0, depth=1.0,
        # mass_r is now much larger than tip_r, which is the whole fix for
        # the lollipop: the dome the arm is drawn out of has to be wider
        # than the end of it, or every pass makes the ball bigger and the
        # root thinner.
        arm=dict(z=0.618, reach=0.152, drop=0.300,
                 mass_r=0.160, mass_n=7, pull_r=0.255,
                 root_r=0.190, tip_r=0.108, tip_n=4,
                 clay_r=0.125, clay_s=0.45, clay_n=3, thick_n=3, root_n=3,
                 depth_r=0.150, depth_s=1.0, depth_n=5),
        foot=dict(x=0.135, z0=0.110, z1=0.012, spread=0.105,
                  mass_r=0.240, mass_n=11, sole_r=0.180,
                  clay_r=0.150, clay_s=0.9, clay_n=4),
        planes=dict(back_r=0.230, back_s=0.22, face_r=0.215, face_s=0.16,
                    sole_r=0.145, sole_s=0.45, n=2),
        resolve=dict(crease_r=0.130, crease_s=0.10, arch=0.018, arch_r=0.200,
                     seam_r=0.135, seam_s=0.60, crown_r=0.235, crown_s=0.35,
                     unify_r=0.235, unify_s=0.18, unify_n=2),
        remesh=(0.0105, 0.0085), subdiv=1)
    for k, v in kw.items():
        if isinstance(v, dict) and isinstance(base.get(k), dict):
            base[k] = dict(base[k], **v)
        else:
            base[k] = v
    return base


CANDIDATES = {
    # Closest reconstruction of the approved reference: broad mittens low on
    # the body, a wide stance, nothing stylised beyond what the drawing shows.
    "g3a": _spec(),
    # Organic liquid: lower, heavier, limbs emerging rather than protruding,
    # every transition erased, the body visibly settling under its own weight.
    "g3b": _spec(
        lean=0.030, back=0.90, sag=0.225, apex=-0.026, crown=0.90,
        arm=dict(z=0.585, reach=0.176, drop=0.345,
                 mass_r=0.122, mass_n=9, pull_r=0.230,
                 root_r=0.205, tip_r=0.128, tip_n=6,
                 clay_r=0.140, clay_s=0.35, clay_n=2, thick_n=4, root_n=4,
                 depth_r=0.165, depth_s=1.0, depth_n=6),
        foot=dict(x=0.155, z0=0.185, spread=0.135,
                  mass_r=0.225, mass_n=9, sole_r=0.185,
                  clay_r=0.165, clay_s=0.9, clay_n=5),
        planes=dict(back_r=0.250, back_s=0.14, face_r=0.230, face_s=0.10,
                    sole_r=0.160, sole_s=0.40, n=2),
        resolve=dict(crease_r=0.145, crease_s=0.08, arch=0.024, arch_r=0.215,
                     seam_r=0.155, seam_s=0.75, crown_r=0.255, crown_s=0.45,
                     unify_r=0.250, unify_s=0.22, unify_n=2)),
    # Premium character sculpture: art-directed rather than literal. Taller
    # crown carried further forward, a stated back plane, tighter limbs set
    # higher, more asymmetry. The most designed of the three.
    "g3c": _spec(
        lean=0.046, back=0.78, sag=0.030, apex=-0.040, crown=1.12,
        arm=dict(z=0.655, reach=0.134, drop=0.255,
                 mass_r=0.098, mass_n=6, pull_r=0.185,
                 root_r=0.170, tip_r=0.094, tip_n=4,
                 clay_r=0.115, clay_s=0.55, clay_n=3, thick_n=2, root_n=2,
                 depth_r=0.140, depth_s=1.0, depth_n=4),
        foot=dict(x=0.168, z0=0.128, spread=0.055,
                  mass_r=0.138, mass_n=6, sole_r=0.138,
                  clay_r=0.135, clay_s=0.9, clay_n=3),
        planes=dict(back_r=0.215, back_s=0.34, face_r=0.205, face_s=0.26,
                    sole_r=0.135, sole_s=0.55, n=3),
        resolve=dict(crease_r=0.120, crease_s=0.13, arch=0.014, arch_r=0.180,
                     seam_r=0.120, seam_s=0.50, crown_r=0.215, crown_s=0.25,
                     unify_r=0.215, unify_s=0.15, unify_n=2)),
}

# Refinement of G3-B, which was selected as the development foundation. The
# baseline itself is untouched and still builds as "g3b"; this is a separate
# entry so the two can be rendered side by side.
#
# Nothing added here is anatomy. There is no brow, no chest, no hip and no
# shoulder: the crown is rounder rather than taller, the torso carries its
# weight a little forward and varies in curvature along its length, and the
# arms have a broader root and a fuller rounded end. Every one of those is a
# change to how the existing volume is distributed.
CANDIDATES["g4"] = _spec(
    lean=0.024, back=0.94, sag=0.195, apex=-0.026,
    crown=0.98, dome=0.125, belly=0.012, wave=0.020, depth=1.16,
    arm=dict(z=0.545, reach=0.178, drop=0.300,
             mass_r=0.122, mass_n=9, pull_r=0.230,
             root_r=0.205, tip_r=0.126, tip_n=6,
             clay_r=0.140, clay_s=0.35, clay_n=2, thick_n=4, root_n=4,
             depth_r=0.165, depth_s=1.0, depth_n=6),
    foot=dict(x=0.152, z0=0.180, spread=0.128,
              mass_r=0.212, mass_n=9, sole_r=0.178,
              clay_r=0.165, clay_s=0.9, clay_n=5),
    planes=dict(back_r=0.250, back_s=0.14, face_r=0.230, face_s=0.10,
                sole_r=0.160, sole_s=0.40, n=2),
    resolve=dict(crease_r=0.145, crease_s=0.07, arch=0.020, arch_r=0.215,
                 seam_r=0.155, seam_s=0.75, crown_r=0.255, crown_s=0.45,
                 unify_r=0.250, unify_s=0.22, unify_n=2))


# ------------------------------------------------------------------- study
def study_pose(sc, spec, which):
    """A temporary deformation, to prove the construction can move.

    Not a rig: these are sculpted displacements of the finished mesh, made to
    answer one question - does the arm hold volume when it is lifted, or does
    it collapse into a folded sheet?"""
    a = spec["arm"]
    t = limb_tip(sc.ob, 1.0, a["z"] - 0.30, a["z"] + 0.18)
    tip = (t.x, 0.0, t.z)
    sc.look(FRONT, 1.65)
    if which == "raise":
        # a real lift - about forty-five degrees. The previous tests moved
        # the arm by a few thousandths and proved nothing at all.
        for _ in range(3):
            t = limb_tip(sc.ob, 1.0, a["z"] - 0.34, a["z"] + 0.34)
            sc.stroke("Elastic",
                      [(t.x * 0.95, 0.0, t.z),
                       (t.x * 0.97, 0.0, t.z + 0.085),
                       (t.x * 0.94, 0.0, t.z + 0.155)],
                      0.215, 1.0, elastic_deform_type='GRAB_BISCALE',
                      elastic_deform_volume_preservation=0.85)
    else:                                   # point
        for _ in range(3):
            t = limb_tip(sc.ob, 1.0, a["z"] - 0.34, a["z"] + 0.34)
            sc.stroke("Elastic",
                      [(t.x * 0.95, 0.0, t.z),
                       (t.x + 0.075, 0.0, t.z + 0.02),
                       (t.x + 0.135, 0.0, t.z + 0.035)],
                      0.185, 1.0, elastic_deform_type='GRAB',
                      elastic_deform_volume_preservation=0.75)


# ----------------------------------------------------------------- cameras
# One table, used by every candidate and every render mode, so that nothing
# in a comparison moves except the thing being compared.
VIEWS = [
    ("front",     0.0,   4.0, (0.0, 0.0, 0.50), 3.00, 80),
    ("q34",      38.0,   8.0, (0.0, 0.0, 0.50), 3.00, 80),
    ("side",     90.0,   5.0, (0.0, 0.0, 0.50), 3.00, 80),
    ("rear",    180.0,   6.0, (0.0, 0.0, 0.50), 3.00, 80),
    ("high",     28.0,  44.0, (0.0, 0.0, 0.46), 3.00, 80),
    ("low",      18.0, -26.0, (0.0, 0.0, 0.42), 3.00, 80),
    ("arm_cu",   34.0,  10.0, (0.44, 0.0, 0.43), 1.15, 85),
    ("shldr_cu", 48.0,  24.0, (0.30, 0.0, 0.58), 1.20, 85),
    ("lower_cu", 16.0,   4.0, (0.0, 0.0, 0.13), 1.35, 85),
    ("under",     0.0, -58.0, (0.0, 0.0, 0.06), 1.70, 80),
]
QUICK = ("front", "q34", "side", "arm_cu")


def _camera(sc):
    cam = bpy.data.objects.get("ClayCam")
    if cam is None:
        cam = bpy.data.objects.new("ClayCam", bpy.data.cameras.new("ClayCam"))
        sc.collection.objects.link(cam)
    sc.camera = cam
    return cam


def _shading(mode):
    sh = bpy.context.scene.display.shading
    sh.light = 'STUDIO'
    sh.studio_light = 'Default'
    sh.color_type = 'SINGLE'
    sh.single_color = (0.58, 0.575, 0.565)
    sh.show_shadows = True
    sh.show_specular_highlight = True
    if mode == "curv":
        # Curvature diagnostic: ridges and cavities only, so a lump or a
        # pinch that studio light hides becomes obvious.
        sh.show_cavity = True
        sh.cavity_type = 'BOTH'
        sh.curvature_ridge_factor = 2.0
        sh.curvature_valley_factor = 2.0
        sh.cavity_ridge_factor = 1.6
        sh.cavity_valley_factor = 1.6
        sh.single_color = (0.70, 0.70, 0.70)
    else:
        sh.show_cavity = (mode == "clay")
        if mode == "clay":
            sh.cavity_type = 'WORLD'
            sh.cavity_ridge_factor = 0.45
            sh.cavity_valley_factor = 0.75


def render_set(tag, mode="clay", px=460, views=None, sub=""):
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.render.resolution_x = sc.render.resolution_y = px
    sc.render.film_transparent = False
    _shading(mode)
    cam = _camera(sc)
    d = os.path.join(OUT, "sculpt", tag, sub or mode)
    os.makedirs(d, exist_ok=True)
    for name, az, el, tgt, dist, lens in VIEWS:
        if views and name not in views:
            continue
        cam.data.lens = lens
        a, e = math.radians(az), math.radians(el)
        t = Vector(tgt)
        cam.location = t + Vector((math.sin(a) * math.cos(e) * dist,
                                   -math.cos(a) * math.cos(e) * dist,
                                   math.sin(e) * dist))
        cam.rotation_euler = (t - cam.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(d, name + ".png")
        bpy.ops.render.render(write_still=True)
    say("rendered %s/%s" % (tag, sub or mode))
    return d


def render_wires(ob, tag, px=460, views=("front", "q34")):
    """Wireframes, from a throwaway copy carrying a Wireframe modifier."""
    cp = ob.copy(); cp.data = ob.data.copy(); cp.name = "Fe_Wire"
    bpy.context.collection.objects.link(cp)
    w = cp.modifiers.new("wire", 'WIREFRAME')
    w.thickness = 0.0022
    w.use_replace = True
    ob.hide_render = True
    render_set(tag, mode="flat", px=px, views=views, sub="wire")
    ob.hide_render = False
    bpy.data.objects.remove(cp, do_unlink=True)


def measure(ob):
    dep = bpy.context.evaluated_depsgraph_get()
    bb = [ob.matrix_world @ Vector(c) for c in ob.evaluated_get(dep).bound_box]
    w = max(v.x for v in bb) - min(v.x for v in bb)
    h = max(v.z for v in bb) - min(v.z for v in bb)
    dp = max(v.y for v in bb) - min(v.y for v in bb)
    return w, h, dp


def mirror_half(sc):
    """Bisect at x = 0 and mirror the sculpted half."""
    ob = sc.ob
    mode = ob.mode
    if mode != 'OBJECT':
        bpy.ops.object.mode_set(mode='OBJECT')
    m = ob.modifiers.new("mirror", 'MIRROR')
    m.use_axis = (True, False, False)
    m.use_bisect_axis = (True, False, False)
    m.use_bisect_flip_axis = (False, False, False)
    m.use_clip = True
    m.merge_threshold = 0.0008
    bpy.ops.object.modifier_apply(modifier="mirror")
    bpy.ops.object.shade_smooth()
    say("  mirrored -> %d verts" % len(ob.data.vertices))
    if mode != 'OBJECT':
        bpy.ops.object.mode_set(mode=mode)


def normalise(ob):
    """Put the character back on the floor at exactly one unit tall."""
    dep = bpy.context.evaluated_depsgraph_get()
    bb = [ob.matrix_world @ Vector(c) for c in ob.evaluated_get(dep).bound_box]
    z0, z1 = min(v.z for v in bb), max(v.z for v in bb)
    ob.location.z -= z0
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
    k = 1.0 / (z1 - z0)
    ob.scale = (k, k, k)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)


# ------------------------------------------------------------------- build
def build(tag, quick=False, poses=True):
    spec = CANDIDATES[tag]
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    ob = base_mass(spec)
    sc = Sculptor()
    sc.ob = ob
    with sc.ctx():
        sc.frame(1.6)
        bpy.ops.object.mode_set(mode='SCULPT')
        say("sculpting %s" % tag.upper())
        def snap(n):
            xs = [v.co.x for v in ob.data.vertices]
            say(" ..phase %s halfwidth %.3f" % (n, max(xs)))
            if not globals().get("PHASE_RENDER"):
                return
            bpy.ops.object.mode_set(mode='OBJECT')
            render_set(tag, "clay", 360, ("front", "side"), sub="ph%s" % n)
            bpy.ops.object.mode_set(mode='SCULPT')

        snap(0)
        # The limbs are already in the volume, so there is nothing to draw
        # and nothing to mirror: what used to be phases 1 and 2 built the
        # arms and the lobes with brushes and never once produced a limb
        # that read as one. The sculpting that is left is the sculpting
        # brushes are actually good at - stating a plane, cutting the valley
        # between the lobes, flattening the hands, settling the whole form.
        say(" phase 1  planes")
        cut_planes(sc, spec)
        snap(1)
        say(" phase 2  hands")
        shape_hands(sc, spec)
        snap(2)
        say(" phase 3  resolve")
        resolve(sc, spec)
        sc.remesh(spec["remesh"][1])
        snap(3)
        bpy.ops.object.mode_set(mode='OBJECT')
    normalise(ob)
    if spec["subdiv"]:
        m = ob.modifiers.new("sub", 'SUBSURF')
        m.levels = m.render_levels = spec["subdiv"]
        bpy.ops.object.modifier_apply(modifier="sub")
    # Contour terracing: lofted rings plus a voxel remesh leave faint
    # horizontal bands that no amount of silhouette work hides, and both
    # reviewers saw them before anything else. A light smoothing modifier
    # over the whole mesh removes them without touching the forms.
    # Light. Six iterations at half strength removed the banding and every
    # other shallow form with it - the undercut under the arm, the valley
    # between the lobes - and two consecutive passes of sculpting came back
    # pixel-identical because of it.
    sm = ob.modifiers.new("polish", 'SMOOTH')
    sm.factor = 0.32
    sm.iterations = 2
    bpy.ops.object.modifier_apply(modifier="polish")
    bpy.ops.object.shade_smooth()
    w, h, dp = measure(ob)
    say("%s: width %.3f height %.3f depth %.3f  w:h %.3f (reference 1.011)"
        % (tag.upper(), w, h, dp, w / h))
    bpy.ops.wm.save_as_mainfile(
        filepath=os.path.join(OUT, "sculpt_%s.blend" % tag))
    if quick:
        render_set(tag, "clay", 400, QUICK)
        return ob
    render_set(tag, "clay", 520)
    render_set(tag, "curv", 520, ("front", "q34", "side", "arm_cu", "lower_cu"))
    render_wires(ob, tag, 520)
    if poses:
        for which in ("raise", "point"):
            bpy.ops.wm.open_mainfile(
                filepath=os.path.join(OUT, "sculpt_%s.blend" % tag))
            po = bpy.data.objects["Fe_Body"]
            s2 = Sculptor(); s2.ob = po
            with s2.ctx():
                s2.frame(1.6)
                bpy.ops.object.mode_set(mode='SCULPT')
                study_pose(s2, spec, which)
                bpy.ops.object.mode_set(mode='OBJECT')
            render_set(tag, "clay", 460, ("front", "q34"), sub="pose_" + which)
        bpy.ops.wm.open_mainfile(
            filepath=os.path.join(OUT, "sculpt_%s.blend" % tag))
        ob = bpy.data.objects["Fe_Body"]
    return ob


_tag = globals().get("TAG", "g3a")
_quick = bool(globals().get("QUICK_RENDER", False))
build(_tag, quick=_quick, poses=bool(globals().get("POSES", True)))
result = "\n".join(LOG)
