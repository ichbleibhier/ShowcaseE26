"""Cut hero art shapes out of their baked-text frames. Run from repo root: python3 docs/native/body-redo/variations/r4/cut.py"""
from PIL import Image, ImageFilter
import numpy as np
from collections import deque
OUT='docs/native/body-redo/variations/r4/obj/'
def bgmask(im, extra=None):
    a=np.array(im.convert('RGB')).astype(int); mx=a.max(2); mn=a.min(2)
    txt=(mn>195)&((a[:,:,0]-a[:,:,2])>=0)&((a[:,:,0]-a[:,:,2])<=30)
    # the word is also anti-aliased and drop-shadowed (grey): treat a flat grey ramp next to it as background too
    cand=(mx<40)|txt
    H,W=cand.shape; seen=np.zeros_like(cand); dq=deque()
    for x in range(W):
        for y in (0,H-1):
            if cand[y,x] and not seen[y,x]: seen[y,x]=1; dq.append((y,x))
    for y in range(H):
        for x in (0,W-1):
            if cand[y,x] and not seen[y,x]: seen[y,x]=1; dq.append((y,x))
    while dq:
        y,x=dq.popleft()
        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
            ny,nx=y+dy,x+dx
            if 0<=ny<H and 0<=nx<W and cand[ny,nx] and not seen[ny,nx]: seen[ny,nx]=1; dq.append((ny,nx))
    return seen
def finish(rgb, alpha, name, target=600):
    al=np.array(alpha); ys,xs=np.where(al>24)
    box=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
    im=rgb.convert('RGBA'); im.putalpha(alpha); im=im.crop(box)
    w,h=im.size; m=max(w,h); sq=Image.new('RGBA',(m,m),(0,0,0,0)); sq.paste(im,((m-w)//2,(m-h)//2))
    sq=sq.resize((target,target),Image.LANCZOS); a=np.array(sq)[:,:,3]; ys,xs=np.where(a>24)
    print(name,'centre offset px',(xs.min()+xs.max()+1)/2-target/2,(ys.min()+ys.max()+1)/2-target/2)
    sq.save(OUT+name+'.png')
# S1 drop: analytic outline (circle + tangent cone) because the art is clipped by the frame on the right
src=Image.open('assets/heroes/hero-rest-drop.webp').convert('RGB')
pad=80; W,H=src.size
ext=Image.new('RGB',(W+pad,H)); ext.paste(src,(0,0))
col=np.array(src)[:,-1:,:]; rep=np.repeat(col,pad,1); ext.paste(Image.fromarray(rep).filter(ImageFilter.GaussianBlur(6)),(W,0)); ext.paste(src,(0,0))
yy,xx=np.mgrid[0:H,0:W+pad]
cx,cy,r=930,820,262; ax,ay=860,252
inside=(xx-cx)**2+(yy-cy)**2<=r*r
d=np.hypot(ax-cx,ay-cy); ang=np.arctan2(cy-ay,cx-ax); half=np.arcsin(r/d)
# point in cone: angle from apex axis within half and beyond apex toward circle
vx,vy=xx-ax,yy-ay; pa=np.arctan2(vy,vx); da=np.abs((pa-ang+np.pi)%(2*np.pi)-np.pi)
t=vx*np.cos(ang)+vy*np.sin(ang)
cone=(da<=half-0.012)&(t>0)&(t<=np.sqrt(d*d-r*r)*1.0+1)
# cone region up to the tangent points then circle
m=(inside|cone)
Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2)).save('/tmp/claude-0/s/218396193751/scratchpad/fr/drop_mask.png')
finish(ext, Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2)),'s1')
# S2 X with rainbow shading: shapes still + mask, large
x=Image.open('assets/shapes/glass-x-s.webp').convert('RGBA'); a=x.split()[3].filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1))
finish(x.convert('RGB'),a,'s2')
# S3 torus from the finished-a hero, S4 capsule pair from the program hero (both fully inside the frame): flood fill the baked word away
def hero_cut(file,name,xmin,clean=True):
    rec=Image.open('assets/heroes/'+file).convert('RGB')
    bg=bgmask(rec); arr=((~bg)*255).astype('uint8'); arr[:,:int(rec.width*xmin)]=0
    a=np.array(rec).astype(int); mn=a.min(2)
    creamish=(mn>175)&((a[:,:,0]-a[:,:,2])>=8)&((a[:,:,0]-a[:,:,2])<=30)
    near=np.array(Image.fromarray((bg*255).astype('uint8')).filter(ImageFilter.MaxFilter(121)))>0   # within 30px of the background
    if clean: arr[creamish&near]=0
    # keep only blobs big enough to be a shape
    H,W=arr.shape; lab=np.zeros((H,W),int); n=0; keep=np.zeros((H,W),bool)
    for y0 in range(0,H,2):
        for x0 in range(0,W,2):
            if arr[y0,x0] and not lab[y0,x0]:
                n+=1; dq=deque([(y0,x0)]); lab[y0,x0]=n; pts=[]
                while dq:
                    y,x=dq.popleft(); pts.append((y,x))
                    for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
                        ny,nx=y+dy,x+dx
                        if 0<=ny<H and 0<=nx<W and arr[ny,nx] and not lab[ny,nx]: lab[ny,nx]=n; dq.append((ny,nx))
                if len(pts)>20000:
                    for (y,x) in pts: keep[y,x]=True
    arr=(arr*keep).astype('uint8')
    al=Image.fromarray(arr).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.0))
    finish(rec,al,name)
hero_cut('hero-finished-a.webp','s3',0.38)
# s4 is the glass-star still (see README)
