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
   for(const b of cards)for(const ratio of [.18,.79,.5]){
    const p={x:b.x+b.w*ratio,y:b.y-s*.16,s}
    if(p.x-s/2>b.x&&p.x+s/2<b.x+b.w&&cardAt(p).length===1)put(p.x,p.y,s,true)
   }
   // A partial silhouette can surface over the navigation rim even on a cardless Today page.
   const nav=document.querySelector('nav')?.getBoundingClientRect()
   if(nav&&nav.width>120&&nav.top<H){
     for(const ratio of [.19,.78]){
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
 function paint(){
   if(nest&&nest.isConnected&&show&&!dead&&!opts.blocked?.()&&source.firstChild){
     const c=nest.getContext('2d');c.clearRect(0,0,256,256);c.drawImage(source.firstChild,0,0)
     dock.style.visibility='hidden';host.disabled=true;return
   }
   if(!point||!show||dead||scrolling||document.body.classList.contains("intro-on")||!source.firstChild||opts.blocked?.()){
     dock.style.visibility='hidden';host.disabled=true;return
   }
   const s=point.s,x=point.x-s/2,y=point.y-s/2+drift
   dock.style.visibility='visible'
   dock.style.transform='translate3d('+x+'px,'+y+'px,0)'
   dock.style.width=dock.style.height=s+'px'
   ctx.clearRect(0,0,256,256);ctx.save()
   ctx.translate(128,128);ctx.rotate(bank);ctx.drawImage(source.firstChild,-128,-128)
   ctx.restore()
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
   if(!urgent&&mood===2)player.idle(dx>0?'DriftRight':'DriftLeft')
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
   if(mood===2){
    const names=['Blink','Curious','Idle','Paddle','Drowse','Blink'].filter(n=>n!==lastIdle)
    const n=names[Math.floor(Math.random()*names.length)]
    if(player.idle(n))lastIdle=n
   }
 }
 function onState(s){
   mood=s.mood
   if(s.ambient)return
   const priority=s.priority||0
   until=time()+s.ms+((Fe.frames[s.clip]||0)/24)*1000+700
   if(!dead&&show){
    collect()
    if(parking&&(priority>=2||!point||point.peek||!safe(point)||cardAt(point).length)){
      if(!point||point.peek||!safe(point)||cardAt(point).length||flight)go(parking,true)
    }
    paint()
   }
   schedule()
 }
 const player=Fe.mount(source,{...opts,frame:paint,onState})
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
 const events=[[app,'animationend',transition],[app,'transitionend',transition],[window,'resize',queue],[window,'scroll',scroll],[document,'focusin',focus],[document,'focusout',focus],[document,'visibilitychange',changed],[mq,'change',changed],[document,'pointerdown',schedule]]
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
  destroy(){dead=true;release();stop();clearTimeout(breathTimer);cancelAnimationFrame(breathFrame);clearTimeout(timer);clearTimeout(settle);clearTimeout(recheck);cancelAnimationFrame(redraw)
    for(const [el,n,f] of events)el.removeEventListener(n,f,true)
    observer.disconnect();clockRoot.disconnect();clockObserver.disconnect();ro.disconnect();player.destroy();cv.remove();host.disabled=true}
 }
}
