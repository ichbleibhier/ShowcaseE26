"""Rebuild the editable two-format Element 26 master without rendering."""
import json
import math
import sys
from pathlib import Path
import bpy
import bmesh
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view

ROOT=Path(__file__).resolve().parents[1]
CFG=json.loads((ROOT/'config/production.json').read_text())
DATA=json.loads((ROOT/'config/cameras.json').read_text())
ASSETS=ROOT/'assets'
PI=math.pi

def frame(t):
    return round(t*CFG['fps'])+1

def material(name,color,metal=0,rough=.25,emission=False,ior=None):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    nodes.clear()
    output=nodes.new('ShaderNodeOutputMaterial')
    shader=nodes.new('ShaderNodeEmission' if emission else 'ShaderNodeBsdfGlass' if ior else 'ShaderNodeBsdfPrincipled')
    if emission or ior:
        shader.inputs['Color'].default_value=(*color,1)
    else:
        shader.inputs['Base Color'].default_value=(*color,1)
        shader.inputs['Metallic'].default_value=metal
    if ior:
        shader.inputs['IOR'].default_value=ior
    if not emission:
        shader.inputs['Roughness'].default_value=rough
    mat.node_tree.links.new(shader.outputs[0],output.inputs[0])
    return mat,shader

def new(group,name,data,location=(0,0,0),mat=None):
    obj=bpy.data.objects.new(name,data)
    group.objects.link(obj)
    obj.location=location
    if mat:
        data.materials.append(mat)
    return obj

def mesh(group,name,verts,faces,loc,mat):
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    data.update()
    return new(group,name,data,loc,mat)

def slab(g,name,w,h,d,r,loc,mat,edge=0):
    ring=[(x+r*math.cos((i+j/10)*PI/2),z+r*math.sin((i+j/10)*PI/2))
          for i,(x,z) in enumerate(((w/2-r,h/2-r),(-w/2+r,h/2-r),(-w/2+r,-h/2+r),(w/2-r,-h/2+r))) for j in range(11)]
    n=len(ring)
    verts=[(x,y,z) for y in (-d/2,d/2) for x,z in ring]
    obj=mesh(g,name,verts,[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],loc,mat)
    uv=obj.data.uv_layers.new()
    for loop in obj.data.loops:
        x,_,z=verts[loop.vertex_index]
        uv.data[loop.index].uv=(x/w+.5,z/h+.5)
    if edge:
        bevel=obj.modifiers.new('Machined edge','BEVEL')
        bevel.width=edge
        bevel.segments=4
        obj.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return obj

def lathe(g,name,profile,loc,mat):
    n=128
    verts=[(r*math.cos(i*2*PI/n),r*math.sin(i*2*PI/n),z) for r,z in profile for i in range(n)]
    faces=[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in range(len(profile)-1) for i in range(n)]
    faces.extend((tuple(reversed(range(n))),tuple(range(len(verts)-n,len(verts)))))
    obj=mesh(g,name,verts,faces,loc,mat)
    for poly in obj.data.polygons:
        poly.use_smooth=len(poly.vertices)==4
    return obj

def wire(g,name,points,rad,mat):
    data=bpy.data.curves.new(name,'CURVE')
    data.dimensions='3D'
    data.bevel_depth=rad
    data.bevel_resolution=4
    s=data.splines.new('POLY')
    s.points.add(len(points)-1)
    for point,co in zip(s.points,points):
        point.co=(*co,1)
    return new(g,name,data,mat=mat)

def aim(obj,at):
    obj.rotation_euler=(Vector(at)-obj.location).to_track_quat('-Z','Y').to_euler()
    obj.matrix_world=Matrix.Translation(obj.location)@obj.rotation_euler.to_matrix().to_4x4()

def lamp(g,name,loc,at,power,w,h):
    light=bpy.data.lights.new(name,'AREA')
    light.shape='RECTANGLE'
    light.size=w
    light.size_y=h
    light.energy=power
    obj=new(g,name,light,loc)
    aim(obj,at)

def studio(g,z,scale=1):
    for name,x,y,d,e,w,h in [('Upper card',0,-.72,1.34,100,1.4,.21),('Left strip',-1.3,-.15,.6,70,.09,1.2),('Right strip',1.3,.1,.45,65,.064,1.34)]:
        lamp(g,name,(x*scale,y*scale,z+d*scale),(0,0,z),e*scale*scale,w*scale,h*scale)

def key(obj,property_name,values):
    for at,value in values:
        setattr(obj,property_name,value)
        obj.keyframe_insert(data_path=property_name,frame=at)

def image(mat,name):
    img=bpy.data.images.load(str(ASSETS/name),check_existing=True)
    img.pack()
    img.filepath='//../assets/'+name
    node=mat.node_tree.nodes.new('ShaderNodeTexImage')
    node.image=img
    node.extension='EXTEND'
    return node.outputs['Color']

def plate(name,path,gain=1):
    mat,shader=material(name,(1,1,1),emission=True)
    shader.inputs['Strength'].default_value=gain
    mat.node_tree.links.new(image(mat,path),shader.inputs['Color'])
    return mat,shader

def orb(g,name,r,pos,shell,core):
    pivot=new(g,name,None,pos)
    bm=bmesh.new()
    bmesh.ops.create_uvsphere(bm,u_segments=96,v_segments=64,radius=r)
    inside=set(bmesh.ops.create_uvsphere(bm,u_segments=96,v_segments=64,radius=.972*r)['verts'])
    bmesh.ops.reverse_faces(bm,faces=[f for f in bm.faces if set(f.verts)<=inside])
    data=bpy.data.meshes.new('Closed optical shell')
    bm.to_mesh(data)
    bm.free()
    skin=new(g,'Clear optical shell',data,mat=shell)
    skin.parent=pivot
    for p in data.polygons:p.use_smooth=True
    lower=lathe(g,'White lower interior',[(max(.00001,r*.95*math.cos(a)),r*.95*math.sin(a)) for a in [-PI/2+i*1.62/36 for i in range(37)]],(0,0,0),core)
    lower.parent=pivot
    return pivot

def caption(g,copy,x,z,size,mat):
    data=bpy.data.curves.new(copy,'FONT')
    data.body=copy
    data.align_x='CENTER'
    data.align_y='CENTER'
    data.size=size/.60
    obj=new(g,copy,data,(x,-.035,z),mat)
    obj.rotation_euler.x=PI/2

def phone(g,name,mat,glass,black,events):
    w,h,d=.068,.147,.0082
    sw,sh=.0627,.136
    body=slab(g,'Satin titanium unibody',w,h,d,.010,(0,0,0),mat,.0007)
    body.pass_index=1
    gasket=slab(g,'Submillimeter frame seam',w-.0014,h-.0014,.00027,.0093,(0,-.00413,0),black,.00008)
    gasket.pass_index=1
    clear=slab(g,'Polished optical perimeter',w-.0026,h-.0026,.0004,.0087,(0,-.00434,0),glass,.00012)
    clear.pass_index=1
    path='screens/'+('sets-0' if name=='sets-b' else name)+'.png'
    display,shader=plate('Authentic app · '+name,path,1 if name=='hero' else .88)
    if name=='sets-b':
        tree=display.node_tree
        color=shader.inputs['Color'].links[0].from_socket
        for i,t in enumerate(events,1):
            mix=tree.nodes.new('ShaderNodeMixRGB')
            tree.links.new(color,mix.inputs[1])
            tree.links.new(image(display,f'screens/sets-{i}.png'),mix.inputs[2])
            for at,value in ((t-1,0),(t,1)):
                mix.inputs[0].default_value=value
                mix.inputs[0].keyframe_insert(data_path='default_value',frame=at)
            color=mix.outputs[0]
        tree.links.new(color,shader.inputs['Color'])
    screen=slab(g,'OLED aperture',sw,sh,.00011,.008,(0,-.00462,0),display)
    screen.pass_index=2
    for side,z,length in ((-1,.036,.012),(-1,.019,.009),(1,.028,.018)):
        button=slab(g,'Flush machined control',.00066,length,.00195,.00029,(side*(w/2-.00012),0,z),mat,.00013)
        button.pass_index=1

def box_points(box):
    return [Vector(((u-.5)*.0627,-.00468,(.5-v)*.136)) for u in (box[0],box[2]) for v in (box[1],box[3])]

def projected(scene,cam,points):
    q=[world_to_camera_view(scene,cam,p) for p in points]
    return [min(p.x for p in q),min(1-p.y for p in q),max(p.x for p in q),max(1-p.y for p in q)]

def macro(scene,cam,name,vertical,variant=None):
    m=DATA['sets-0' if name=='sets-b' else name]
    points=[p for b in m['key'] for p in box_points(b)]
    middle=sum(points,Vector())/len(points)
    focus=sum(box_points(m['focus']),Vector())/4
    side=-1 if name in ('sets-b','load-b','research-b') else 1
    goals={'volume-b':(.76,.80),'sets-b':(.71,.78),'max-b':(.31,.43),'load-b':(.52,.60),'grade-b':(.15,.21),'research-b':(.61,.80)}
    want=goals[name][vertical]
    if variant=='A':want*=.88 if not vertical else 1
    if variant=='B':want*=.72
    if variant=='C':want*=1 if not vertical else 1.07
    best=None
    for yaw,pitch,lens in ((18,7,85),(22,8,95),(25,10,105)):
        direction=Vector((math.tan(math.radians(yaw*side)),-1,math.tan(math.radians(pitch)))).normalized()
        cam.data.lens=lens
        for span in (.029,.035,.041,.047,.054,.060,.067,.075,.085,.10,.115,.132):
            for x in (-.22,-.15,-.08,0,.08,.15,.22):
                for z in (-.22,-.11,0,.11,.22):
                    target=middle+Vector((span*x,0,span*z))
                    cam.location=target+direction*(span*lens/36)
                    aim(cam,target)
                    b=projected(scene,cam,points)
                    rail=projected(scene,cam,[Vector((side*.034,.004,middle.z))])[0]
                    safe=(.045,.11,.89,.85) if vertical else (.04,.065,.96,.935)
                    cut=sum(max(0,safe[i]-b[i]) if i<2 else max(0,b[i]-safe[i]) for i in range(4))
                    score=cut*75+abs(b[2]-b[0]-want)*3+abs((b[1]+b[3])/2-(.47 if variant!='B' else .66))*2
                    score+=abs(rail-(.91 if side>0 else .09))*2
                    if name=='max-b':
                        for region in m['secondary']:
                            q=projected(scene,cam,box_points(region))
                            score+=15*max(0,q[2]-1,-q[0],q[3]-1)
                    if variant=='B':
                        corner=projected(scene,cam,[Vector((side*.025,-.003,.072))])
                        score+=4*abs(corner[1]-.16)
                    if best is None or score<best[0]:
                        best=score,cam.matrix_world.copy(),lens,(focus-cam.location).dot(-direction),b,yaw*side,pitch
    score,cam.matrix_world,cam.data.lens,dist,b,yaw,pitch=best
    cam.data.dof.use_dof=True
    cam.data.dof.focus_distance=dist
    cam.data.dof.aperture_fstop={'volume-b':19,'sets-b':23,'max-b':10,'load-b':12,'grade-b':14,'research-b':20}[name]
    cam.data.dof.aperture_blades=9
    def point(p):
        return projected(scene,cam,box_points(p))
    black=m.get('black')
    return {'key':b,'primary':[point(p) for p in m['key']],'secondary':[point(p) for p in m['secondary']],
            'focus':point(m['focus']),'white':point(m['white']) if m['white'] else None,
            'black':point(black+black) if black else None,'yaw':yaw,'pitch':pitch,'fstop':cam.data.dof.aperture_fstop}

def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    world=bpy.data.worlds.new('Near-black studio void')
    world.use_nodes=True
    world.node_tree.nodes['Background'].inputs['Color'].default_value=(.00152,.00152,.00152,1)
    mats={}
    for name,color,metal,rough,emit,ior in [
        ('Titanium',(.11,.12,.15),.94,.31,False,None),('Black',(.008,.009,.012),.2,.24,False,None),
        ('Floor',(.033,.033,.036),.83,.14,False,None),('Shell',(.995,.995,.995),0,.013,False,1.46),
        ('Column',(.995,.995,.995),0,.018,False,1.45),('Core',(.83,.82,.79),0,.23,False,None),
        ('Ink',(.77,.77,.75),0,0,True,None),('Gold',(.70,.49,.14),0,0,True,None),
        ('Slate',(.07,.074,.072),0,0,True,None),('Coral',(.78,.24,.19),0,0,True,None)]:
        mats[name],node=material(name,color,metal,rough,emit,ior)
        if name=='Core':
            node.inputs['Emission Color'].default_value=(.78,.77,.74,1)
            node.inputs['Emission Strength'].default_value=.62
        if name=='Titanium':
            node.inputs['Anisotropic'].default_value=.57
            tree=mats[name].node_tree
            coords=tree.nodes.new('ShaderNodeTexCoord')
            stretch=tree.nodes.new('ShaderNodeVectorMath');stretch.operation='MULTIPLY'
            stretch.inputs[1].default_value=(380,380,7)
            noise=tree.nodes.new('ShaderNodeTexNoise')
            noise.inputs['Scale'].default_value=1
            bump=tree.nodes.new('ShaderNodeBump')
            bump.inputs['Strength'].default_value=.10
            bump.inputs['Distance'].default_value=.000015
            for origin,destination in ((coords.outputs['Generated'],stretch.inputs[0]),(stretch.outputs[0],noise.inputs['Vector']),
                (noise.outputs['Fac'],bump.inputs['Height']),(bump.outputs[0],node.inputs['Normal'])):
                tree.links.new(origin,destination)
    scenes={}
    meta={}
    for fmt,(w,h) in CFG['formats'].items():
        s=bpy.data.scenes.new('Element 26 · '+fmt.title())
        s.render.engine='CYCLES'
        s.render.resolution_x=w;s.render.resolution_y=h
        s.render.image_settings.color_depth='16'
        s.render.fps=CFG['fps'];s.frame_end=frame(CFG['seconds'])-1
        s.world=world
        s.view_settings.view_transform='Standard'
        s.cycles.use_denoising=True
        s.cycles.denoising_input_passes='RGB_ALBEDO_NORMAL'
        s.cycles.max_bounces=16;s.cycles.transmission_bounces=16
        s.cycles.caustics_reflective=False;s.cycles.caustics_refractive=False
        s.cycles.sample_clamp_indirect=8
        s.view_layers[0].use_pass_object_index=True
        scenes[fmt]=s
        meta[fmt]={}
    def new_orb(g,r,xyz):
        return orb(g,'Orb pivot',r,xyz,mats['Shell'],mats['Core'])
    shots=CFG['shots']
    for i,(name,title,cut,anchor) in enumerate(shots):
        start,still=frame(cut),frame(anchor)
        end=frame(shots[i+1][2])-1 if i+1<len(shots) else frame(46)-1
        g=bpy.data.collections.new(f'{i+1:02d} · {title}')
        for s in scenes.values():
            s.collection.children.link(g)
        macro_shot=name.endswith('-b')
        if not macro_shot:
            floor_z=-.0735 if name=='hero' else 0
            mesh(g,'Seamless floor',[(-12,-12,floor_z),(12,-12,floor_z),(12,12,floor_z),(-12,12,floor_z)],[(0,1,2,3)],(0,0,0),mats['Floor'])
        if macro_shot or name=='hero':
            phone(g,name,mats['Titanium'],mats['Shell'],mats['Black'],[still-16,still-8,still])
            if macro_shot:
                side=-1 if name in ('sets-b','load-b','research-b') else 1
                lamp(g,'Satin rail gradient',(side*.105,.034,.04),(side*.031,0,0),.73,.052,.28)
                lamp(g,'Thin cover strip',(side*.088,-.07,.016),(side*.031,-.004,0),.08,.008,.23)
            else:
                studio(g,0,.13)
                new_orb(g,.021,(-.065,-.015,-.0525))
        elif name=='light':
            slab(g,'Physical reflection slit',2.8,.0025,.006,.0012,(0,0,.013),mats['Ink'])
            lamp(g,'Grazing slit card',(0,-.6,.14),(0,0,0),19,2.8,.013)
        elif name=='orb':
            obj=new_orb(g,.56,(0,0,.56))
            key(obj,'location',[(start,(-1.16,.10,.65)),(still,(0,0,.56)),(end,(.04,0,.56))])
            studio(g,.53)
        elif name=='volume-a':
            r=.265
            lathe(g,'Machined base',[(.24,0),(.286,.013),(.286,.048),(.275,.06)],(0,0,0),mats['Black'])
            lathe(g,'Closed optical cylinder · 3% wall',[(.00001,.06),(r-.003,.06),(r,.064),(r,1.198),(r-.002,1.2),(r*.97+.002,1.2),(r*.97,1.198),(r*.97,.082),(.00001,.082)],(0,0,0),mats['Column'])
            for label,z in [('MEV',.39),('MAV',.673),('MRV',1.069)]:
                wire(g,label+' threshold',[(.266*math.cos(a*PI/90),.266*math.sin(a*PI/90),z) for a in range(181)],.0024,mats['Titanium'])
            obj=new_orb(g,.143,(0,0,.872))
            key(obj,'location',[(start,(0,0,.83)),(still-10,(0,0,.899)),(still,(0,0,.872)),(end,(0,0,.883))])
            for side,power in ((-1,19),(1,23)):
                lamp(g,'Optical bench vertical strip',(side*1.14,side*.07,.74),(0,0,.68),power,.055,1.54)
            lamp(g,'Orb signature card',(0,-.61,1.13),(0,0,.81),10,.48,.043)
        elif name=='sets-a':
            for j,grey in enumerate((.82,.63,.36,.13,.04)):
                m,_=material('Set block value '+str(j),(grey,grey,grey),.16,.29)
                x=-1.105+j*.365
                obj=slab(g,'Hard set '+str(j+1),.306,.306,.30,.019,(x,0,.153),m,.014)
                key(obj,'location',[(start,(x,.1+j*.015,.153)),(still-10+j*2,(x,0,.153))])
            new_orb(g,.175,(.962,-.015,.175))
            studio(g,.28,.7)
        elif name=='load-a':
            for lo,hi,col in ((0,27,'Coral'),(27,106,'Ink'),(106,180,'Slate')):
                wire(g,'Calibrated semicircle',[(1.03*math.cos(math.radians(a)),0,.055+1.03*math.sin(math.radians(a))) for a in range(lo,hi+1)],.009,mats[col])
            o=new_orb(g,.082,(0,0,0))
            key(o,'location',[(f,(1.03*math.cos(math.radians(a)),-.018,.055+1.03*math.sin(math.radians(a)))) for f,a in ((start,123),(still,69),(end,68))])
            studio(g,.78,.65)
        elif name=='grade-a':
            ring=wire(g,'Grade outline',[(.674*math.cos(a*PI/128),0,.704+.674*math.sin(a*PI/128)) for a in range(257)],.021,mats['Ink'])
            key(ring.data,'bevel_factor_end',[(start,.89),(still,1),(end,1)])
            new_orb(g,.102,(0,-.02,.132))
            studio(g,.24,.55)
        elif name=='research-a':
            for row in range(3):
                for col in range(7):
                    x=(col-3)*.53+(row-1)*.225;z=.355+row*.329;y=.29+abs(col-3)*.065+row*.09
                    card=slab(g,'Tiered study card',.495,.281,.045,.014,(x,y,z),mats['Black'],.003)
                    trim=wire(g,'Grazing upper edge',[(-.23,-.023,.136),(.23,-.023,.136)],.00055,mats['Slate'])
                    trim.parent=card
                    if row==1 and col in (2,3,4):
                        m,_=plate('Authentic research title',f'screens/wall-{col-2}.png',.91 if col==3 else .52)
                        title_obj=slab(g,'Source title',.44,.145,.0002,.006,(0,-.0228,.036),m)
                        title_obj.parent=card
                    if row==1 and col==3:
                        key(card,'location',[(start,(x,y,z)),(still,(x-.04,y-.224,z+.027)),(end,(x-.076,y-.35,z+.06))])
            obj=new_orb(g,.162,(-.31,-.32,.162))
            key(obj,'location',[(start,(-.87,-.32,.162)),(still,(-.31,-.32,.162)),(end,(.26,-.32,.162))])
            studio(g,.31,.55)
        elif name=='end':
            m,_=plate('Authentic identity','branding/end-mark.png')
            slab(g,'Rounded 26 brand tile',.74,.74,.017,.142,(0,-.002,.965),m)
            new_orb(g,.09,(0,-.04,.09))
            studio(g,.29,.48)

        groups=[g]
        for fmt,s in scenes.items():
            bpy.context.window.scene=s
            vertical=fmt=='vertical'
            local=bpy.data.collections.new(title+' · '+fmt)
            s.collection.children.link(local)
            groups.append(local)
            cam=new(local,'Camera · '+title+' · '+fmt,bpy.data.cameras.new(title))
            cam.data.sensor_fit='HORIZONTAL'
            cam.data.clip_start=.001
            if macro_shot:
                variant=CFG['grade_selection'][fmt] if name=='grade-b' else None
                result=macro(s,cam,name,vertical,variant)
                if variant:
                    result['alternatives']={}
                    for letter in 'ABC':
                        alt=new(local,f'Grade B · {fmt} · {letter}',bpy.data.cameras.new('Grade '+letter))
                        alt.data.sensor_fit='HORIZONTAL';alt.data.clip_start=.001
                        result['alternatives'][letter]=macro(s,alt,name,vertical,letter)
                meta[fmt][name]=result
            else:
                setups={'light':(5.85 if vertical else 2.05,(0,0,.05),.022),
                    'orb':(2.42 if vertical else 1.67,(0,0,.63 if vertical else .55),.09),
                    'volume-a':(2.19 if vertical else 2,(.095,0,.66),.062),
                    'sets-a':(4.75 if vertical else 1.71,(-.035,0,.50 if vertical else .275),.09),
                    'max-a':(2.35 if vertical else 1.30,(0,0,.65),.01),
                    'load-a':(4.2 if vertical else 1.71,(0,0,.72 if vertical else .655),.033),
                    'grade-a':(2.9 if vertical else 1.74,(0,0,.77),.039),
                    'research-a':(1.91 if vertical else 1.37,(-.11,0,.62 if vertical else .55),.10),
                    'hero':(.255 if vertical else .210,(-.016,0,-.004),.14),
                    'end':(2.10 if vertical else 1.55,(0,0,.73),.038)}
                span,center,tilt=setups[name]
                w,h=CFG['formats'][fmt]
                cam.data.lens=82 if name=='hero' else 76
                d=span*w/h*cam.data.lens/36
                cam.location=Vector(center)+Vector((.038/d if vertical and name=='hero' else .055/d if name=='hero' else 0,-1,tilt)).normalized()*d
                aim(cam,center)
                def text(copy,x,z,f,m='Ink'):
                    caption(local,copy,x,z,span*f,mats[m])
                if name=='volume-a':
                    for label,z in [('MEV',.39),('MAV',.673),('MRV',1.069)]:text(label,.394,z,.025)
                    text('17',-.408,.874,.041 if vertical else .067,'Gold')
                if name=='max-a':
                    text('90 lb × 12',0,.79,.06 if vertical else .095)
                    text('Your best · 11–15 reps',0,.48,.02 if vertical else .03)
                if name=='load-a':
                    text('0.8×',-.379,1.136,.022 if vertical else .025)
                    text('1.5×',.88,.70,.022 if vertical else .025)
                if name=='grade-a':text('90',0,.50,.095 if vertical else .142)
                if name=='end':
                    text('Element 26',0,.398,.035 if vertical else .04)
                    text('Available now.',0,.278,.021 if vertical else .024)
            s.timeline_markers.new(title,frame=start).camera=cam
            s.timeline_markers.new(f'Still {anchor}s',frame=still)
        for group in groups:
            for obj in group.objects:
                if obj.type!='CAMERA':
                    for prop in ('hide_render','hide_viewport'):
                        key(obj,prop,[(max(0,start-1),True),(start,False),(end,False),(end+1,True)])
    for s in scenes.values():
        s.frame_set(1)
    audio=bpy.data.scenes.new('Element 26 · editable audio')
    audio.render.fps=24;audio.frame_end=1104
    editor=audio.sequence_editor_create()
    tracks=editor.strips if hasattr(editor,'strips') else editor.sequences
    for i,name in enumerate(('music','foley','confirmation'),1):
        if (ASSETS/'audio'/f'{name}.wav').is_file():
            strip=tracks.new_sound(name,str(ASSETS/'audio'/f'{name}.wav'),i,1)
            strip.sound.pack()
            strip.sound.filepath=f'//../assets/audio/{name}.wav'
    bpy.context.window.scene=scenes['horizontal']
    output=ROOT/'blender'
    output.mkdir(exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(output/'element26_master.blend'),relative_remap=False,compress=True)
    (output/'camera-projections.json').write_text(json.dumps(meta,indent=2))

if __name__=='__main__':
    build()
