"""Mount untouched capture pixels, positional metadata and authentic branding."""
import argparse
import json
from hashlib import sha256
from pathlib import Path
from PIL import Image
from shutil import copy2

ROOT=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser()
p.add_argument('captures',type=Path)
raw=p.parse_args().captures
screens=ROOT/'assets'/'screens'
screens.mkdir(parents=True,exist_ok=True)
cameras={}
for name,info in json.loads((raw/'source.json').read_text()).items():
    image=Image.open(raw/(name+'.png')).convert('RGB')
    crop=[round(v*4) for v in info['crop']]
    plate=image.crop(crop)
    if name=='hero' or name.startswith('wall-'):
        plate.save(screens/(name+'.png'),optimize=True)
        continue
    center=(min(b[1] for b in info['key'])+max(b[3] for b in info['key']))/2
    top=286 if name.startswith('sets-') else 155 if name=='grade-b' else 426
    dx=207*4 if name=='grade-b' else 17*4 if name.startswith('sets-') else crop[0]
    dy=round((top-center+info['crop'][1])*4)
    screen=Image.new('RGB',(1572,3408),(13,13,14))
    screen.paste(plate,(dx,dy))
    screen.save(screens/(name+'.png'),optimize=True)
    def point(x,y):
        return [(x*4-crop[0]+dx)/1572,(y*4-crop[1]+dy)/3408]
    def box(b):
        return point(*b[:2])+point(*b[2:])
    cameras[name]={**info,'key':[box(b) for b in info['key']],
                   'focus':box(info['focus']),'secondary':[box(b) for b in info.get('secondary',[])],
                   'black':point(*info['black']) if 'black' in info else ([.46,.185] if name=='grade-b' else None),
                   'white':box(info['white']) if 'white' in info else None}
kit=ROOT.parent/'ad-kit'
brand=ROOT/'assets'/'branding'
brand.mkdir(exist_ok=True)
for name in ('app-icon-512.png','e26-26-ink.svg','e26-orb.png'):
    copy2(kit/'logo'/name,brand/name)
copy2(kit/'fonts'/'InstrumentSans.ttf',brand/'InstrumentSans.ttf')
copy2(kit/'fonts'/'OFL-InstrumentSans.txt',brand/'OFL-InstrumentSans.txt')
(ROOT/'config'/'cameras.json').write_text(json.dumps(cameras,indent=2),encoding='utf-8')
assets={p.relative_to(ROOT).as_posix():sha256(p.read_bytes()).hexdigest() for p in sorted((ROOT/'assets').rglob('*')) if p.is_file()}
(ROOT/'config'/'assets.json').write_text(json.dumps({'source':'2b00f65bbe77646f1f7e4a56bcf8c40a5ba53866','sha256':assets},indent=2))
