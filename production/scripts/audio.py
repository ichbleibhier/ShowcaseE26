"""Build-only regeneration of original ambient stems, 48 kHz stereo."""
from array import array
from math import exp,pi,sin
from pathlib import Path
import wave

ROOT=Path(__file__).resolve().parents[1]
RATE=48000
COUNT=46*RATE
folder=ROOT/'assets'/'audio'
folder.mkdir(exist_ok=True)
tracks={name:array('f',[0])*(COUNT*2) for name in ('music','foley','confirmation')}

def put(track,start,length,freq,gain,decay,pan=0):
    at=round(start*RATE)
    for i in range(min(round(length*RATE),COUNT-at)):
        t=i/RATE
        if decay:
            env=(1-exp(-t*45))*exp(-t*decay)*(1-t/length)
        else:
            env=max(0,min(1,t/1.7,(length-t)/2.1))**2
        value=env*gain*(sin(2*pi*freq*t)+.23*sin(2*pi*freq*1.511*t))
        track[2*(i+at)]+=value*(1-pan)
        track[2*(i+at)+1]+=value*(1+pan)

for at,length,freq in ((0,11,55),(10,12,49),(21,11,43.65),(31,12,49),(41.5,4.5,55)):
    put(tracks['music'],at,length,freq,.082,0)
    put(tracks['music'],at,length,freq*1.5,.037,0,.12)
for at,length,freq in ((2.72,.64,67),(4,.47,111),(10,.53,142),(15,.33,84),(24.55,.77,74),(34,.9,76),(38,.5,109),(43,1.15,161)):
    put(tracks['foley'],at,length,freq,.095,6)
for i,offset in enumerate((16,8,0)):
    put(tracks['confirmation'],17-offset/24,.21,510+i*82,.14,14,(i-1)*.17)

def write(name,values):
    with wave.open(str(folder/f'{name}.wav'),'wb') as target:
        target.setparams((2,2,RATE,0,'NONE','not compressed'))
        target.writeframes(array('h',(round(max(-1,min(1,v))*32767) for v in values)).tobytes())

for name,values in tracks.items():
    write(name,values)
write('mix',(sum(values) for values in zip(*tracks.values())))
