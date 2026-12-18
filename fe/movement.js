// Fe for Element 26. Fixed, viewport-relative, with one backing canvas and one visible canvas.
Fe.companion=function(host,opts){
 const dock=host.parentElement,source=document.createElement('div')
 const cv=document.createElement('canvas'),ctx=cv.getContext('2d'),mq=matchMedia('(prefers-reduced-motion: reduce)')
 cv.width=cv.height=256;cv.setAttribute('aria-hidden','true');host.append(cv)
 const time=()=>performance.now(),rng=(a,b)=>a+(b-a)*Math.random()
 const app=document.getElementById('app'),max=opts.size||64
 let nest=null,needed=false
 function release(){
   if(nest){nest.remove();nest=null}
 }
 // Use the available flex slack in the timer. Never compress a label or a button.
 function restSlot(){
   const btn=document.querySelector('#restUI.rest-mini .rest-expand')
   if(!btn||!show||!needed||opts.blocked?.()){release();return}
   const label=btn.querySelector('.rest-stack')
   if(!label)return release()
   if(nest&&nest.previousElementSibling!==btn)release()
   const gap=btn.getBoundingClientRect().right-label.getBoundingClientRect().right
   if(nest&&gap<7)return release()
   if(!nest&&gap>=58){
     nest=document.createElement('canvas');nest.width=nest.height=256
     nest.setAttribute('aria-hidden','true')
     nest.style.cssText='width:44px;height:44px;pointer-events:none;flex:none'
     btn.after(nest)
     if(btn.getBoundingClientRect().right-label.getBoundingClientRect().right<7)release()
   }
 }
 let regions=[],cards=[],spots=[],point,flight,raf=0,timer,redraw=0,settle,peekTimer
 let lastAction=time(),lastIdle='',mood=2,show=true,dead=false,working=false,until=0,scrolling=false
 let drift=0,bank=0,ambientCount=0,parking=null,recheck
 let room=null,previous=null,breathTimer=0,breathFrame=0
 const resting=()=>!dead&&show&&!working&&!scrolling&&!document.hidden&&!mq.matches&&!opts.blocked?.()&&!host.matches(':focus-visible')
 const center=p=>({x:p.x,y:p.y,s:p.s})
 function inside(p){
   return p.x-p.s/2>=room.L&&p.x+p.s/2<=room.R&&p.y-p.s/2>=room.T&&p.y+p.s/2<=room.B
 }
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const intersects=(p,b)=>p.x+p.s/2>b.x&&p.y+p.s/2>b.y&&p.x-p.s/2<b.x+b.w&&p.y-p.s/2<b.y+b.h
 const safe=p=>!regions.some(b=>intersects(p,b))
 const cardAt=p=>cards.filter(b=>intersects(p,b))
 function collect(){
   plate=app.querySelector('img.ed-plate')
   plateRect=plate?.getBoundingClientRect()
   const W=document.documentElement.clientWidth,H=innerHeight
   const L=Math.max(5,(W-600)/2+5),R=W-L,T=14,B=H-12
   room={L,R,T,B};regions=[];cards=[];spots=[]
   function add(rect,pad=3,card=false,rad=0){
    const {left:x,top:y,width:w,height:h}=rect
    if(!w||!h||x+w<L||x>R||y+h<0||y>H)return
    ;(card?cards:regions).push({x:x-pad,y:y-pad,w:w+2*pad,h:h+2*pad,r:rad})
   }
   const controls='button,a[href],input,select,textarea,[role=button],[contenteditable=true],summary,video,canvas,img,svg,[data-fe-protect]'
   for(const el of document.querySelectorAll('nav,#restUI,#toast,.toast,[role=dialog]')){
      const b=el.getBoundingClientRect()
      if(b.width&&b.height&&getComputedStyle(el).visibility!=='hidden'&&getComputedStyle(el).opacity!=='0')add(b,5)
   }
   const range=document.createRange()
   const tree=document.createTreeWalker(app,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{
    acceptNode(n){
     if(n.nodeType===3)return n.data.trim()?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT
     if(n.matches('script,style,template,[hidden]'))return NodeFilter.FILTER_REJECT
     if(n.matches('.ed-plate,[aria-hidden=true].hero-media'))return NodeFilter.FILTER_REJECT
     // Only the header of an expanded lift card is a foreground surface.
     // Its body may be taller than the entire viewport.
     if(n.matches('.card.ex,.wl-list,.ws-head,.since-note')){
       const b=n.getBoundingClientRect()
       if(b.height>48)add({left:b.left,top:b.top,width:b.width,height:56},0,true)
     }
     if(n.matches(controls)){
       const b=n.getBoundingClientRect()
       if(b.height>0&&b.width>0&&getComputedStyle(n).visibility!=='hidden')add(b,4)
       return NodeFilter.FILTER_REJECT
     }
     if(n.matches('.card:not(.ex),[data-fe-card],.panel,.ed-card,.set-row,.plate-line,.ex-head,.rest-mini')){
       const b=n.getBoundingClientRect()
       if(b.height>24&&b.height<H*.85)add(b,0,true,parseFloat(getComputedStyle(n).borderTopLeftRadius)||0)
     }
     return NodeFilter.FILTER_SKIP
    }
   })
   while(tree.nextNode()){
    range.selectNodeContents(tree.currentNode)
    for(const rect of range.getClientRects())add(rect)
   }
   // Also support designated visual occluders outside the scrolling feed.
   for(const el of document.querySelectorAll('[data-fe-foreground]'))add(el.getBoundingClientRect(),0,true,+el.dataset.feForeground||0)
   const yTarget=Math.max(90,Math.min(H*(working ? .54 : .60),H-165))
   function put(x,y,s,peek=false){
     const p={x,y,s,peek}
     if(x<L+s/2||x>R-s/2||y<T+s/2||y>B-s/2||!safe(p))return
     if(!peek&&cardAt(p).length)return
     // Prefer a clear margin in the same area as the user’s work.
     const near=regions.some(b=>intersects({...p,s:s+18},b))?30:0
     p.rank=Math.abs(y-yTarget)*.55+Math.abs(x-(L+(R-L)*.68))*.26+(max-s)*5+near
     spots.push(p)
   }
   for(const s of [max,52,44]){
     if(s>max)continue
     for(let y=T+s/2;y<=B-s/2;y+=12)
       for(let x=L+s/2;x<=R-s/2;x+=16)put(x,y,s)
     if(spots.length>8)break
   }
   spots.sort((a,b)=>a.rank-b.rank)
   const s=Math.min(60,max)
   // Only the exposed area must be clear. The lower third is under the card.
   for(const b of cards)for(const ratio of [.18,.79,.5,.35,.65]){
     for(const size of [s,48,40]){
       const p={x:b.x+b.w*ratio,y:b.y-size*.16,s:size,peek:true}
       const cap={...p,y:b.y-size*.33-2.1,s:size*.66-4}
       if(inside(p)&&p.x-size/2>b.x&&p.x+size/2<b.x+b.w&&cardAt(p).length===1&&safe(cap)){
          spots.push(p);break
       }
     }
   }
   // The navigation rim is another foreground edge.
   const nav=document.querySelector('nav')?.getBoundingClientRect()
   if(nav&&nav.width>120&&nav.top<H){
     for(const ratio of [.19,.78,.35,.5,.65]){
       const p={x:nav.left+nav.width*ratio,y:nav.top-.23*s,s,peek:true}
       const cap={...p,y:p.y-s*.2,s:s*.60}
       if(safe(cap)&&!cardAt(cap).length&&p.y>s/2&&p.y+s/2<H)spots.push(p)
     }
   }
   const home=spots.find(p=>!p.peek)
   // If the entire viewport is controls, leave them accessible.
   parking=home||null;needed=!home;restSlot()

   if(!point)point=parking
 }
 // The entrance uses the largest clear space available, then shrinks to the normal cell.
 let clip=null,frame=0,plate=null,plateRect=null
 let tx=0,ty=0,gx=0,gy=0,lean=0,gazeRAF=0,relax,last=0
 function attend(e){
   if(mq.matches||!show||dead||!point||scrolling||document.hidden||opts.blocked?.())return
   if(e.type==='pointermove'&&e.pointerType!=='mouse')return
   const dx=e.clientX-point.x,dy=e.clientY-point.y,d=Math.max(95,Math.hypot(dx,dy))
   tx=dx/d;ty=dy/d
   clearTimeout(relax)
   relax=setTimeout(()=>{tx=ty=0;look()},1650)
   look()
 }
 function look(){
   if(gazeRAF||dead)return
   last=time()
   function step(t){
     gazeRAF=0
     if(mq.matches||!show||dead||document.hidden){gx=gy=lean=0;return}
     const dt=Math.max(1,Math.min(60,t-last));last=t
     gx+=(tx-gx)*(1-Math.exp(-dt/85));gy+=(ty-gy)*(1-Math.exp(-dt/85))
     lean+=(gx-lean)*(1-Math.exp(-dt/185))
     if(Math.max(Math.abs(tx-gx),Math.abs(ty-gy),Math.abs(tx-lean))>.007)gazeRAF=requestAnimationFrame(step)
     else{gx=lean=tx;gy=ty}
     paint()
   }
   gazeRAF=requestAnimationFrame(step)
 }
 // Move the eye field within the glass. Keep the outside of the patch registered.
 // During authored gestures the Blender rig owns both eyes.
 const patch=ctx.createImageData(128,84)
 function eyes(src){
   const data=src.getContext('2d').getImageData(78,49,128,84).data
   for(let j=0;j<84;j++)for(let i=0;i<128;i++){
     const r=((i-64)/63)**2+((j-42)/41)**2
     const u=Math.min(1,Math.max(0,(1-r)*1.55)),w=u*u*(3-2*u)
     const x=i-10*gx*w,y=j-7*gy*w,a=x|0,b=y|0,h=x-a,v=y-b
     for(let c=0;c<4;c++){
       const k=4*(128*b+a)+c
       patch.data[4*(128*j+i)+c]=w?
        (1-v)*((1-h)*data[k]+h*data[k+4])+v*((1-h)*data[k+512]+h*data[k+516]):data[k]
     }
   }
   faceCtx.clearRect(0,0,256,256)
   faceCtx.drawImage(src,0,0)
   faceCtx.putImageData(patch,78,49)
   return face
 }
 const face=document.createElement('canvas');face.width=face.height=256
 const faceCtx=face.getContext('2d')
 // Sample only the decorative local plate. No screen capture, text or workout data.
 function reflect(x,y,s){
   const b=plateRect
   if(!b||!plate.complete||!plate.naturalWidth||x+s<b.left||x>b.right||y+s<b.top||y>b.bottom)return
   ctx.save();ctx.globalCompositeOperation='source-atop'
   const sx=plate.naturalWidth/b.width,sy=plate.naturalHeight/b.height
   for(let i=0;i<256;i+=4){
     const u=(i-128)/128
     ctx.globalAlpha=.035+.24*u*u
     ctx.drawImage(plate,(x+s*(.5+.3*u+.36*u**3))*sx,(y+s*(.09+.15*u*u))*sy,
       s*sx*(.3+1.08*u*u)/32,s*sy*.79,i,0,4,256)
   }
   ctx.restore()
 }
 function renderFrame(name,n){clip=name;frame=n;paint()}
 function paint(){
   if(nest&&nest.isConnected&&show&&!dead&&!opts.blocked?.()&&source.firstChild){
     const c=nest.getContext('2d');c.clearRect(0,0,256,256);c.drawImage(source.firstChild,0,0)
     dock.style.visibility='hidden';host.disabled=true;return
   }
   if(!point||!show||dead||scrolling||document.body.classList.contains("intro-on")||!source.firstChild||opts.blocked?.()){
     dock.style.visibility='hidden';host.disabled=true;return
   }
   const dance=clip==='Dance'&&!mq.matches
   let size=point.s
   if(dance){
     for(const s of [112,96,80]){
       const slot={...point,s}
       if(inside(slot)&&safe(slot)&&!cardAt(slot).length){size=s;break}
     }
   }
   const release=dance?Math.min(1,(63-frame)/10):0
   const s=point.s+(size-point.s)*release*release*(3-2*release)
   const x=point.x-s/2,y=point.y-s/2+drift
   dock.style.visibility='visible'
   dock.style.transform='translate3d('+x+'px,'+y+'px,0)'
   dock.style.width=dock.style.height=s+'px'
   ctx.clearRect(0,0,256,256);ctx.save()
   const watching=!clip&&!mq.matches&&(gx||gy||lean)
   const src=watching?eyes(source.firstChild):source.firstChild
   ctx.translate(128,128)
   if(dance){
     const glide=Math.max(0,1-frame/10)**3
     ctx.translate(64*glide-10*Math.sin(frame*Math.PI/16)*release,-58*glide)
     ctx.scale(1-.65*glide,1-.65*glide)
     ctx.rotate(-.36*glide)
   }
   if(watching)ctx.translate(lean*6,gy*5)
   ctx.rotate(bank+(watching?lean*.115:0));ctx.drawImage(src,-128,-128)
   ctx.restore()
   reflect(x,y,s)
   const p={x:point.x,y:point.y+drift,s}
   let clear=true
   ctx.save();ctx.scale(256/s,256/s);ctx.translate(-x,-y)
   ctx.globalCompositeOperation='destination-out'
   for(const list of [regions,cards])for(const b of list){
     if(!intersects(p,b))continue
     clear=false
     if(b.r&&ctx.roundRect){ctx.beginPath();ctx.roundRect(b.x,b.y,b.w,b.h,b.r);ctx.fill()}
     else ctx.clearRect(b.x,b.y,b.w,b.h)
   }
   ctx.restore()
   const interactive=clear&&!flight&&!scrolling&&mood===2
   host.disabled=!interactive
   host.style.pointerEvents=interactive?'auto':'none'
 }
 function stop(){
   cancelAnimationFrame(raf);clearTimeout(peekTimer);flight=null;bank=0
 }
 // Use the actual on-screen route, including the bend, to score obstruction.
 // Round cards can hide Fe briefly. A route through a field of controls is costly.
 function route(a,b,urgent){
   const dx=b.x-a.x,dy=b.y-a.y,d=Math.max(1,Math.hypot(dx,dy))
   const radius=Math.min(86,d*.32)
   let best
   for(const bend of [-radius,radius,-radius*.5,radius*.5,0]){
    const at=k=>{
      const offset=Math.sin(Math.PI*k)*bend
      return {x:a.x+dx*k-offset*dy/d,y:a.y+dy*k+offset*dx/d,s:a.s+(b.s-a.s)*k}
    }
    let cost=bend===0&&!urgent?1:0
    for(let j=1;j<14;j++){
      const p=at(j/14)
      if(!inside(p))cost+=100
      else if(!safe(p))cost+=4
      else if(cards.some(c=>intersects(p,c)))cost+=.65
    }
    if(!best||cost<best.cost)best={at,cost,dx,dy,d}
   }
   return best
 }
 function go(to,urgent=false,path=null){
   if(!to)return
   const a=point&&center(point)
   stop()
   if(!a||mq.matches||distance(a,to)<9||scrolling||!inside(a)){
    point=to;paint();return
   }
   const course=path||route(a,to,urgent)
   const {dx,d,at}=course
   previous=a
   const duration=urgent?Math.min(880,290+d*1.12):Math.max(1840,Math.min(2750,1420+d*2.15))
   if(!urgent&&[2,3,4].includes(mood))player.idle(dx>0?'DriftRight':'DriftLeft')
   const run=flight={start:time(),to}
   function tick(t){
    if(flight!==run||dead)return
    const u=Math.max(0,Math.min(1,(t-run.start)/duration))
    // A small intake, a smooth glide and a slower release as the heart catches up.
    const k=u*u*u*(10-15*u+6*u*u)
    const w=Math.sin(Math.PI*u)
    point=at(k)
    bank=(dx/d)*w*w*(.062+.044*Math.sin(2*Math.PI*u))
    if(u<1)raf=requestAnimationFrame(tick)
    else{
     point=to;flight=null;bank=0
     if(to.peek)peekTimer=setTimeout(()=>{
       if(!resting()||flight||point!==to)return
       player.idle('Peek')
       peekTimer=setTimeout(()=>{
         if(point!==to||flight||!resting())return
         collect()
         go(previous&&inside(previous)&&safe(previous)&&!cardAt(previous).length?previous:parking)
       },2600)
     },Math.max(320,2220-duration))
    }
    paint()
   }
   raf=requestAnimationFrame(tick)
 }
 function choose(peek){
   if(!point)return null
   const limit=Math.min(560,Math.hypot(room.R-room.L,room.B-room.T)*.78)
   const pool=spots.filter(p=>p.peek===peek&&distance(point,p)>75&&distance(point,p)<limit)
   let best
   // Evaluate a bounded sample instead of pathfinding on every animation frame.
   for(let i=0;i<Math.min(18,pool.length);i++){
     const p=pool[Math.floor((i+Math.random())*pool.length/Math.min(18,pool.length))]
     const path=route(point,p,false)
     const cost=path.cost+Math.abs(path.d-223)*.018+(previous&&distance(previous,p)<60?4:0)+rng(0,2)
     if(!best||cost<best.cost)best={p,path,cost}
   }
   return best
 }
 function breathe(){
   clearTimeout(breathTimer);cancelAnimationFrame(breathFrame)
   drift=0
   if(dead||!show||mq.matches||document.hidden||working)return
   breathTimer=setTimeout(()=>{
    if(!resting()||flight||!point||time()<until||point.peek||nest){breathe();return}
    const started=time(),span=rng(3400,4900),rise=rng(2.2,4.4)
    let last=-Infinity
    function lift(t){
      if(!resting()||flight||time()<until){drift=0;paint();breathe();return}
      const u=Math.min(1,(t-started)/span)
      if(t-last>=32||u>=1){
        last=t
        const delta=-rise*Math.sin(Math.PI*u)**2*(1+.15*Math.sin(2*Math.PI*u))
        drift=safe({...point,y:point.y+delta})?delta:0
        paint()
      }
      if(u<1)breathFrame=requestAnimationFrame(lift);else breathe()
    }
    breathFrame=requestAnimationFrame(lift)
   },rng(1200,3200))
 }
 function refresh(){
   if(dead||!show)return
   collect()
   const target=flight?.to||point
   if(!scrolling&&parking&&(!target||(!target.peek&&!safe(target))||!inside(target)||(target.peek&&!spots.some(p=>p.peek&&distance(p,target)<6))||(!target.peek&&cardAt(target).length)))go(parking,true)
   paint()
 }
 function schedule(){
   clearTimeout(timer)
   if(dead||!show||mq.matches||document.hidden||working)return
   timer=setTimeout(ambient,rng(7500,14500))
 }
 function ambient(){
   schedule()
   if(!show||dead||mq.matches||working||flight||scrolling||time()<until||opts.blocked?.()||document.hidden||host.matches(':focus-visible'))return
   refresh()
   if(!point||flight||!parking)return
   ambientCount++
   if(point.peek){go(parking);return}
   if(time()-lastAction>21500&&ambientCount%2===0){
    const wantPeek=Math.random()<.47
    const target=choose(wantPeek)||choose(!wantPeek)
    if(target&&target.path.cost<40){lastAction=time();go(target.p,false,target.path);return}
   }
   if([2,3,4].includes(mood)){
    const names=['Blink','Curious','Idle','Paddle','Drowse','Blink'].filter(n=>n!==lastIdle)
    const n=names[Math.floor(Math.random()*names.length)]
    if(player.idle(n))lastIdle=n
   }
 }
 function onState(s){
   mood=s.mood
   clip=null
   if(s.ambient)return
   const priority=s.priority||0
   until=time()+s.ms+((Fe.frames[s.clip]||0)/24)*1000+700
   if(!dead&&show){
    collect()
    if(s.clip==='Dance'&&!mq.matches){
      stop()
      for(const size of [112,96,80,max]){
        const stage=spots.find(p=>{
          const slot={...p,s:size}
          return !p.peek&&inside(slot)&&safe(slot)&&!cardAt(slot).length
        })
        if(stage){point=stage;break}
      }
    }
    if(parking&&(priority>=2||!point||point.peek||!safe(point)||cardAt(point).length)){
      if(!point||point.peek||!safe(point)||cardAt(point).length||flight)go(parking,true)
    }
    paint()
   }
   schedule()
 }
 const player=Fe.mount(source,{...opts,frame:renderFrame,onState})
 function queue(){if(!redraw)redraw=requestAnimationFrame(()=>{redraw=0;refresh()})}
 function scroll(){
   if(dead||!show)return
   if(!scrolling){scrolling=true;stop();dock.style.visibility='hidden'}
   clearTimeout(settle)
   settle=setTimeout(()=>{scrolling=false;refresh();schedule()},135)
 }
 function changed(){stop();refresh();schedule();breathe()}
 function transition(event){
   if(app.contains(event.target)&&(!event.animationName||event.elapsedTime<2))queue()
 }
 function focus(){clearTimeout(recheck);recheck=setTimeout(changed,10)}
 const events=[[document,'pointerdown',attend],[document,'pointermove',attend],[app,'animationend',transition],[app,'transitionend',transition],[window,'resize',queue],[window,'scroll',scroll],[document,'focusin',focus],[document,'focusout',focus],[document,'visibilitychange',changed],[mq,'change',changed],[document,'pointerdown',schedule]]
 for(const [el,n,f] of events)el.addEventListener(n,f,true)
 const ro=new ResizeObserver(queue);ro.observe(app)
 const observer=new MutationObserver(queue)
 observer.observe(document.body,{attributes:true,attributeFilter:['class'],childList:true})
 observer.observe(app,{childList:true})
 const clockObserver=new MutationObserver(queue)
 function watchClock(){
   clockObserver.disconnect()
   const clock=document.getElementById('restUI')
   if(clock)clockObserver.observe(clock,{childList:true,attributes:true,attributeFilter:['class']})
 }
 watchClock()
 const clockRoot=new MutationObserver(watchClock);clockRoot.observe(document.body,{childList:true})
 const modal=document.getElementById('modalBg');if(modal)observer.observe(modal,{attributes:true,attributeFilter:['class']})
 refresh();schedule();breathe()
 return {...player,refresh,
  wander(peek=false){
    if(dead||working||!show||mq.matches||document.hidden||opts.blocked?.())return false
    refresh()
    const target=choose(peek)
    if(!target)return false
    go(target.p,false,target.path)
    schedule();return true
  },screen(active){const changed=working!==!!active;working=!!active;if(changed){schedule();breathe()}
    if(working&&(flight||point?.peek))go(parking,true)
    queue()},
  visible(v){if(v===show)return;show=v;if(!v)release();stop();player.visible(v);changed()},
  destroy(){dead=true;clearTimeout(relax);cancelAnimationFrame(gazeRAF);release();stop();clearTimeout(breathTimer);cancelAnimationFrame(breathFrame);clearTimeout(timer);clearTimeout(settle);clearTimeout(recheck);cancelAnimationFrame(redraw)
    for(const [el,n,f] of events)el.removeEventListener(n,f,true)
    observer.disconnect();clockRoot.disconnect();clockObserver.disconnect();ro.disconnect();player.destroy();cv.remove();host.disabled=true}
 }
}
