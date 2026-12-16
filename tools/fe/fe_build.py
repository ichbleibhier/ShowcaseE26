"""Fe — the Element 26 companion. Builds the editable Blender master.

Fe is a small liquid-glass creature with a copper iron core and two glowing
crescent eyes. Everything about him is in FE below: change a number, re-run,
and the master rebuilds. Nothing here is hand-sculpted, so the character can be
re-derived after any change rather than being a file nobody dares touch.

WHY METABALLS FOR THE BODY. Fe is a liquid. Metaball elements merge into one
another the way drops of water do - a nub added near the head does not look
glued on, it grows out of him - and their blend is controlled by one radius per
element, which is what makes the silhouette tunable instead of sculpted. They
are converted to a mesh and voxel-remeshed, so what leaves this file is ordinary
clean geometry that a rig can deform.

    python3 tools/fe/fe_build.py            # writes tools/fe/build/fe_master.blend
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT  = os.path.join(HERE, "build")

# ----------------------------------------------------------------- the character
FE = {
  # Body: metaball elements, (x, y, z, radius, stiffness, (sx,sy,sz) squash).
  # Read top to bottom: the head dome, the belly that widens under it, the base
  # it settles onto, and the two drips on top that keep him from being a
  # symmetrical egg. The asymmetry is deliberate and is most of his character.
  # Body: metaball elements, (x, y, z, radius). Plain balls, deliberately: an
  # ELLIPSOID element takes its semi-axes from size_*, while `radius` stays the
  # influence field, and the two disagree in a way that makes the silhouette
  # almost impossible to predict. A flattened base is easier to build out of
  # several balls spread sideways than out of one squashed one, and it stays
  # readable when a later pose moves it.
  # Body: metaball elements, (x, y, z, radius).
  # He is WIDER THAN HE IS TALL, with two stubby arms out to the sides and a
  # few soft lobes along the bottom. The first several builds made him a tall
  # smooth egg, which is a different character: the arms and the low wide
  # stance are most of what makes the reference read as a creature rather than
  # an ornament.
  # Body: metaball elements, (x, y, z, radius).
  # He is WIDER THAN HE IS TALL, with two stubby arms out to the sides and a
  # few soft lobes along the bottom. The first several builds made him a tall
  # smooth egg, which is a different character: the arms and the low wide
  # stance are most of what makes the reference read as a creature rather than
  # an ornament. The crown is ONE broad ball, not a small one perched on a
  # bigger one - stacked that way the top came to a point and he read as a
  # hooded figure instead of a drop.
  # Body: metaball elements, (x, y, z, radius).
  #
  # Read as a silhouette, not a parts list. He is a drop that has settled: a
  # tall rounded head flowing without a seam into a wider belly, carried on TWO
  # lobes with a gentle arch lifted between them, and two soft arms that grow
  # out of his sides rather than being stuck on. Nothing here is mirrored -
  # every pair differs in height, reach or size, because perfect symmetry is
  # most of what made the earlier builds read as a manufactured ornament.
  # Body: metaball elements, (x, y, z, radius[, stiffness]).
  #
  # Read as a silhouette, not a parts list. He is a drop that has settled: a
  # rounded head over a slight waist, a wider belly, TWO lobes with an arch
  # lifted between them, and two arms that start OUTSIDE the belly - the
  # earlier ones sat inside its radius and so were never limbs at all, just
  # bumps on a flange. Nothing is mirrored: every pair differs in height,
  # reach or size, because exact symmetry is most of what made the first
  # builds read as a manufactured ornament.
  # Body: metaball elements, (x, y, z, radius[, stiffness]).
  #
  # ONE CONTINUOUS MASS. The reference is not a head on a body with a waist
  # between them - it is a single rounded drop, widest about a third up, and
  # every attempt to give him a neck turned him into a cone or a pawn. The
  # radii below grow smoothly from crown to belly and nothing narrows on the
  # way down.
  #
  # The arms are SHORT THICK STUBS, not limbs. They begin just past the
  # belly's surface and reach about a tenth of his width. Made long they read
  # as wings every time.
  "body": [
    # ONE BIG BALL MAKES THE HEAD. Stacking small ones upward tapers to an
    # ogive every time - the reference's crown is a plain circular arc, which
    # is what a single dominant sphere gives you.
    # No separate crown element at all: any smaller ball perched on top of the
    # head pulls the surface up into a point. The head sphere IS the top.
    (0.004,  0.000, 0.565, 0.405),   # THE head
    (0.000,  0.000, 0.410, 0.425),
    (-0.004, 0.000, 0.280, 0.455),   # widest
    (0.000,  0.000, 0.160, 0.425),
    # Two lobes, merged above the floor line so the arch between them lives.
    (-0.235, 0.000, 0.100, 0.225),
    ( 0.250, 0.000, 0.092, 0.215),
    (-0.225,-0.095, 0.096, 0.168),
    (-0.225, 0.095, 0.096, 0.168),
    ( 0.240,-0.095, 0.090, 0.162),
    ( 0.240, 0.095, 0.090, 0.162),
    # Stubs. Left a little higher and longer than right.
    (-0.392, -0.015, 0.372, 0.172, 2.6),
    (-0.470, -0.035, 0.386, 0.126, 2.6),
    ( 0.400, -0.012, 0.340, 0.164, 2.6),
    ( 0.476, -0.030, 0.352, 0.120, 2.6),
  ],
  "meta_resolution": 0.018,      # finer = rounder, slower
  "remesh_voxel": 0.018,         # must stay well under the thinnest drip
  "smooth_iterations": 14,
  # HE IS A BUBBLE, NOT A PAPERWEIGHT. Solid glass this size bends everything
  # behind it into a fisheye - which is why the core kept reading as a flat
  # disc stuck to his face, however small it was made. The reference is clearly
  # a thin wall with air inside: light rims the edge, the interior stays clear,
  # and what is suspended in him keeps its own shape.
  "glass_absorb_colour": (0.90, 0.91, 0.93, 1.0),
  "glass_absorb_density": 0.16,

  # The iron core: copper, suspended low and slightly forward, where the
  # reference puts it. It is the one opaque thing inside him and it is what
  # ties the character to the element.
  "core_center": (0.012, 0.040, 0.265),
  "core_radius": 0.168,

  # Eyes: two glowing crescents, arcs opening upward. Built as curves so the
  # ends taper to points instead of stopping flat.
  "eye_dx": 0.103,
  "eye_segments": 11,
  "eye_resolution": 0.006,
  "eye_pitch": 0.16,            # tipped back to follow the dome               # half the distance between them
  "eye_z": 0.655,
  "eye_y": -0.225,                # toward the camera, just inside the surface
  "eye_width": 0.062,
  "eye_lift": 0.038,             # how far the middle rises above the ends
  "eye_thick": 0.0225,
  "eye_tilt": 0.10,              # outward tilt, radians

  # Materials
  "glass_ior": 1.46,
  "glass_roughness": 0.025,
  "glass_tint": (0.97, 0.945, 0.92, 1.0),
  "glass_dispersion": 0.28,
  "core_base": (0.205, 0.160, 0.130, 1.0),   # iron with a warm cast, not bronze
  "core_roughness": 0.62,
  "eye_colour": (1.0, 0.86, 0.62, 1.0),   # warm ivory, not amber
  "eye_strength": 7.0,   # with AgX rolling the highlight off, not clipping it
}

E26_BG = (0.0392, 0.0392, 0.0392, 1.0)     # #0A0A0A, the app's own background


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


# --------------------------------------------------------------------- materials
def glass_material():
    """Clear glass with a chromatic edge. The app's own art splits light at the
    rim; Fe is made of the same stuff, so he does too."""
    m = bpy.data.materials.new("Fe_Glass")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    i = bsdf.inputs
    i["Base Color"].default_value = FE["glass_tint"]
    i["Roughness"].default_value = FE["glass_roughness"]
    i["IOR"].default_value = FE["glass_ior"]
    if "Transmission Weight" in i: i["Transmission Weight"].default_value = 1.0
    elif "Transmission" in i: i["Transmission"].default_value = 1.0
    if "Metallic" in i: i["Metallic"].default_value = 0.0
    # Dispersion is what gives the rim its red-to-violet fringe.
    for key in ("Dispersion", "Transmission Dispersion"):
        if key in i:
            i[key].default_value = FE["glass_dispersion"]
            break
    nt.links.new(bsdf.outputs[0], out.inputs["Surface"])
    # ABSORPTION IS WHERE OPTICAL DEPTH COMES FROM. A transmissive surface
    # alone gives a uniformly clear body however thick it is; absorption in
    # the volume darkens the long paths, so his belly is deeper than his arms
    # and the edges stay bright. That difference is most of what separates a
    # glass sculpture from a transparent shape.
    vol = nt.nodes.new("ShaderNodeVolumeAbsorption")
    vol.inputs["Color"].default_value = FE["glass_absorb_colour"]
    vol.inputs["Density"].default_value = FE["glass_absorb_density"]
    nt.links.new(vol.outputs[0], out.inputs["Volume"])
    m.use_backface_culling = False
    return m


def core_material():
    """Iron, built in layers rather than as one noise texture.

    A single noise on roughness gives an evenly speckled ball - which is what
    "a matte brown sphere" looks like. Real metal varies at several scales at
    once: broad areas that have been handled and polished, a finer tooth over
    all of it, and fine scratches finer still. Those three together are what
    makes an eye read it as metal rather than clay, and none of them is
    visible on its own."""
    m = bpy.data.materials.new("Fe_Core")
    m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = 1.0
    coord = nt.nodes.new("ShaderNodeTexCoord")

    def noise(scale, detail, rough=0.5):
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = detail
        if "Roughness" in n.inputs: n.inputs["Roughness"].default_value = rough
        nt.links.new(coord.outputs["Object"], n.inputs["Vector"])
        return n

    broad = noise(3.2, 2.0)        # where it has been worn smooth
    tooth = noise(28.0, 6.0)       # the general surface
    fine  = noise(160.0, 8.0)      # scratches

    # Roughness: broad polished patches inside an overall tooth. The range is
    # deliberately wide - metal that is uniformly rough is a clay ball and
    # metal that is uniformly smooth is a chrome bauble.
    mix1 = nt.nodes.new("ShaderNodeMix")
    mix1.data_type = 'FLOAT'
    mix1.inputs["Factor"].default_value = 0.55
    nt.links.new(broad.outputs["Fac"], mix1.inputs[2])
    nt.links.new(tooth.outputs["Fac"], mix1.inputs[3])
    rmap = nt.nodes.new("ShaderNodeMapRange")
    rmap.inputs["To Min"].default_value = 0.17     # polished
    rmap.inputs["To Max"].default_value = 0.62     # worn
    nt.links.new(mix1.outputs[0], rmap.inputs["Value"])
    nt.links.new(rmap.outputs["Result"], bsdf.inputs["Roughness"])

    # Colour: iron is grey; the warmth is oxidation sitting in the low spots,
    # not the base metal. Mixing them on the broad noise keeps it patchy the
    # way a real surface is.
    cramp = nt.nodes.new("ShaderNodeValToRGB")
    cramp.color_ramp.elements[0].position = 0.32
    cramp.color_ramp.elements[0].color = (0.155, 0.135, 0.125, 1.0)  # bare iron
    cramp.color_ramp.elements[1].position = 0.78
    cramp.color_ramp.elements[1].color = (0.285, 0.185, 0.115, 1.0)  # oxide
    nt.links.new(broad.outputs["Fac"], cramp.inputs["Fac"])
    nt.links.new(cramp.outputs["Color"], bsdf.inputs["Base Color"])

    # Relief at two scales, the fine one weak: a bump map strong enough to see
    # is a bump map that reads as a texture painted on a ball.
    b1 = nt.nodes.new("ShaderNodeBump")
    b1.inputs["Strength"].default_value = 0.22
    b1.inputs["Distance"].default_value = 0.012
    nt.links.new(tooth.outputs["Fac"], b1.inputs["Height"])
    b2 = nt.nodes.new("ShaderNodeBump")
    b2.inputs["Strength"].default_value = 0.08
    b2.inputs["Distance"].default_value = 0.004
    nt.links.new(fine.outputs["Fac"], b2.inputs["Height"])
    nt.links.new(b1.outputs["Normal"], b2.inputs["Normal"])
    nt.links.new(b2.outputs["Normal"], bsdf.inputs["Normal"])

    nt.links.new(bsdf.outputs[0], out.inputs["Surface"])
    return m


def eye_material():
    m = bpy.data.materials.new("Fe_Eye")
    m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = FE["eye_colour"]
    em.inputs["Strength"].default_value = FE["eye_strength"]
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    return m


# ------------------------------------------------------------------------ body
def build_body():
    mb = bpy.data.metaballs.new("Fe_BodyMeta")
    mb.resolution = FE["meta_resolution"]
    mb.render_resolution = FE["meta_resolution"]
    ob = bpy.data.objects.new("Fe_BodyMeta", mb)
    bpy.context.collection.objects.link(ob)
    for spec in FE["body"]:
        x, y, z, r = spec[:4]
        # STIFFNESS IS HOW MUCH THIS ELEMENT KEEPS TO ITSELF. The arms melted
        # into the belly at the body's own stiffness and came out as a skirt;
        # given a tighter falloff they stay limbs joined by a shoulder.
        stiff = spec[4] if len(spec) > 4 else 2.0
        el = mb.elements.new()
        el.co = (x, y, z)
        el.radius = r
        el.stiffness = stiff
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    # The metaball field is only tessellated once the depsgraph has evaluated it.
    # Converting before that returns an empty mesh, silently - the first build of
    # this file produced a character with no vertices and still saved happily.
    bpy.context.view_layer.update()
    bpy.ops.object.convert(target='MESH')
    body = bpy.context.active_object
    body.name = "Fe_Body"

    # Metaball tessellation is dense and uneven; a voxel remesh gives the even
    # quad-ish shell a deformation rig needs.
    rm = body.modifiers.new("Remesh", 'REMESH')
    rm.mode = 'VOXEL'
    rm.voxel_size = FE["remesh_voxel"]
    bpy.ops.object.modifier_apply(modifier=rm.name)
    sm = body.modifiers.new("Smooth", 'SMOOTH')
    sm.iterations = FE["smooth_iterations"]
    sm.factor = 0.5
    bpy.ops.object.modifier_apply(modifier=sm.name)
    # SIT HIM ON THE FLOOR, don't sink him into it. The base ball reaches below
    # z=0, and through a glass shell the part under the floor shows as a flat
    # dark ellipse cut across his bottom.
    lowest = min((body.matrix_world @ v.co).z for v in body.data.vertices)
    body.location.z -= lowest
    bpy.context.view_layer.update()
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)

    # NO SHELL. He was a thin-walled bubble, and tools/fe/fe_optics.py shows
    # what that costs: the inner wall is a second visible surface, the eyes
    # ghost as they refract through two of them, and the whole thing reads as
    # a hollow ornament with something rattling inside. Six constructions were
    # rendered against each other on identical geometry, camera and light;
    # solid glass with absorption through its depth was the one that looked
    # like a piece of glass rather than a container.
    bpy.ops.object.shade_smooth()
    body.data.materials.append(glass_material())
    return body


def build_core():
    bpy.ops.mesh.primitive_uv_sphere_add(radius=FE["core_radius"], segments=64,
                                         ring_count=32, location=FE["core_center"])
    core = bpy.context.active_object
    core.name = "Fe_Core"
    bpy.ops.object.shade_smooth()
    core.data.materials.append(core_material())
    return core


def build_eye(side, mat):
    """One crescent, as a chain of overlapping balls along an arc.

    THE FIRST EYES WERE A BEVELLED CURVE WITH A TAPER OBJECT, which brought
    each end to a sharp triangular point - the single thing the reference's
    eyes are not. A row of metaballs gives a tube of constant thickness whose
    ends are hemispheres by construction, which is exactly the soft rounded
    arc in the reference, and it costs nothing to re-tune: change the radius
    and the whole eye thickens evenly."""
    mb = bpy.data.metaballs.new("Fe_EyeMeta_%d" % side)
    mb.resolution = FE["eye_resolution"]
    mb.render_resolution = FE["eye_resolution"]
    ob = bpy.data.objects.new("Fe_EyeMeta_%d" % side, mb)
    bpy.context.collection.objects.link(ob)
    n = FE["eye_segments"]
    w = FE["eye_width"]; lift = FE["eye_lift"]; r = FE["eye_thick"]
    for i in range(n):
        t = i / (n - 1.0)
        x = (t - 0.5) * 2.0 * w
        # a parabola, so the middle rides highest and the ends come down level
        z = lift * (1.0 - (2.0 * t - 1.0) ** 2)
        el = mb.elements.new()
        el.co = (x, 0.0, z)
        el.radius = r
        el.stiffness = 2.0
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.context.view_layer.update()
    bpy.ops.object.convert(target='MESH')
    eye = bpy.context.active_object
    eye.name = "Fe_Eye_%s" % ("L" if side < 0 else "R")
    bpy.ops.object.shade_smooth()
    eye.location = (side * FE["eye_dx"], FE["eye_y"], FE["eye_z"])
    eye.rotation_euler = (FE["eye_pitch"], side * FE["eye_tilt"], 0.0)
    eye.data.materials.append(mat)
    return eye


# --------------------------------------------------------------------- the stage
def build_stage():
    """A dark cinematic room: no floor plane, no horizon.

    THE HORIZON WAS THE WORST THING IN THE OLD RENDERS. A floor plane meeting
    a backdrop plane draws a hard line straight across the character and the
    glass picks it up as a grey band. There is no floor here at all. The field
    is a world gradient, which has no seam anywhere, and the sense of a ground
    comes from one warm pool beneath him and the shadow it throws.

    The lighting is complementary on purpose, the way the reference is: cool
    blue-violet along the edges, warm champagne on the forms facing us. Glass
    with one colour of light in it looks like plastic."""
    w = bpy.context.scene.world
    if w is None:
        w = bpy.data.worlds.new("Fe_World")
        bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    wout = nt.nodes.new("ShaderNodeOutputWorld")
    wbg = nt.nodes.new("ShaderNodeBackground")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -0.45
    mr.inputs["From Max"].default_value = 0.55
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0.018, 0.019, 0.026, 1.0)   # under him
    ramp.color_ramp.elements[1].position = 1.0
    ramp.color_ramp.elements[1].color = (0.004, 0.004, 0.006, 1.0)   # above: black
    nt.links.new(tc.outputs["Window"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["Y"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], wbg.inputs["Color"])
    wbg.inputs["Strength"].default_value = 1.0
    nt.links.new(wbg.outputs[0], wout.inputs["Surface"])   # "Background" in older Blender

    def card(name, loc, rot, size, strength, colour, seen=False):
        """A light that is a surface, not a lamp. Glass reflects the SHAPE of
        what lights it, so broad emissive cards give the long soft highlights
        the reference has; a point or a small area lamp gives hard white dots."""
        bpy.ops.mesh.primitive_plane_add(size=1.0, location=loc, rotation=rot)
        o = bpy.context.active_object
        o.name = name
        o.scale = (size[0], size[1], 1.0)
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        mnt = m.node_tree; mnt.nodes.clear()
        mo = mnt.nodes.new("ShaderNodeOutputMaterial")
        me = mnt.nodes.new("ShaderNodeEmission")
        me.inputs["Color"].default_value = colour
        me.inputs["Strength"].default_value = strength
        mnt.links.new(me.outputs[0], mo.inputs["Surface"])
        o.data.materials.append(m)
        o.visible_camera = seen
        return o

    # SMALL AND FAR, NOT BIG AND CLOSE. A card three metres wide a metre away
    # fills the whole dome with one specular reflection, so he reads as white
    # plastic from any angle that catches it. Pulled back and narrowed, the
    # same light lands as the long streak highlights the reference has.
    #
    # Cool edge light, high and behind: the blue-violet rim down both sides.
    card("Fe_RimL", (-2.5, 2.3, 2.0), (math.radians(64), 0, math.radians(-131)),
         (1.5, 1.9), 60.0, (0.46, 0.52, 1.0, 1.0))
    card("Fe_RimR", (2.7, 2.1, 1.7), (math.radians(68), 0, math.radians(129)),
         (1.2, 1.6), 38.0, (0.62, 0.48, 1.0, 1.0))
    # Warm key, camera side and high: the champagne highlights on his front.
    card("Fe_Key", (1.9, -2.9, 2.9), (math.radians(44), 0, math.radians(32)),
         (1.5, 1.2), 95.0, (1.0, 0.90, 0.76, 1.0))
    # Two broad, weak fills so no angle of the turnaround falls into the dark.
    card("Fe_FillL", (-2.4, -2.2, 0.8), (math.radians(84), 0, math.radians(-44)),
         (2.4, 1.6), 3.2, (0.80, 0.84, 1.0, 1.0))
    card("Fe_FillR", (2.6, -1.4, 0.7), (math.radians(86), 0, math.radians(58)),
         (2.0, 1.4), 2.2, (0.86, 0.86, 1.0, 1.0))

    # THE REFLECTION ENVIRONMENT, and the reason he stayed grey. Glass has no
    # colour of its own: it shows you its surroundings. In a black room there
    # is nothing to show and a physically correct render comes out dark and
    # dead. Real glass photography solves this with large diffusion panels
    # filling most of the space just outside frame - the background is still
    # black, the SUBJECT is surrounded by light.
    #
    # This is that, as one seamless sphere the camera cannot see. Being
    # unbroken, it also gives curved highlights that follow his form instead
    # of printing the rectangle of a light card across his face.
    bpy.ops.mesh.primitive_uv_sphere_add(radius=7.0, segments=64, ring_count=32,
                                         location=(0, 0, 0.4))
    dome = bpy.context.active_object
    dome.name = "Fe_Dome"
    bpy.ops.object.shade_smooth()
    dm = bpy.data.materials.new("Fe_Dome")
    dm.use_nodes = True
    dnt = dm.node_tree; dnt.nodes.clear()
    do = dnt.nodes.new("ShaderNodeOutputMaterial")
    de = dnt.nodes.new("ShaderNodeEmission")
    dramp = dnt.nodes.new("ShaderNodeValToRGB")
    # Brighter above, falling off below: a sky, not a light box. Even
    # illumination from every side is what makes a render look like a render.
    dramp.color_ramp.elements[0].position = 0.30
    dramp.color_ramp.elements[0].color = (0.10, 0.11, 0.14, 1.0)
    dramp.color_ramp.elements[1].position = 0.96
    dramp.color_ramp.elements[1].color = (1.0, 0.97, 0.93, 1.0)
    dgeo = dnt.nodes.new("ShaderNodeNewGeometry")
    dsep = dnt.nodes.new("ShaderNodeSeparateXYZ")
    dmr = dnt.nodes.new("ShaderNodeMapRange")
    dmr.inputs["From Min"].default_value = -5.0
    dmr.inputs["From Max"].default_value = 6.5
    dnt.links.new(dgeo.outputs["Position"], dsep.inputs["Vector"])
    dnt.links.new(dsep.outputs["Z"], dmr.inputs["Value"])
    dnt.links.new(dmr.outputs["Result"], dramp.inputs["Fac"])
    dnt.links.new(dramp.outputs["Color"], de.inputs["Color"])
    de.inputs["Strength"].default_value = 1.15
    dnt.links.new(de.outputs[0], do.inputs["Surface"])
    dome.data.materials.append(dm)
    dome.visible_camera = False          # the background stays black
    dome.visible_shadow = False

    # THE SWEEP HE STANDS ON. Taking the floor away removed the horizon and
    # the weight with it. This is a cyclorama: a floor that curves up into the
    # distance, so there is a surface under him and no line across him.
    bpy.ops.mesh.primitive_plane_add(size=22, location=(0, 0, 0))
    floor = bpy.context.active_object
    floor.name = "Fe_Sweep"
    bpy.ops.object.modifier_add(type='SUBSURF')
    floor.modifiers[-1].levels = 4
    floor.modifiers[-1].render_levels = 4
    bpy.ops.object.modifier_apply(modifier=floor.modifiers[-1].name)
    # bend the far end upward
    import bmesh as _bm
    me = floor.data
    bmsh = _bm.new(); bmsh.from_mesh(me)
    for v in bmsh.verts:
        y = v.co.y
        if y > 2.0:
            t = min(1.0, (y - 2.0) / 7.0)
            v.co.z += (t ** 2) * 9.0
    bmsh.to_mesh(me); bmsh.free()
    bpy.ops.object.shade_smooth()
    fm = bpy.data.materials.new("Fe_Sweep")
    fm.use_nodes = True
    fb = fm.node_tree.nodes["Principled BSDF"]
    fb.inputs["Base Color"].default_value = (0.021, 0.021, 0.024, 1.0)
    fb.inputs["Roughness"].default_value = 0.42
    floor.data.materials.append(fm)

    # A third edge light, low and behind, to carry the rim round the bottom of
    # him. With only two the wall catches light down the sides and goes dark
    # underneath, and the reference's outline is unbroken all the way round.
    card("Fe_RimLow", (0.2, 2.2, -0.5), (math.radians(-28), 0, math.radians(4)),
         (1.8, 1.2), 26.0, (0.70, 0.62, 1.0, 1.0))

    # THE BACKLIGHT, and the reason his body stopped glowing. Glass is bright
    # because light comes THROUGH it. Rebuilding the stage took the lit
    # backdrop away and left a black field behind him, so there was nothing to
    # transmit and the interior went to mud. This is a broad card directly
    # behind him, invisible to the camera, which is what lights him up from
    # the inside.
    card("Fe_Back", (0.0, 2.6, 0.55), (math.radians(90), 0, 0),
         (3.4, 2.6), 0.22, (1.0, 0.97, 0.94, 1.0))

    # The pool he stands in: a warm disc just under him, out of shot, which
    # lights his underside and reads as ground without drawing a floor.
    bpy.ops.mesh.primitive_circle_add(radius=0.62, fill_type='NGON',
                                      location=(0, 0.02, -0.012))
    pool = bpy.context.active_object
    pool.name = "Fe_Pool"
    pm = bpy.data.materials.new("Fe_Pool")
    pm.use_nodes = True
    pnt = pm.node_tree; pnt.nodes.clear()
    po = pnt.nodes.new("ShaderNodeOutputMaterial")
    pe = pnt.nodes.new("ShaderNodeEmission")
    pe.inputs["Color"].default_value = (1.0, 0.82, 0.62, 1.0)
    pe.inputs["Strength"].default_value = 0.30
    pnt.links.new(pe.outputs[0], po.inputs["Surface"])
    pool.data.materials.append(pm)
    pool.visible_camera = False
    return pool


def build_camera():
    cam_d = bpy.data.cameras.new("Fe_Cam")
    cam_d.lens = 85                      # long enough that he is not distorted
    cam = bpy.data.objects.new("Fe_Cam", cam_d)
    bpy.context.collection.objects.link(cam)
    target = bpy.data.objects.new("Fe_CamTarget", None)
    target.location = (0, 0, 0.47)
    bpy.context.collection.objects.link(target)
    tc = cam.constraints.new('TRACK_TO')
    tc.target = target
    tc.track_axis = 'TRACK_NEGATIVE_Z'
    tc.up_axis = 'UP_Y'
    cam.location = (0.0, -4.6, 1.05)
    bpy.context.scene.camera = cam
    return cam, target


def main():
    clear()
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 128
    sc.cycles.use_denoising = True
    # Glass needs depth: too few bounces and he goes black inside.
    sc.cycles.max_bounces = 32
    sc.cycles.transmission_bounces = 24
    sc.cycles.transparent_max_bounces = 24
    sc.cycles.volume_bounces = 8
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Base Contrast'
    sc.render.film_transparent = False
    sc.render.resolution_x = sc.render.resolution_y = 1024

    emat = eye_material()
    body = build_body()
    core = build_core()
    eyes = [build_eye(-1, emat), build_eye(1, emat)]
    build_stage()
    build_camera()

    # One collection, so the character can be appended into other files whole.
    col = bpy.data.collections.new("Fe")
    bpy.context.scene.collection.children.link(col)
    for ob in [body, core] + eyes:
        for c in list(ob.users_collection):
            c.objects.unlink(ob)
        col.objects.link(ob)

    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, "fe_master.blend")
    bpy.ops.wm.save_as_mainfile(filepath=path)
    print("FE MASTER SAVED:", path)
    if len(body.data.vertices) == 0:
        raise SystemExit("Fe build: the body came out empty - the metaball did not tessellate")
    print("body verts:", len(body.data.vertices), "polys:", len(body.data.polygons))
    dims = body.dimensions
    print("body size: %.3f x %.3f x %.3f" % (dims.x, dims.y, dims.z))


if __name__ == "__main__":
    main()
