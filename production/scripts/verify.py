"""Verify the saved scene and assets without producing any frames."""
from pathlib import Path
import sys
import bpy
import bmesh
sys.path.insert(0,str(Path(__file__).resolve().parent))
from render import CFG,MASTER,frame,verify_assets

verify_assets()
bpy.ops.wm.open_mainfile(filepath=str(MASTER))
checks=0
for fmt,dimensions in CFG['formats'].items():
    scene=bpy.data.scenes['Element 26 · '+fmt.title()]
    bpy.context.window.scene=scene
    scene.frame_set(2)
    assert (scene.render.resolution_x,scene.render.resolution_y)==tuple(dimensions)
    for i,(name,title,cut,anchor) in enumerate(CFG['shots']):
        stop=frame(CFG['shots'][i+1][2])-1 if i+1<len(CFG['shots']) else 1104
        for n in (frame(cut),frame(anchor),stop):
            scene.frame_set(n)
            assert title in scene.camera.name,(fmt,n,title)
            checks+=1
    for v in 'ABC':
        assert bpy.data.objects.get(f'Grade B · {fmt} · {v}')
tree=bpy.data.materials['Authentic app · sets-b'].node_tree
curves=[c for c in tree.animation_data.action.fcurves if c.data_path.endswith('default_value')]
assert len(curves)==3
for count,n in enumerate((392,393,401,409)):
    assert sum(c.evaluate(n)>.5 for c in curves)==count,n
assert all(i.packed_file for i in bpy.data.images if i.source=='FILE')
tube=bpy.data.objects['Closed optical cylinder · 3% wall']
bm=bmesh.new();bm.from_mesh(tube.data)
assert all(e.is_manifold for e in bm.edges)
bm.free()
radii=[v.co.xy.length for v in tube.data.vertices if abs(v.co.z-1.198)<.0001]
assert abs(1-min(radii)/max(radii)-.03)<.0001
audio=bpy.data.scenes['Element 26 · editable audio'].sequence_editor
assert len(audio.strips if hasattr(audio,'strips') else audio.sequences)==3
print(f'Verified {checks} timeline checks, both camera sets, three stage events, packed assets and cylinder wall.')
