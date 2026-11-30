"""Render the liquid for the splash's glass tube with Blender (bpy), as a frame sequence.

The tube itself is drawn by this folder's glass renderer (assets/shapes/glass-tube.webp,
made with the capsule in SHAPES). This renders only what is inside it: a Mantaflow liquid
simulation, poured in from the left end of a horizontal capsule whose gravity is tipped
a few degrees down to the left, so the liquid gathers at that end and its front advances
to the right as the tube fills, the way a loading bar reads, while still moving like a
liquid. Cycles renders it with an orthographic camera lined up pixel for pixel with the
tube's hollow in the app (see splashLiquid in index.html), on a transparent background.

    blender -b --python render_tube_liquid.py -- OUTDIR [--preview]

Use the Blender application (5.3 was used), not the pip bpy module: Mantaflow's
internal scripts fail to start inside the module build.

--preview simulates coarsely and renders four frames, to check framing and fill speed.
The full run writes OUTDIR/frames/####.png; pack_tube_liquid.py turns those into sheets.
"""
import math
import os
import sys

import bpy

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
OUT = os.path.abspath(ARGS[0])
PREVIEW = "--preview" in ARGS

# ---- geometry, in tube radii -------------------------------------------------------
# The hollow in the app is 237 x 26 CSS px, so 18.2 radii long including the round ends.
R = 1.0
HALF = 9.1 - R                     # half the straight part
FRAMES = 132                       # 5.5 s at 24 fps
FPS = 24
TILT_DEG = 0.0                     # gravity straight down
# WEAK GRAVITY AND STRONG SURFACE TENSION, because the real tube is millimetres across.
# At that size surface tension wins and liquid moves through as a plug with a rounded
# front, which is exactly a loading bar. Simulated at full gravity, the scene behaves
# like a tube metres wide and the liquid slumps into a film along the bottom.
GRAVITY = 1.6

# ---- the camera, matched to the app's art box ---------------------------------------
# Art box 375 x 55 CSS px; the hollow spans x 62..299 and centres on y 28.25, so one
# radius is 13 CSS px. Rendered at 2x: 750 x 110 pixels, 26 px per radius.
PX_PER_R = 26.0
IMG_W, IMG_H = 750, 110
HOLLOW_CX, HOLLOW_CY = (62 + 299) / 2 * 2, 28.25 * 2      # in rendered pixels


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.fps = FPS
    s.frame_start, s.frame_end = 1, FRAMES
    g = GRAVITY
    t = math.radians(TILT_DEG)
    s.gravity = (-g * math.sin(t), 0.0, -g * math.cos(t))
    return s


def capsule(name, radius, half, segments=64, rings=32):
    """A capsule along x: a UV sphere whose two halves are pulled apart."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=radius)
    ob = bpy.context.active_object
    ob.name = name
    ob.rotation_euler = (0, math.radians(90), 0)
    bpy.ops.object.transform_apply(rotation=True)
    for v in ob.data.vertices:
        if v.co.x > 1e-6:
            v.co.x += half
        elif v.co.x < -1e-6:
            v.co.x -= half
    return ob


def build(scene):
    pad = 0.18
    # Domain: a box just around the tube.
    bpy.ops.mesh.primitive_cube_add(size=2)
    dom = bpy.context.active_object
    dom.name = "Domain"
    dom.scale = (HALF + R + pad, R + pad, R + pad)
    bpy.ops.object.transform_apply(scale=True)

    # The walls: a block bigger than the domain with the capsule hollow cut out of it.
    bpy.ops.mesh.primitive_cube_add(size=2)
    wall = bpy.context.active_object
    wall.name = "Wall"
    wall.scale = (HALF + R + 1.0, R + 1.0, R + 1.0)
    bpy.ops.object.transform_apply(scale=True)
    hole = capsule("Hollow", R, HALF)
    cut = wall.modifiers.new("cut", "BOOLEAN")
    cut.operation = "DIFFERENCE"
    cut.object = hole
    cut.solver = "EXACT"
    bpy.context.view_layer.objects.active = wall
    bpy.ops.object.modifier_apply(modifier=cut.name)
    bpy.data.objects.remove(hole, do_unlink=True)

    # THE FRONT IS THE POUR. An inflow only adds liquid where its volume is empty, so a pour
    # that stays put fills itself and stops. This one is a bore-wide ball travelling from
    # the left end to near the right one, filling its own leading edge as it goes: the
    # liquid behind it stays, its front is the ball's rounded face (a meniscus), and when
    # it stops, the liquid carries on and settles. Keyed every few frames so it moves at a
    # steady speed whatever the default interpolation is.
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.86, location=(-HALF, 0.0, 0.0))
    inflow = bpy.context.active_object
    inflow.name = "Inflow"
    stop = FRAMES - 24
    for fr in range(1, stop + 1, 3):
        inflow.location.x = -HALF + (2 * HALF - 0.4) * (fr - 1) / (stop - 1)
        inflow.keyframe_insert("location", index=0, frame=fr)

    # 128, not finer: in Blender 5.3 this scene emits no liquid at a 160 grid or above
    # (the surface mesh comes out empty), and 96 and 128 both work. LIQUID_RES overrides.
    res = 96 if PREVIEW else int(os.environ.get("LIQUID_RES", "128"))
    m = dom.modifiers.new("Fluid", "FLUID")
    m.fluid_type = "DOMAIN"
    d = m.domain_settings
    d.domain_type = "LIQUID"
    d.resolution_max = res
    d.use_mesh = True
    # The surface at twice the grid's resolution, for a smoother liquid. LIQUID_MESH_SCALE
    # overrides.
    d.mesh_scale = int(os.environ.get("LIQUID_MESH_SCALE", "1" if PREVIEW else "2"))
    d.mesh_particle_radius = 2.0
    d.mesh_smoothen_pos = 2
    d.mesh_smoothen_neg = 2
    d.use_flip_particles = False
    d.flip_ratio = 0.96
    d.cache_type = "ALL"
    d.cache_directory = os.path.join(OUT, "cache")
    d.cache_frame_start, d.cache_frame_end = 1, FRAMES
    d.use_adaptive_timesteps = True
    d.timesteps_max = 6
    d.cfl_condition = 3.0
    # A little surface tension and viscosity: it reads as liquid, not as water spray.
    d.use_viscosity = True
    d.viscosity_base = 1.0
    d.viscosity_exponent = 3
    d.surface_tension = 0.6

    w = wall.modifiers.new("Fluid", "FLUID")
    w.fluid_type = "EFFECTOR"
    w.effector_settings.effector_type = "COLLISION"
    w.effector_settings.surface_distance = 0.0

    f = inflow.modifiers.new("Fluid", "FLUID")
    f.fluid_type = "FLOW"
    fs = f.flow_settings
    fs.flow_type = "LIQUID"
    fs.flow_behavior = "INFLOW"
    fs.flow_source = "MESH"
    fs.use_initial_velocity = True
    fs.velocity_coord = (2.4, 0.0, 0.0)
    # Pours for most of the clip, then stops, so the last second is the liquid settling.
    fs.use_inflow = True
    fs.keyframe_insert("use_inflow", frame=1)
    fs.use_inflow = False
    fs.keyframe_insert("use_inflow", frame=FRAMES - 22)

    for ob in (wall, inflow):
        ob.hide_render = True
        ob.display_type = "WIRE"
    return dom


def material(dom):
    mat = bpy.data.materials.new("Liquid")
    mat.use_nodes = True
    nt = mat.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (0.72, 0.55, 1.0, 1)
    p.inputs["Roughness"].default_value = 0.04
    p.inputs["IOR"].default_value = 1.34
    p.inputs["Transmission Weight"].default_value = 1.0
    out = nt.nodes["Material Output"]
    # Depth gives it body: violet that deepens where the liquid is thicker.
    absorb = nt.nodes.new("ShaderNodeVolumeAbsorption")
    absorb.inputs["Color"].default_value = (0.78, 0.6, 1.0, 1)
    absorb.inputs["Density"].default_value = 0.45
    nt.links.new(absorb.outputs[0], out.inputs["Volume"])
    dom.data.materials.clear()
    dom.data.materials.append(mat)


def lights_and_camera(scene):
    world = bpy.data.worlds.new("Studio")
    scene.world = world
    world.use_nodes = True
    wn = world.node_tree
    bg = wn.nodes["Background"]
    # A dark room with a bright band overhead: what the glass shapes are lit by.
    grad = wn.nodes.new("ShaderNodeTexGradient")
    coord = wn.nodes.new("ShaderNodeTexCoord")
    sep = wn.nodes.new("ShaderNodeSeparateXYZ")
    ramp = wn.nodes.new("ShaderNodeValToRGB")
    wn.links.new(coord.outputs["Generated"], sep.inputs[0])
    wn.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    ramp.color_ramp.elements[0].position = 0.45
    ramp.color_ramp.elements[0].color = (0.01, 0.01, 0.015, 1)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (0.9, 0.9, 1.0, 1)
    wn.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 1.2

    bpy.ops.object.light_add(type="AREA", location=(0, -4, 6))
    key = bpy.context.active_object
    key.data.energy = 900
    key.data.size = 14
    key.data.size_y = 2.5
    key.data.shape = "RECTANGLE"
    key.rotation_euler = (math.radians(35), 0, 0)
    bpy.ops.object.light_add(type="AREA", location=(0, 5, 1.5))
    rim = bpy.context.active_object
    rim.data.energy = 300
    rim.data.size = 16
    rim.data.color = (0.75, 0.65, 1.0)
    rim.rotation_euler = (math.radians(-80), 0, 0)

    bpy.ops.object.camera_add()
    cam = bpy.context.active_object
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = IMG_W / PX_PER_R
    # The hollow's centre lands where the app draws it: pixel (HOLLOW_CX, HOLLOW_CY).
    cam.location = ((IMG_W / 2 - HOLLOW_CX) / PX_PER_R, -40.0, (HOLLOW_CY - IMG_H / 2) / PX_PER_R)
    cam.rotation_euler = (math.radians(90), 0, 0)
    scene.camera = cam

    r = scene.render
    r.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16 if PREVIEW else 96
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 12
    scene.cycles.transmission_bounces = 12
    scene.cycles.volume_bounces = 2
    r.film_transparent = True
    scene.render.film_transparent = True
    scene.cycles.film_transparent_glass = False
    r.resolution_x, r.resolution_y = IMG_W, IMG_H
    r.resolution_percentage = 100
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGBA"
    r.threads_mode = "FIXED"
    r.threads = os.cpu_count() or 4


def main():
    os.makedirs(OUT, exist_ok=True)
    scene = reset()
    dom = build(scene)
    material(dom)
    lights_and_camera(scene)
    bpy.context.view_layer.objects.active = dom
    for ob in bpy.context.view_layer.objects:
        ob.select_set(ob == dom)
    print("baking", "preview" if PREVIEW else "full", flush=True)
    bpy.ops.fluid.bake_all()
    # An empty surface renders as the bare domain box, which looks like a full tube and
    # is easy to miss, so refuse to render it.
    mesh_dir = os.path.join(OUT, "cache", "mesh")
    sizes = [os.path.getsize(os.path.join(mesh_dir, f)) for f in os.listdir(mesh_dir)]
    if not sizes or max(sizes) < 1000:
        sys.exit("the liquid surface came out empty; not rendering")
    frames = [1, FRAMES // 3, 2 * FRAMES // 3, FRAMES] if PREVIEW else range(1, FRAMES + 1)
    os.makedirs(os.path.join(OUT, "frames"), exist_ok=True)
    for fr in frames:
        scene.frame_set(fr)
        scene.render.filepath = os.path.join(OUT, "frames", f"{fr:04d}.png")
        bpy.ops.render.render(write_still=True)
        print("frame", fr, flush=True)


main()
