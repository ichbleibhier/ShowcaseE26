"""Render-independent encoding and review assembly. Run with Blender Python."""
import argparse
import csv
import html
import json
from pathlib import Path
import subprocess
import sys
import zipfile

sys.path.insert(0,str(Path(__file__).resolve().parent))
from render import CFG,ROOT,frame,valid

def pixels(ff,path,w,h,gray=False):
    import numpy as np
    data=subprocess.run([ff,'-v','error','-threads','1','-i',str(path),'-frames:v','1','-f','rawvideo',
                         '-pix_fmt','gray' if gray else 'rgb48le','-threads','1','-'],
                        check=True,capture_output=True).stdout
    return (np.frombuffer(data,dtype=np.uint8).reshape(h,w)/255 if gray else
            np.frombuffer(data,dtype='<u2').reshape(h,w,3)/65535)

def review(o):
    import numpy as np
    exports=ROOT/'exports'
    exports.mkdir(exist_ok=True)
    projection=json.loads((ROOT/'blender/camera-projections.json').read_text())
    tables=[]
    files=set()
    for fmt in CFG['formats']:
        base=ROOT/'previews/stills'/fmt/o.preset
        cards=[]
        for name,title,_,sec in CFG['shots']:
            alternatives=[None,'A','B','C'] if name=='grade-b' else [None]
            for alt in alternatives:
                folder=base/alt if alt else base
                p=folder/f'frame_{frame(sec):06d}.png'
                if not p.is_file():continue
                settings=folder/'settings.json'
                w,h=json.loads(settings.read_text())['dimensions']
                if not valid(p,(w,h)):raise RuntimeError('Invalid still: '+str(p))
                files.update((p,settings))
                rgb=pixels(o.ffmpeg,p,w,h)
                y=rgb@np.array([.2126,.7152,.0722])
                n=frame(sec)
                b=folder/'masks'/f'body_{n:04d}.png'
                d=folder/'masks'/f'display_{n:04d}.png'
                body=pixels(o.ffmpeg,b,w,h,True)>.5 if b.is_file() else None
                display=pixels(o.ffmpeg,d,w,h,True)>.5 if d.is_file() else None
                meta=projection[fmt].get(name)
                if alt:meta=meta['alternatives'][alt]
                rail=None
                row={'format':fmt,'shot':name,'anchor':sec,'alternative':alt,'width':w,'height':h,
                     'clipped_fraction':float((rgb.max(axis=2)>=.995).mean()),'rail_width':None,'screen_black':None,
                     'white_ui':None,'phone_height':None,'projected_key_width':None,'rendered_primary_width':None,
                     'dark_screen_fraction':None,'native_text_cap_height':'UNVERIFIED','sharp_crops':'UNVERIFIED',
                     'optical_separation':'UNVERIFIED','visual_review':'UNVERIFIED'}
                if body is not None and display is not None and (body|display).any():
                    ys=np.where(body|display)[0]
                    row['phone_height']=(ys.max()-ys.min()+1)/h
                if meta:
                    row['projected_key_width']=meta['key'][2]-meta['key'][0]
                    if display is not None and display.any():
                        row['dark_screen_fraction']=float((y[display]<.10).mean())
                    def roi(box):
                        l,t,r,b=box
                        return y[max(0,int(t*h)):max(0,min(h,int(b*h)+1)),max(0,int(l*w)):max(0,min(w,int(r*w)+1))]
                    if meta['white']:
                        values=roi(meta['white'])
                        bright=values[values>.45]
                        if bright.size:row['white_ui']=float(np.percentile(bright,94))
                    if display is not None and meta['black']:
                        x=int(meta['black'][0]*w);z=int(meta['black'][1]*h)
                        if 20<=x<=w-20 and 20<=z<=h-20 and display[z-20:z+20,x-20:x+20].mean()>=.95:
                            row['screen_black']=float(np.median(y[z-20:z+20,x-20:x+20]))
                    if body is not None and display is not None:
                        rail=np.zeros_like(body)
                        for k,line in enumerate(display):
                            xs=np.flatnonzero(line)
                            if xs.size and meta['yaw']<0:rail[k,:xs[0]]=body[k,:xs[0]]
                            if xs.size and meta['yaw']>0:rail[k,xs[-1]+1:]=body[k,xs[-1]+1:]
                        row['rail_width']=float(np.percentile(rail.sum(axis=1),70)/w)
                    thresholded=np.zeros_like(y,dtype=bool)
                    for l,t,r,bot in meta['primary']:
                        sl=np.s_[max(0,int(t*h)):min(h,int(bot*h)+1),max(0,int(l*w)):min(w,int(r*w)+1)]
                        thresholded[sl]=y[sl]>.23
                    ink_x=np.where(thresholded)[1]
                    if ink_x.size:row['rendered_primary_width']=(ink_x.max()-ink_x.min()+1)/w
                    annotated=exports/f'qa-{fmt}-{name}{alt or ""}.png'
                    marked=(np.clip(rgb,0,1)*255).astype('uint8')
                    if rail is not None:marked[rail]=(marked[rail]*.55+np.array([255,197,80])*.45).astype('uint8')
                    def box(coords,color):
                        l,t,r,b=coords
                        strip=marked[max(0,int(t*h)):min(h,int(b*h)+1),max(0,int(l*w)):min(w,int(r*w)+1)]
                        if min(strip.shape[:2])>=2:
                            strip[:2]=strip[-2:]=strip[:,:2]=strip[:,-2:]=color
                    for value in meta['primary']:box(value,(76,240,166))
                    for value in meta['secondary']:box(value,(101,162,255))
                    box(meta['focus'],(232,115,253))
                    if meta['white']:box(meta['white'],(247,247,247))
                    if meta['black']:
                        x,z=meta['black'][:2]
                        box((x-20/w,z-20/h,x+20/w,z+20/h),(77,220,236))
                    subprocess.run([o.ffmpeg,'-v','error','-y','-f','rawvideo','-pixel_format','rgb24',
                                    '-video_size',f'{w}x{h}','-i','-','-frames:v','1','-threads','1',str(annotated)],
                                   input=marked.tobytes(),check=True)
                    files.add(annotated)
                tables.append(row)
                caption=f'{sec:02d}s · {title}'+(f' · {alt}' if alt else '')
                url='../'+p.relative_to(ROOT).as_posix()
                cards.append(f'<figure><a href="{url}"><img src="{url}"></a><figcaption>{html.escape(caption)}</figcaption></figure>')
        native=ROOT/'previews/stills'/fmt/'critical'
        native_image=native/f'frame_{frame(32):06d}.png'
        native_settings=native/'settings.json'
        if native_image.is_file() and base!=native:
            dimensions=json.loads(native_settings.read_text())['dimensions']
            if not valid(native_image,dimensions):
                raise RuntimeError('Invalid native Grade B still')
            files.update((native_image,native_settings))
            url='../'+native_image.relative_to(ROOT).as_posix()
            cards.append(f'<figure><a href="{url}"><img src="{url}"></a><figcaption>32s · Grade B · native beauty</figcaption></figure>')
        sheet=exports/f'contact-{fmt}.html'
        sheet.write_text('<!doctype html><meta charset="utf-8"><style>body{background:#111;color:#eee;font:16px system-ui}'
                         'main{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}figure{margin:0}img{width:100%}</style>'
                         f'<h1>Element 26 · {fmt.title()}</h1><main>'+''.join(cards)+'</main>',encoding='utf-8')
        files.add(sheet)
    if not tables:raise RuntimeError('No completed stills for the chosen review preset.')
    report=exports/'review-qa.csv'
    with report.open('w',encoding='utf-8-sig',newline='') as handle:
        writer=csv.DictWriter(handle,list(tables[0]));writer.writeheader();writer.writerows(tables)
    files.update((report,ROOT/'RECOVERY.md'))
    target=exports/'element26-v7-review.zip'
    temp=target.with_suffix('.tmp')
    with zipfile.ZipFile(temp,'w',zipfile.ZIP_DEFLATED) as archive:
        for p in sorted(files):archive.write(p,p.relative_to(ROOT))
    with zipfile.ZipFile(temp) as archive:
        if archive.testzip():raise RuntimeError('ZIP integrity test failed')
    temp.replace(target)
    print(target)

def encode(o):
    folder=ROOT/('renders' if o.source=='final' else f'previews/{o.source}')/o.format/o.preset
    first,last=(frame(9.5),frame(12.5)-1) if o.source=='motion' else (1,1104)
    exports=ROOT/'exports'
    exports.mkdir(exist_ok=True)
    silent=exports/f'{o.source}-{o.format}-silent.mp4'
    audible=exports/f'{o.source}-{o.format}-with-audio.mp4'
    def ff(*args):
        subprocess.run([o.ffmpeg,'-v','warning','-nostdin','-y',*map(str,args)],check=True)
    if not o.mux_only:
        dims=json.loads((folder/'settings.json').read_text())['dimensions']
        missing=[n for n in range(first,last+1) if not valid(folder/f'frame_{n:06d}.png',dims)]
        if missing:
            raise RuntimeError(f'{len(missing)} incomplete or corrupt frames. First: {missing[:8]}')
        temp=silent.with_suffix('.tmp.mp4')
        ff('-framerate',24,'-start_number',first,'-i',folder/'frame_%06d.png','-frames:v',last-first+1,
           '-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2,scale=out_color_matrix=bt709,format=yuv420p','-an',
           '-c:v','libx264','-crf',17,'-preset','slow','-colorspace','bt709','-movflags','+faststart',temp)
        temp.replace(silent)
    temp=audible.with_suffix('.tmp.mp4')
    ff('-i',silent,'-ss',(first-1)/24,'-i',o.audio,'-map','0:v','-map','1:a','-af','apad',
       '-t',(last-first+1)/24,'-c:v','copy','-c:a','aac','-b:a','256k','-ar',48000,'-movflags','+faststart',temp)
    temp.replace(audible)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('mode',choices=('review','encode'))
    p.add_argument('--format',choices=CFG['formats'],default='horizontal')
    p.add_argument('--preset',default='review')
    p.add_argument('--source',choices=('motion','animatic','final'),default='final')
    p.add_argument('--ffmpeg',default='ffmpeg')
    p.add_argument('--audio',default=ROOT/'assets/audio/mix.wav')
    p.add_argument('--mux-only',action='store_true')
    opts=p.parse_args(sys.argv[sys.argv.index('--')+1:])
    (review if opts.mode=='review' else encode)(opts)
