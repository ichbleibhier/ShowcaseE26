"""Which optical construction is Fe actually made of?

The owner's note is that he reads as "a hollow glass ornament containing a
metallic sphere" rather than "a substantial volume of liquid glass". That is a
question about CONSTRUCTION, not about parameters, and it cannot be settled by
argument - six physically different bodies, same geometry, same camera, same
light, same exposure, rendered side by side.

    A  thin-walled hollow glass            (what he is now)
    B  thick-walled hollow glass
    C  solid optical glass
    D  solid with a dense gel interior     (absorption through depth)
    E  solid with faint internal scatter   (optical path, not colour)
    F  thick shell over a gel interior     (a wall AND a body)

    python3 tools/fe/fe_optics.py
"""
import bpy, os, sys, subprocess, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
MASTER = os.path.join(HERE, "build", "fe_master.blend")
OUT = os.path.join(HERE, "build", "optics")

CONSTRUCTIONS = [
    ("A_thin_shell",  dict(shell=0.020, absorb=0.0,  scatter=0.0)),
    ("B_thick_shell", dict(shell=0.070, absorb=0.0,  scatter=0.0)),
    ("C_solid",       dict(shell=None,  absorb=0.0,  scatter=0.0)),
    ("D_solid_gel",   dict(shell=None,  absorb=0.55, scatter=0.0)),
    ("E_solid_scatter", dict(shell=None, absorb=0.25, scatter=0.35)),
    ("F_shell_gel",   dict(shell=0.070, absorb=0.40, scatter=0.0)),
]


def rebuild_body(shell):
    """Rebuild the body from the master's metaballs at a given wall thickness.
    The master stores the body already solidified, so the shell is rebuilt from
    the saved un-shelled copy to keep every variant honestly identical."""
    body = bpy.data.objects.get("Fe_Body")
    if body is None:
        raise SystemExit("no Fe_Body in the master")
    # strip any existing solidify, then add the one this variant wants
    for m in list(body.modifiers):
        body.modifiers.remove(m)
    if shell:
        bpy.context.view_layer.objects.active = body
        sol = body.modifiers.new("Shell", 'SOLIDIFY')
        sol.thickness = shell
        sol.offset = -1.0
        sol.use_rim = True
    return body


def set_interior(body, absorb, scatter):
    """Absorption and scattering live in the VOLUME of the mesh, which only
    means anything when the mesh is closed and solid. This is the difference
    between glass that is merely transparent and glass that has depth: a thick
    part of him should be darker than a thin part, which is what absorption
    through path length does."""
    mat = body.data.materials[0]
    nt = mat.node_tree
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    for link in list(out.inputs["Volume"].links):
        nt.links.remove(link)
    for n in [n for n in nt.nodes if n.type in ('VOLUME_ABSORPTION', 'VOLUME_SCATTER', 'ADD_SHADER')]:
        nt.nodes.remove(n)
    if absorb <= 0 and scatter <= 0:
        return
    nodes = []
    if absorb > 0:
        a = nt.nodes.new("ShaderNodeVolumeAbsorption")
        a.inputs["Color"].default_value = (0.86, 0.80, 0.72, 1.0)
        a.inputs["Density"].default_value = absorb
        nodes.append(a)
    if scatter > 0:
        s = nt.nodes.new("ShaderNodeVolumeScatter")
        s.inputs["Color"].default_value = (0.95, 0.94, 0.92, 1.0)
        s.inputs["Density"].default_value = scatter
        s.inputs["Anisotropy"].default_value = 0.6
        nodes.append(s)
    if len(nodes) == 2:
        add = nt.nodes.new("ShaderNodeAddShader")
        nt.links.new(nodes[0].outputs[0], add.inputs[0])
        nt.links.new(nodes[1].outputs[0], add.inputs[1])
        nt.links.new(add.outputs[0], out.inputs["Volume"])
    else:
        nt.links.new(nodes[0].outputs[0], out.inputs["Volume"])


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, cfg in CONSTRUCTIONS:
        bpy.ops.wm.open_mainfile(filepath=MASTER)
        sc = bpy.context.scene
        sc.render.engine = 'CYCLES'
        sc.cycles.device = 'CPU'
        sc.cycles.use_denoising = True
        sc.cycles.samples = 64
        sc.render.resolution_x = sc.render.resolution_y = 560
        # Volumes and shells both need depth; starving these is what makes a
        # correct material look like a fault.
        sc.cycles.max_bounces = 32
        sc.cycles.transmission_bounces = 28
        sc.cycles.volume_bounces = 8
        body = rebuild_body(cfg["shell"])
        set_interior(body, cfg["absorb"], cfg["scatter"])
        sc.render.filepath = os.path.join(OUT, name + ".png")
        bpy.ops.render.render(write_still=True)
        print("OPTICS", name)


if __name__ == "__main__":
    main()
