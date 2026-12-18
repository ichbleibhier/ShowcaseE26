// Element 26 • Fe / zero dependencies. Durations in milliseconds.
(function(root){
'use strict'
// One-tab opt-in for design review while the release switch is off.
if (typeof window !== 'undefined' && typeof location !== 'undefined') {
 const choice=new URLSearchParams(location.search).get('fe')
 try{
  if(choice==='preview')sessionStorage.setItem('e26.fe.preview','1')
  if(choice==='off')sessionStorage.removeItem('e26.fe.preview')
  if(sessionStorage.getItem('e26.fe.preview')==='1')window.E26_FE=true
 }catch{if(choice==='preview')window.E26_FE=true}
}
const moods={
  2:['Spring water','Calm',1], 3:['Crystal','Focused',1.08],
  4:['Moonlight','Resting',.92], 5:['Champagne','Proud',1.24],
  6:['Obsidian','Determined',1.12], 7:['Porcelain','Recovering',.88],
  8:['Rosewater','Playful',1.10], 9:['North star','Supportive',1.06],
  10:['Lagoon','Refreshed',1.09], 11:['Blue hour','Thoughtful',.98],
  12:['Pearl','Delighted',1.30]
}
// mood, gesture, ingress, hold (zero for context), priority
const cues={
  dance:[2,"Dance",1000,3000,1],
  home:[2,null,2100,0,0],prepare:[3,'Focus',1300,0,0],
  restStart:[4,'Rest',1800,0,0],hardSet:[6,'Determined',1350,0,0],
  recovery:[7,'Recover',2200,0,0],guide:[9,null,1600,0,0],
  insights:[11,'Look',1700,0,0],
  arrive:[2,'Idle',1100,2200,1],pause:[2,'Blink',1000,1200,1],
  welcome:[9,'Wave',1450,2800,3],hint:[9,'Point',1200,2400,3],
  saved:[8,'Playful',1300,2150,2],tap:[8,'Playful',1000,2000,1],
  restEnd:[10,'Refresh',1450,2300,3],record:[5,'Proud',1600,3100,4],
  milestone:[12,'Celebrate',1750,3700,5]
}
const frames={Dance:64,Idle:48,Blink:24,Look:36,Wave:48,Point:42,Celebrate:54,
  Disappointed:42,Determined:42,Rest:48,Turntable:96,Proud:36,Playful:36,Refresh:36,Focus:36,Recover:36,Curious:48,Drowse:48,Paddle:48,DriftLeft:48,DriftRight:48,Peek:48}
function policy(rehearsal=false){
 let base=2,active=null,locked=null
 const seen=new Set(),last=new Map()
 function context(){return {mood:locked??base,clip:null,ms:2100,until:Infinity,priority:0}}
 function reset(){base=2;active=locked=null;return context()}
 function expire(t){if(active&&t>=active.until){active=null;return context()}}
 function send(event,id,t){
  if(!Object.hasOwn(cues,event))throw Error('Unknown Fe cue '+event)
  if(id!=null){if(seen.has(id))return;seen.add(id);if(seen.size>256)seen.delete(seen.values().next().value)}
  const [mood,clip,ms,hold,priority]=cues[event]
  if(active&&t>=active.until)active=null
  if(event==='saved'||event==='record'||event==='milestone'){
   if(base===6||base===3)base=2
  }
  if(event==='restEnd')base=2
  if(!hold){
    if(active&&active.priority<2&&active.clip!=="Dance"&&base!==mood)active=null
    const same=base===mood;base=mood
    if(locked||active||same)return
    return {...context(),ms,clip}
  }
  if(locked||active&&active.priority>=priority)return
  const quiet={tap:8000,saved:12000,arrive:60000,pause:20000,welcome:Infinity,hint:15000}
  if(!rehearsal&&last.has(event)&&t-last.get(event)<(quiet[event]||0))return event==='saved'&&!active?context():undefined
  if((event==='tap'||event==='pause'||event==='arrive')&&base!==2)return
  last.set(event,t)
  active={mood,clip,ms,priority,until:t+ms+hold}
  return active
 }
 function override(n){if(n!==null&&(!Number.isInteger(n)||!Object.hasOwn(moods,n)))throw Error('Unknown glass')
   active=null;locked=n;return context()}
 return {send,expire,override,reset,context,calm:()=>!active&&!locked&&base===2,betweenSets:()=>!active&&!locked&&(base===3||base===4)}
}
function mount(host,options={}){
 const base=options.base||'./art/', size=256, p=policy(options.rehearsal), mq=matchMedia('(prefers-reduced-motion: reduce)')
 const cv=document.createElement('canvas'), c=cv.getContext('2d',{alpha:true,willReadFrequently:true})
 cv.width=cv.height=size;cv.setAttribute('aria-hidden','true')
 cv.style.cssText='display:block;pointer-events:none;background:transparent'
 host.appendChild(cv)
 function resize(px){cv.style.width=cv.style.height=Math.max(1,px)+'px'}
 function surface(light){cv.style.borderRadius=light?'50%':'0';cv.style.boxShadow=light?'0 0 0 2px #15151b':'none'}
 resize(options.size||96);surface(options.light)
 const still={},images=new Map(),buf=c.createImageData(size,size)
 let busyUntil=0,playing=false,off=false,hidden=false,dead=false,seq=0,raf,timer,current=2,pending=null
 const quiet=()=>mq.matches||options.reduced||off||hidden||document.hidden
 const now=()=>performance.now()
 function load(file){return new Promise((ok,no)=>{const img=new Image()
   img.onload=()=>ok(img);img.onerror=()=>no(Error('Cannot load '+file));img.src=base+file+'.webp'})}
 function paint(img){c.clearRect(0,0,size,size);c.drawImage(img,0,0,size,size);options.frame?.()}
 const ready=Promise.all(Object.keys(moods).map(async n=>{
   const img=await load(n);if(dead)return
   const tmp=document.createElement('canvas');tmp.width=tmp.height=size
   const x=tmp.getContext('2d');x.drawImage(img,0,0,size,size)
   still[n]={img,pixels:x.getImageData(0,0,size,size).data}
   if(n==2&&!pending)paint(img)
 }))
 function sheet(name){
   if(!images.has(name)){
    while(images.size>=2)images.delete(images.keys().next().value)
    images.set(name,load(name).catch(()=>{images.delete(name);return null}))
   }
   return images.get(name)
 }
 function cancel(){seq++;cancelAnimationFrame(raf);clearTimeout(timer)}
 function run(state){
   if(!state||dead)return false
   cancel();pending=state
   const token=seq,from=current;current=state.mood
   const interrupted=playing&&!!still[from]&&!quiet()
   const recovery=interrupted?c.getImageData(0,0,size,size):null
   playing=false
   busyUntil=now()+(current===from?0:state.ms)+(state.clip?frames[state.clip]*1000/24:0)+180
   options.onState?.(state);options.onChange?.(current,state.clip)
   const motion=!quiet()&&state.clip?sheet(state.clip):null
   ready.then(()=>{
    if(dead||seq!==token)return
    const target=still[current], start=now(),ms=from===current?0:state.ms
    if(!still[from])return
    // A greeting can be requested before the first portrait finishes decoding.
    if(!c.getImageData(128,128,1,1).data[3]&&ms)paint(still[from].img)
    const src=c.getImageData(0,0,size,size).data,dst=target.pixels,out=buf.data
    function finish(){
     if(seq!==token)return
     paint(target.img)
     if(motion&&!quiet())motion.then(atlas=>{
       if(!atlas||seq!==token||quiet()||now()+frames[state.clip]*1000/24>state.until)return
       let last=-1,begin=now()
       function play(){
        const f=Math.floor((now()-begin)*24/1000)
        if(f>=frames[state.clip]){playing=false;return paint(target.img)}
        playing=true
        if(f!==last){
          c.clearRect(0,0,size,size)
          // The quiet clips use clear glass. Ease out of the current finish at the endpoints.
          const mix=state.ambient&&current!==2?Math.min(1,f/5,(frames[state.clip]-1-f)/5):1
          if(mix<1){c.globalAlpha=1-mix;c.drawImage(target.img,0,0);c.globalCompositeOperation='lighter'}
          c.globalAlpha=mix
          c.drawImage(atlas,(f%8)*size,Math.floor(f/8)*size,size,size,0,0,size,size)
          c.globalAlpha=1;c.globalCompositeOperation='source-over'
          last=f;options.frame?.(state.clip,f)
        }
        raf=requestAnimationFrame(play)
       }
       play()
     })
    }
    function transition(){
     let t=Math.min(1,(now()-start)/ms)
     if(t>=1)return finish()
     const pulse=4*t*(1-t)*(moods[current][2]-1)
     for(let k=0;k<wave.length;k++){
      let a=Math.min(1,Math.max(0,1.36*t-wave[k]));a=a*a*(3-2*a)
      const gain=1+pulse*heart[k],i=k*4
      for(let j=i;j<i+3;j++)out[j]=(src[j]+a*(dst[j]-src[j]))*gain
      out[i+3]=src[i+3]+a*(dst[i+3]-src[i+3])
     }
     c.putImageData(buf,0,0);options.frame?.();raf=requestAnimationFrame(transition)
    }
    if(recovery&&!quiet()){
     // Let a moving fin settle before the new material reaches the rim.
     const layer=document.createElement('canvas')
     layer.width=layer.height=size
     layer.getContext('2d').putImageData(recovery,0,0)
     const end=now()+120
     function settle(){
      const alpha=Math.max(0,Math.min(1,(end-now())/120))
      paint(still[from].img)
      c.globalAlpha=alpha;c.drawImage(layer,0,0);c.globalAlpha=1;options.frame?.()
      if(alpha>0){raf=requestAnimationFrame(settle);return}
      if(ms){src.set(still[from].pixels);transition()}else finish()
     }
     return settle()
    }
    if(!ms||quiet())paint(target.img)
    if(quiet())return
    if(ms)transition();else finish()
   }).catch(err=>options.onError?.(err))
   if(Number.isFinite(state.until))timer=setTimeout(()=>run(p.expire(Math.max(state.until,now()))),Math.max(0,state.until-now())+2)
   return true
 }
 function send(event,id){if(dead||off||hidden||document.hidden)return false
   run(p.expire(now()));return run(p.send(event,id,now()))}
 function sync(){if(document.hidden||hidden||off)run(p.override(null));else run(p.context())}
 function visibility(){if(document.hidden)sync();else run(p.context())}
 function preference(){run(p.override(null))}
 document.addEventListener('visibilitychange',visibility);mq.addEventListener('change',preference)
 function confirmedSet({id,record=false,milestone=false}={}){
   if(id==null||id==='')throw Error('Use a stable committed set ID')
   return send(milestone?'milestone':record?'record':'saved','set/'+id)
 }
 function idle(clip){
   if(!['Idle','Blink','Curious','Drowse','Paddle','DriftLeft','DriftRight','Peek'].includes(clip))return false
   if(quiet()||dead||(!p.calm()&&!p.betweenSets())||playing||now()<busyUntil)return false
   return run({...p.context(),ambient:true,clip})
 }
 return {ready,send,confirmedSet,idle,resize,surface,override:n=>run(p.override(n)),reset:()=>run(p.reset()),
  enable(v){off=!v;cv.hidden=off;cv.style.display=off?'none':'block';run(p.reset())},
  visible(v){hidden=!v;sync()},
  destroy(){dead=true;cancel();images.clear();cv.remove();document.removeEventListener('visibilitychange',visibility);mq.removeEventListener('change',preference)}}
}
// Delay varies with distance to the heart, keeping both outlines registered.
const wave=new Float32Array(65536),heart=new Float32Array(65536)
for(let k=0;k<wave.length;k++){
 const x=k%256-145,y=(k>>8)-167,r=Math.hypot(x,y)
 wave[k]=Math.min(.36,r*.00175);heart[k]=Math.exp(-Math.pow(r/25,4))
}
root.Fe={moods,cues,frames,mount,policy}
})(globalThis)
