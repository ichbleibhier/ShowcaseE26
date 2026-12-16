"""The iron core on its own, so a fault can be placed.

Seen only through Fe's body it is impossible to say whether a dull core is a
dull metal, a cloudy glass or weak lighting. This renders the same sphere with
the body hidden, under the studio dome and under neutral grey, next to the
view through the glass. Three images, one question each.

    python3 tools/fe/fe_core_test.py
"""
import bpy, os, math

HERE = os.path.dirname(os.path.abspath(__file__))
MASTER = os.path.join(HERE, "build", "fe_master.blend")
OUT = os.path.join(HERE, "build", "core_tests")


def setup(samples=96, res=560):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.use_denoising = True
    sc.cycles.samples = samples
    sc.render.resolution_x = sc.render.resolution_y = res
    sc.cycles.max_bounces = 24
    sc.cycles.transmission_bounces = 20
    return sc


def frame_core(sc):
    """Fill the frame with the core alone."""
    cam = bpy.data.objects["Fe_Cam"]
    core = bpy.data.objects["Fe_Core"]
    tgt = bpy.data.objects["Fe_CamTarget"]
    tgt.location = core.location
    d = 0.95
    cam.location = (core.location.x, core.location.y - d, core.location.z + 0.10)
    return cam


def main():
    os.makedirs(OUT, exist_ok=True)

    # 1. through the glass, as he actually is
    bpy.ops.wm.open_mainfile(filepath=MASTER)
    sc = setup(); frame_core(sc)
    sc.render.filepath = os.path.join(OUT, "1_through_glass.png")
    bpy.ops.render.render(write_still=True); print("CORE 1")

    # 2. the metal alone, same light
    bpy.ops.wm.open_mainfile(filepath=MASTER)
    sc = setup(); frame_core(sc)
    for n in ("Fe_Body", "Fe_Eye_L", "Fe_Eye_R"):
        o = bpy.data.objects.get(n)
        if o: o.hide_render = True
    sc.render.filepath = os.path.join(OUT, "2_bare_studio.png")
    bpy.ops.render.render(write_still=True); print("CORE 2")

    # 3. the metal alone under flat grey, where nothing is flattered
    bpy.ops.wm.open_mainfile(filepath=MASTER)
    sc = setup(); frame_core(sc)
    for n in ("Fe_Body", "Fe_Eye_L", "Fe_Eye_R"):
        o = bpy.data.objects.get(n)
        if o: o.hide_render = True
    for ob in list(bpy.data.objects):
        if ob.name.startswith(("Fe_Rim", "Fe_Key", "Fe_Fill", "Fe_Back", "Fe_Pool", "Fe_Dome", "Fe_Sweep")):
            bpy.data.objects.remove(ob, do_unlink=True)
    w = bpy.context.scene.world
    w.node_tree.nodes.clear()
    o = w.node_tree.nodes.new("ShaderNodeOutputWorld")
    b = w.node_tree.nodes.new("ShaderNodeBackground")
    b.inputs["Color"].default_value = (0.5, 0.5, 0.5, 1.0)
    b.inputs["Strength"].default_value = 1.0
    w.node_tree.links.new(b.outputs[0], o.inputs["Surface"])
    sc.render.filepath = os.path.join(OUT, "3_bare_neutral.png")
    bpy.ops.render.render(write_still=True); print("CORE 3")


if __name__ == "__main__":
    main()
