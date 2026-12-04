"""OptiX/CUDA stills and resumable 16-bit frame sequences."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import struct
import sys
import zlib
import bpy

ROOT=Path(__file__).resolve().parents[1]
CFG=json.loads((ROOT/'config/production.json').read_text())
MASTER=ROOT/'blender/element26_master.blend'

def frame(t):
    return round(t*CFG['fps'])+1

def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def verify_assets():
    for name,expected in json.loads((ROOT/'config/assets.json').read_text())['sha256'].items():
        p=ROOT/name
        if not p.is_file() or digest(p)!=expected:
            raise RuntimeError('Missing or changed authentic asset: '+name)

def valid(path,dimensions,depth=16):
    try:
        with path.open('rb') as f:
            if f.read(8)!=b'\x89PNG\r\n\x1a\n':
                return False
            decoder=zlib.decompressobj()
            size=0
            expected=None
            while True:
                length,kind=struct.unpack('>I4s',f.read(8))
                if length>128<<20:return False
                data=f.read(length)
                crc,=struct.unpack('>I',f.read(4))
                if zlib.crc32(data,zlib.crc32(kind))!=crc:return False
                if kind==b'IHDR':
                    w,h,bits,color,*other=struct.unpack('>IIBBBBB',data)
                    if (w,h)!=tuple(dimensions) or bits!=depth or other[-1]:return False
                    expected=h*(w*{0:1,2:3,4:2,6:4}[color]*(bits//8)+1)
                elif kind==b'IDAT':
                    if expected is None:return False
                    size+=len(decoder.decompress(data,expected-size+1))
                    if size>expected:return False
                elif kind==b'IEND':
                    return size==expected and decoder.eof and not decoder.unused_data and not f.read(1)
    except (OSError,KeyError,ValueError,struct.error,zlib.error):
        return False

def select_device(backend):
    if backend=='CPU':
        return 'CPU'
    pref=bpy.context.preferences.addons['cycles'].preferences
    for candidate in ('OPTIX','CUDA') if backend=='AUTO' else (backend,):
        try:
            pref.compute_device_type=candidate
            pref.refresh_devices()
            choices=[d for d in pref.devices if d.type==candidate]
            if choices:
                for device in pref.devices:device.use=device==choices[0]
                return candidate
        except (RuntimeError,TypeError):
            continue
    raise RuntimeError('No requested GPU backend. Select CPU explicitly if appropriate.')

def list_frames(o):
    shots=CFG['shots']
    if o.grade_alternative:
        return [frame(32)]
    if o.shot:
        return [frame(next(s[3] for s in shots if s[0]==o.shot))]
    if o.mode=='stills':
        return [frame(s[3]) for s in shots if o.all_stills or s[3] in CFG['changed']]
    if o.mode=='benchmark':
        return [frame(t) for t in (4,10,12,34,38)]
    if o.mode=='motion':
        return list(range(frame(9.5),frame(12.5)))
    if o.frames:
        first,last=map(int,o.frames.split('-'))
        if not 1<=first<=last<=frame(46)-1:raise ValueError('Frame range is outside the timeline.')
        return list(range(first,last+1))
    return range(1,frame(46))

def compositor(scene,masks):
    scene.use_nodes=True
    t=scene.node_tree
    t.nodes.clear()
    layers=t.nodes.new('CompositorNodeRLayers')
    out=t.nodes.new('CompositorNodeComposite')
    t.links.new(layers.outputs['Image'],out.inputs['Image'])
    if masks:
        for index,label in ((1,'body'),(2,'display')):
            obj=t.nodes.new('CompositorNodeIDMask')
            obj.index=index
            obj.use_antialiasing=True
            t.links.new(layers.outputs['IndexOB'],obj.inputs[0])
            node=t.nodes.new('CompositorNodeOutputFile')
            node.base_path=str(masks)
            node.format.file_format='PNG'
            node.format.color_mode='BW'
            node.format.color_depth='8'
            node.file_slots[0].path=label+'_'
            t.links.new(obj.outputs[0],node.inputs[0])

def render(o):
    if o.mode!='stills' and not o.approved:
        raise RuntimeError('This job requires --approved after the preceding review gate.')
    if o.mode in ('final','benchmark') and o.preset!='final':
        raise RuntimeError('Final and benchmark jobs require the native final preset.')
    if (o.grade_alternative or o.shot) and o.mode!='stills':
        raise ValueError('Camera and shot selections apply only to stills.')
    verify_assets()
    if o.check:
        print('Asset hashes verified. Blender',bpy.app.version_string)
        return
    bpy.ops.wm.open_mainfile(filepath=str(MASTER))
    backend=select_device(o.backend)
    print('Cycles device:',backend,flush=True)
    for fmt in CFG['formats'] if o.format=='both' else [o.format]:
        s=bpy.data.scenes['Element 26 · '+fmt.title()]
        bpy.context.window.scene=s
        pct,samples=CFG['presets'][o.preset]
        s.render.resolution_percentage=pct;s.cycles.samples=samples
        s.cycles.device='CPU' if backend=='CPU' else 'GPU'
        s.cycles.adaptive_threshold=.012 if o.preset=='final' else .04
        s.render.use_motion_blur=o.mode=='final'
        s.render.image_settings.file_format='PNG'
        s.render.image_settings.color_mode='RGB'
        s.render.image_settings.color_depth='16'
        masks_enabled=o.mode=='stills'
        s.view_layers[0].use_pass_object_index=masks_enabled
        dims=[v*pct//100 for v in CFG['formats'][fmt]]
        folder=ROOT/('renders' if o.mode=='final' else f'previews/{o.mode}')/fmt/o.preset
        if o.grade_alternative:
            folder=folder/o.grade_alternative
            s.timeline_markers.clear()
        folder.mkdir(parents=True,exist_ok=True)
        lock=folder/'render.lock'
        with lock.open('x') as handle:handle.write(str(os.getpid()))
        try:
            stamp=folder/'settings.json'
            identity={'blend':digest(MASTER),'driver':digest(Path(__file__)),'format':fmt,'dimensions':dims,
                      'backend':backend,'blender':bpy.app.version_string,'preset':o.preset,'samples':samples}
            if stamp.exists() and json.loads(stamp.read_text())!=identity:
                raise RuntimeError('Conflicting render settings. Archive the existing output folder first.')
            if not stamp.exists():
                if any(folder.glob('frame_*.png')):raise RuntimeError('Frames without a render fingerprint')
                tmp=stamp.with_suffix('.tmp');tmp.write_text(json.dumps(identity,indent=2));tmp.replace(stamp)
            frames=list_frames(o)
            pending=[n for n in frames if not valid(folder/f'frame_{n:06d}.png',dims) or
                     (masks_enabled and any(not valid(folder/'masks'/f'{label}_{n:04d}.png',dims,8) for label in ('body','display')))]
            if shutil.disk_usage(folder).free < len(pending)*(dims[0]*dims[1]*6+65536):
                raise RuntimeError('Insufficient disk space for remaining lossless frames.')
            from time import perf_counter
            times=folder/'timings.json'
            timings=json.loads(times.read_text()) if times.exists() else {}
            masks=folder/'masks'
            tmp_masks=folder/'.masks-tmp'
            if masks_enabled:
                masks.mkdir(exist_ok=True)
                tmp_masks.mkdir(exist_ok=True)
            compositor(s,tmp_masks if masks_enabled else None)
            for n in pending:
                s.frame_set(n)
                if o.grade_alternative:s.camera=bpy.data.objects[f'Grade B · {fmt} · {o.grade_alternative}']
                temporary=folder/f'.frame_{n:06d}.tmp.png'
                s.render.filepath=str(temporary)
                start=perf_counter()
                bpy.ops.render.render(scene=s.name,write_still=True)
                if not valid(temporary,dims):raise RuntimeError('Invalid rendered PNG '+str(temporary))
                if masks_enabled:
                    for label in ('body','display'):
                        path=f'{label}_{n:04d}.png'
                        if not valid(tmp_masks/path,dims,8):raise RuntimeError('Invalid render mask '+path)
                        (tmp_masks/path).replace(masks/path)
                timings[str(n)]=round(perf_counter()-start,3)
                times.write_text(json.dumps(timings,indent=2))
                temporary.replace(folder/f'frame_{n:06d}.png')
                print(f'Saved {fmt} frame {n:06d} in {timings[str(n)]:.2f}s',flush=True)
            if o.mode=='benchmark':
                measured={str(n):timings.get(str(n)) for n in frames}
                proxies={'light':4,'orb':4,'volume-a':10,'volume-b':12,'sets-a':4,'sets-b':12,
                         'max-a':4,'max-b':12,'load-a':4,'load-b':12,'grade-a':4,'grade-b':12,
                         'research-a':34,'research-b':12,'hero':38,'end':38}
                seconds=0
                for i,(shot,_,cut,_) in enumerate(CFG['shots']):
                    length=(frame(CFG['shots'][i+1][2]) if i+1<len(CFG['shots']) else frame(46))-frame(cut)
                    sample=measured[str(frame(proxies[shot]))]
                    if sample is None:
                        seconds=None
                        break
                    seconds+=sample*length
                (folder/'benchmark.json').write_text(json.dumps({'backend':backend,'frame_seconds':measured,
                    'proxy_weighted_full_seconds':seconds,'conservative_png_bytes':dims[0]*dims[1]*6*1104},
                    indent=2))
        finally:
            lock.unlink(missing_ok=True)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('mode',choices=('stills','motion','animatic','benchmark','final'))
    p.add_argument('--format',choices=(*CFG['formats'],'both'),default='both')
    p.add_argument('--preset',choices=CFG['presets'],default='review')
    p.add_argument('--backend',choices=('AUTO','OPTIX','CUDA','CPU'),default='AUTO')
    p.add_argument('--all-stills',action='store_true')
    p.add_argument('--approved',action='store_true')
    p.add_argument('--check',action='store_true')
    p.add_argument('--frames')
    p.add_argument('--shot',choices=[s[0] for s in CFG['shots']])
    p.add_argument('--grade-alternative',choices='ABC')
    render(p.parse_args(sys.argv[sys.argv.index('--')+1:]))
