// Fe for Element 26. Fixed, viewport-relative, with one backing canvas and one visible canvas.
Fe.companion=function(host,opts){
 const dock=host.parentElement,source=document.createElement('div')
 const cv=document.createElement('canvas'),ctx=cv.getContext('2d',{willReadFrequently:true}),mq=matchMedia('(prefers-reduced-motion: reduce)')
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
 let regions=[],cards=[],touch=[],spots=[],point,flight,raf=0,timer,redraw=0,settle,peekTimer
 let lastAction=time(),lastIdle='',mood=2,show=true,dead=false,working=false,until=0,scrolling=false
 let drift=0,bank=0,parking=null,recheck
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
   const L=5,R=W-L,T=14,B=H-12
   room={L,R,T,B};regions=[];touch=[];cards=[];spots=[]
   function add(rect,pad=3,card=false,rad=0,hint=false,color=null,front=false){
    const {left:x,top:y,width:w,height:h}=rect
    if(!w||!h||x+w<L||x>R||y+h<0||y>H)return
    ;(card?cards:regions).push({x:x-pad,y:y-pad,w:w+2*pad,h:h+2*pad,r:rad,hint,color,front})
   }
   const controls='button,a[href],input,select,textarea,[role=button],[contenteditable=true],summary,video,canvas,img,svg,[data-fe-protect]'
   for(const el of document.querySelectorAll('nav,#restUI,#toast,.toast,[role=dialog]')){
      const b=el.getBoundingClientRect()
      if(b.width&&b.height&&getComputedStyle(el).visibility!=='hidden'&&getComputedStyle(el).opacity!=='0')add(b,3,false,parseFloat(getComputedStyle(el).borderTopLeftRadius)||0,false,null,true)
   }
   const range=document.createRange()
   const tree=document.createTreeWalker(app,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{
    acceptNode(n){
     if(n.nodeType===3)return n.data.trim()?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT
     if(n.matches('script,style,template,[hidden]'))return NodeFilter.FILTER_REJECT
     if(n.matches('.ed-plate,[aria-hidden=true].hero-media'))return NodeFilter.FILTER_REJECT
     // Only the header of an expanded lift card is a foreground surface.
     // Its body may be taller than the entire viewport.
     if(n.matches('.card.ex,.since-note')){
       const b=n.getBoundingClientRect()
       if(b.height>48)add({left:b.left,top:b.top,width:b.width,height:56},0,true)
     }
     if(n.matches(controls)){
       const b=n.getBoundingClientRect()
       // A full-width transparent hit area may have a small label. Protect its
       // visible children, and never make the companion clickable in that area.
       if(b.width>120&&n.matches('button,summary,[role=button]')&&
          !n.matches('[data-fe-protect]')&&n.textContent.trim()&&
          getComputedStyle(n).backgroundColor==='rgba(0, 0, 0, 0)'){
         touch.push({x:b.left,y:b.top,w:b.width,h:b.height})
         return NodeFilter.FILTER_SKIP
       }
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
    const hint=!!tree.currentNode.parentElement.closest('.ws-head .sub')
    const ink=getComputedStyle(tree.currentNode.parentElement).color
    for(const rect of range.getClientRects())add(rect,3,false,0,hint,ink)
   }
   // Also support designated visual occluders outside the scrolling feed.
   for(const el of document.querySelectorAll('[data-fe-foreground]'))add(el.getBoundingClientRect(),0,true,+el.dataset.feForeground||0)
   lighting(W,H)
   if(scrolling)return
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
 let tx=0,ty=0,gx=0,gy=0,lean=0,nod=0,gazeRAF=0,relax,last=0
 // Eyes lead. Commit to a flight only after a tap or a settled cursor.
 // Keep only the most recent viewport coordinate, never field contents.
 let interest=null,followTimer,nextTrip=0,performing=0
 function forget(){
   clearTimeout(followTimer);clearTimeout(relax)
   interest=null;tx=ty=0
 }
 function cancelAttention(){forget();look()}
 function aim(){
   if(!interest||!point)return
   const dx=interest.x-point.x,dy=interest.y-point.y,d=Math.max(70,Math.hypot(dx,dy))
   tx=dx/d;ty=dy/d;look()
 }
 function attend(e){
   if(mq.matches||!show||dead||!point||scrolling||document.hidden||opts.blocked?.()||host.contains(e.target))return
   const hover=e.type==='pointermove'
   if(hover&&(e.pointerType!=='mouse'||e.buttons))return
   const rect=e.type==='focusin'?e.target.getBoundingClientRect():null
   interest=rect?{x:rect.left+rect.width/2,y:rect.top+rect.height/2}:{x:e.clientX,y:e.clientY}
   aim()
   clearTimeout(relax);clearTimeout(followTimer)
   relax=setTimeout(()=>{forget();look()},4200)
   followTimer=setTimeout(approach,hover?610:240)
 }
 function approach(){
   if(!interest||!show||dead||scrolling||mq.matches||document.hidden||opts.blocked?.()||host.matches(':focus-visible'))return
   const wait=Math.max(nextTrip,performing)-time()
   if(wait>0||flight){
     if(wait<2300)followTimer=setTimeout(approach,Math.max(160,wait+10))
     return
   }
   refresh()
   if(!point||flight||nest||distance(point,interest)<108)return
   const goal=choose(false,interest)
   if(!goal)return
   lastAction=time()
   nextTrip=lastAction+(working?4300:2900)
   go(goal.p,false,goal.path)
 }
 function look(){
   if(gazeRAF||dead)return
   last=time()
   function step(t){
     gazeRAF=0
     if(mq.matches||!show||dead||document.hidden){gx=gy=lean=nod=0;return}
     const dt=Math.max(1,Math.min(60,t-last));last=t
     gx+=(tx-gx)*(1-Math.exp(-dt/85));gy+=(ty-gy)*(1-Math.exp(-dt/85))
     nod+=(gy-nod)*(1-Math.exp(-dt/165))
     lean+=(gx-lean)*(1-Math.exp(-dt/185))
     if(Math.max(Math.abs(tx-gx),Math.abs(ty-gy),Math.abs(tx-lean),Math.abs(ty-nod))>.007)gazeRAF=requestAnimationFrame(step)
     else{gx=lean=tx;gy=nod=ty}
     if(!flight)paint()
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
 // A low-resolution local light map. It contains the actual glass plate and
 // diffuse light from UI bounds, never strings, input contents or screenshots.
 const map=document.createElement('canvas'),soft=document.createElement('canvas')
 const env=map.getContext('2d'),blur=soft.getContext('2d',{willReadFrequently:true})
 let light=null,mw=0,mh=0,scale=0
 function lighting(W,H){
   scale=Math.min(.32,480/Math.max(W,H))
   const w=Math.ceil(W*scale),h=Math.ceil(H*scale)
   if(w!==mw||h!==mh){
     map.width=soft.width=mw=w;map.height=soft.height=mh=h
   }
   env.setTransform(scale,0,0,scale,0,0)
   env.fillStyle='#0b0b0c';env.fillRect(0,0,W,H)
   if(plateRect&&plate.complete&&plate.naturalWidth&&new URL(plate.src,location.href).origin===location.origin){
     const b=plateRect
     env.drawImage(plate,b.left,b.top,b.width,b.height)
   }
   for(const b of regions){
     // Large surfaces return a thin edge. Smaller lights follow the ink bounds.
     const large=b.w>100&&b.h>42
     env.fillStyle=b.color||'#ccc4b7'
     env.globalAlpha=b.hint ? .28 : large ? .45 : .69
     const height=b.color?Math.max(2,b.h*.56):large?3:Math.min(b.h*.5,10)
     const y=b.color||!large?b.y+(b.h-height)/2:b.y
     env.beginPath()
     env.ellipse(b.x+b.w/2,y+height/2,b.w*.46,height/2,0,0,Math.PI*2)
     env.fill()
   }
   env.globalAlpha=1
   blur.clearRect(0,0,mw,mh)
   blur.filter='blur(1.5px)'
   blur.drawImage(map,0,0)
   light=blur.getImageData(0,0,mw,mh).data
 }
 // Approximate the droplet normal from the current animated silhouette.
 // The distal reflection sweeps faster than the transmitted image underneath.
 function reflect(x,y,s){
   if(!light)return
   const pixels=ctx.getImageData(0,0,256,256),data=pixels.data
   let top=256,bottom=0,left=256,right=0
   for(let j=0;j<256;j++){
     let i=0,k=255
     const row=j*1024
     while(i<256&&data[row+4*i+3]<96)i++
     if(i===256)continue
     while(k>i&&data[row+4*k+3]<96)k--
     top=Math.min(top,j);bottom=j;left=Math.min(left,i);right=Math.max(right,k)
   }
   const cx=(left+right)*.5,cy=(top+bottom)*.5
   const rx=Math.max(1,cx-left),ry=Math.max(1,cy-top),unit=s/256
   const centerX=x+unit*cx,centerY=y+unit*cy
   for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
     const k=(j*256+i)*4
     if(!data[k+3])continue
     const u=(i-cx)/rx,v=(j-cy)/ry,r=Math.min(1,u*u+v*v)
     const cosine=Math.sqrt(1-r),fres=.04+.96*(1-cosine)**5
     const reach=(.46+1.34*r)*s+44
     const ax=Math.round((centerX+u*reach)*scale),ay=Math.round((centerY+v*reach)*scale)
     const offset=(ay*mw+ax)*4
     const mirror=ax>=0&&ax<mw&&ay>=0&&ay<mh
     const bx=Math.floor((centerX+(i-cx)*unit*(.54+.65*r))*scale)
     const by=Math.floor((centerY+(j-cy)*unit*(.54+.65*r))*scale)
     const through=(by*mw+bx)*4
     // Preserve the golden eyes and iron core even when a pose shifts them.
     const glass=Math.max(0,1-Math.max(0,data[k]-data[k+2])/34)
     const glint=mirror?glass*Math.min(.52,3.4*fres)*(.35+1.05*r):0
     const transmit=bx>=0&&bx<mw&&by>=0&&by<mh?glass*(.045+.105*r):0
     for(let c=0;c<3;c++){
       const gain=(glint?light[offset+c]*glint:0)+(transmit?light[through+c]*transmit:0)
       data[k+c]+=gain*(c===0 ? .94 : c===1 ? .97 : 1)*(1-data[k+c]/255)
     }
     // True alpha lets the browser composite the live app through the shell.
     data[k+3]*=1-glass*(.09+.23*r)*(1-fres)
   }
   ctx.putImageData(pixels,0,0)
 }
 // Orbit.webp is a grid of Cycles views of the rig rotated about its own
 // centre. Each row advances pitch 7 degrees, each column advances yaw 6.
 // Keep the authored poses when a cue is playing or the atlas is offline.
 const orbit=new Image()
 let orbitReady=false,orbitStart=0
 function loadOrbit(){
   if(mq.matches||orbit.src||dead)return
   orbit.onload=()=>{
     if(dead)return
     orbitReady=true;orbitStart=time();look()
   }
   orbit.src=(opts.base||'./art/')+'Orbit.webp'
 }
 const turn=document.createElement('canvas')
 turn.width=turn.height=256
 const tc=turn.getContext('2d')
 function orient(src){
   if(!orbitReady||mq.matches||clip||performing>time())return src
   const travel=flight?.steer||0
   const vx=lean*(1-travel)+Math.cos(flight?.axis||0)*travel
   const vy=nod*(1-travel)+Math.sin(flight?.axis||0)*travel
   const weight=Math.min(1,Math.hypot(vx,vy))
   if(weight<.008)return src
   // The neutral portrait already looks 26 degrees to camera right.
   const yaw=46*vx-24*weight
   const pitch=32*vy
   const col=12+yaw/6,row=5+pitch/7
   const a=Math.floor(col),b=Math.floor(row),u=col-a,v=row-b
   const amount=Math.min(1,weight*4,(time()-orbitStart)/240)
   tc.clearRect(0,0,256,256)
   tc.globalCompositeOperation='lighter'
   if(amount<1){tc.globalAlpha=1-amount;tc.drawImage(src,0,0)}
   for(let j=0;j<2;j++)for(let i=0;i<2;i++){
     const share=amount*(i?u:1-u)*(j?v:1-v)
     if(share<.001)continue
     tc.globalAlpha=share
     tc.drawImage(orbit,(a+i)*160,(b+j)*160,160,160,0,0,256,256)
   }
   tc.globalAlpha=1
   tc.globalCompositeOperation='source-over'
   return turn
 }
 function renderFrame(name,n){clip=name;frame=n;if(!flight)paint()}
 function paint(){
   if(nest&&nest.isConnected&&show&&!dead&&!opts.blocked?.()&&source.firstChild){
     const c=nest.getContext('2d');c.clearRect(0,0,256,256);c.drawImage(source.firstChild,0,0)
     dock.style.visibility='hidden';host.disabled=true;return
   }
   if(!point||!show||dead||document.body.classList.contains("intro-on")||!source.firstChild||opts.blocked?.()){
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
   const src=orbitReady?orient(source.firstChild):watching?eyes(source.firstChild):source.firstChild
   ctx.translate(128,128)
   if(dance){
     const glide=Math.max(0,1-frame/10)**3
     ctx.translate(64*glide-10*Math.sin(frame*Math.PI/16)*release,-58*glide)
     ctx.scale(1-.65*glide,1-.65*glide)
     ctx.rotate(-.36*glide)
   }
   if(flight){
     // Stretch along the velocity vector, preserving projected area.
     ctx.rotate(flight.axis)
     ctx.scale(flight.strain,1/flight.strain)
     ctx.rotate(-flight.axis)
   }
   if(watching)ctx.translate(lean*4,gy*3)
   else if(flight&&interest)ctx.rotate(lean*.07)
   ctx.rotate(bank+(watching?lean*.064:0));ctx.drawImage(src,-128,-128)
   ctx.restore()
   reflect(x,y,s)
   const p={x:point.x,y:point.y+drift,s}
   let clear=true
   ctx.save();ctx.scale(256/s,256/s);ctx.translate(-x,-y)
   ctx.globalCompositeOperation='destination-out'
   // Pass above flat labels. Only physical foreground surfaces hide the
   // silhouette. Never cut rectangular holes in the glass for text or icons.
   const passing=!!flight||scrolling
   let overlap=0
   for(const list of [regions,cards])for(const b of list){
     if(!intersects(p,b))continue
     clear=false
     if(passing&&list===regions&&!b.front){
       const dx=Math.max(0,b.x-p.x,p.x-b.x-b.w)
       const dy=Math.max(0,b.y-p.y,p.y-b.y-b.h)
       const near=Math.max(0,1-Math.hypot(dx,dy)/(s*.48))
       overlap=Math.max(overlap,near*(b.hint ? .35 : .57))
       continue
     }
     if(b.r&&ctx.roundRect){ctx.beginPath();ctx.roundRect(b.x,b.y,b.w,b.h,b.r);ctx.fill()}
     else ctx.fillRect(b.x,b.y,b.w,b.h)
   }
   ctx.restore()
   // The same depth signal drives perspective, cast shadow and light spill.
   const depth=flight?.depth||0
   cv.style.opacity=String(1-overlap)
   const lifted=Math.max(0,depth)
   const cast=3+lifted*11,blur=2+lifted*6
   cv.style.filter=clear||passing&&!point.peek?
     'drop-shadow(0 '+cast+'px '+blur+'px rgba(0,0,0,'+(.49-.23*lifted)+')) drop-shadow(0 1px 3px rgba(165,198,244,.13))':'none'
   // Light pools close to the glass and dissipates when Fe comes forward.
   // Keep the reflection within the available slot, clear of type and cards.
   const heat=[5,8,10,12].includes(mood)?1.45:1
   const falloff=(1-lifted)**3
   const spot=54+lean*9
   dock.style.background=clear&&!dance&&!clip&&!point.peek?
     'radial-gradient(ellipse 21% 5% at '+spot+'% 89%,rgba(255,172,92,'+(.18*heat*falloff)+'),transparent),'+
     'radial-gradient(ellipse 42% 8% at 50% 89%,rgba(151,183,244,'+(.15*falloff)+'),transparent)':'none'
   const interactive=clear&&!touch.some(b=>intersects(p,b))&&!flight&&!scrolling&&mood===2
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
   const radius=Math.min(166,d*.39)
   const lift=urgent?0:Math.min(1,d/215)
   let best
   for(const bend of [-radius,radius,-radius*.5,radius*.5,0]){
    const at=k=>{
      const arc=Math.sin(Math.PI*k)
      const offset=arc*(bend+Math.sin(2*Math.PI*k)*radius*.12)
      // Vary camera distance along the arc and recede as the landing approaches.
      const depth=lift*arc*(.68+.52*Math.cos(Math.PI*k))
      const size=(a.s+(b.s-a.s)*k)/(1-depth*.375)
      return {x:a.x+dx*k-offset*dy/d,y:a.y+dy*k+offset*dx/d,s:size,depth}
    }
    let cost=bend===0&&!urgent?1:0
    for(let j=1;j<14;j++){
      const p=at(j/14)
      if(!inside(p))cost+=100
      else if(!safe(p))cost+=safe({...p,s:p.s*.55}) ? .65 : 3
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
   const duration=urgent?Math.min(880,290+d*1.12):Math.min(3200,930+Math.sqrt(d)*54)
   if(!orbitReady&&!urgent&&[2,3,4].includes(mood)){
     player.idle(Math.abs(dx)<d*.25?'Paddle':dx>0?'DriftRight':'DriftLeft')
   }
   const run=flight={start:time(),to,axis:0,strain:1,steer:0,depth:0}
   function tick(t){
    if(flight!==run||dead)return
    const u=Math.max(0,Math.min(1,(t-run.start)/duration))
    // A small intake, a smooth glide and a slower release as the heart catches up.
    const k=u*u*u*(10-15*u+6*u*u)
    const w=Math.sin(Math.PI*u)
    point=at(k)
    const next=at(Math.min(1,k+.002)),prev=at(Math.max(0,k-.002))
    run.axis=Math.atan2(next.y-prev.y,next.x-prev.x)
    const speed=w*w*Math.min(1,d/220)
    run.depth=point.depth||0
    run.steer=urgent?0:Math.sin(Math.PI*Math.min(1,u*1.1))**2
    run.strain=1+.061*speed-.043*Math.sin(3*Math.PI*u)*w
    bank=Math.cos(run.axis)*(.145*speed+.085*Math.sin(2*Math.PI*u)*w)
    if(interest)aim()
    if(u<1)raf=requestAnimationFrame(tick)
    else{
     point=to;flight=null;bank=0;lastAction=time()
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
 function choose(peek,target=null){
   if(!point)return null
   const start=point
   const reach=Math.hypot(room.R-room.L,room.B-room.T)
   const desired=target?0:rng(.34,.84)*reach
   const pool=[]
   for(const p of spots){
     if(p.peek!==peek)continue
     const trip=distance(start,p)
     if(trip<76)continue
     const gap=target?distance(p,target):0
     if(target&&(gap<56||gap>distance(start,target)-34))continue
     const score=(target?Math.abs(gap-88):Math.abs(trip-desired))+
       (max-p.s)*1.65+(previous&&!target&&distance(previous,p)<75?94:0)+rng(0,target?8:75)
     pool.push({p,score})
   }
   pool.sort((a,b)=>a.score-b.score)
   let best
   for(const {p,score} of pool.slice(0,24)){
     const path=route(start,p,false)
     const cost=score+path.cost*3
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
   timer=setTimeout(ambient,rng(5600,9700))
 }
 function ambient(){
   schedule()
   if(!show||dead||mq.matches||working||flight||scrolling||time()<until||opts.blocked?.()||document.hidden||host.matches(':focus-visible'))return
   refresh()
   if(!point||flight||!parking)return
   if(point.peek){go(parking);return}
   if(time()-lastAction>12500&&!interest){
    const wantPeek=Math.random()<.47
    const target=choose(wantPeek)||choose(!wantPeek)
    if(target&&target.path.cost<43){lastAction=time();go(target.p,false,target.path);return}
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
    if(priority)performing=time()+Math.max(0,s.until-performance.now())
    else performing=0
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
   if(!scrolling){scrolling=true;forget();stop();look()}
   queue()
   clearTimeout(settle)
   settle=setTimeout(()=>{scrolling=false;refresh();schedule()},135)
 }
 function changed(){loadOrbit();forget();gx=gy=lean=nod=0;stop();refresh();schedule();breathe()}
 function transition(event){
   if(app.contains(event.target)&&(!event.animationName||event.elapsedTime<2))queue()
 }
 function focus(e){
   if(e.type==='focusin'&&e.target.matches(':focus-visible'))attend(e)
   clearTimeout(recheck);recheck=setTimeout(refresh,10)
 }
 const events=[[app,'load',queue],[document,'pointercancel',cancelAttention],[document,'pointerdown',attend],[document,'pointermove',attend],[app,'animationend',transition],[app,'transitionend',transition],[window,'resize',queue],[window,'scroll',scroll],[document,'focusin',focus],[document,'focusout',focus],[document,'visibilitychange',changed],[mq,'change',changed],[document,'pointerdown',schedule]]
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
 loadOrbit();refresh();schedule();breathe()
 return {...player,refresh,
  wander(peek=false){
    if(dead||working||!show||mq.matches||document.hidden||opts.blocked?.())return false
    refresh()
    const target=choose(peek)
    if(!target)return false
    go(target.p,false,target.path)
    schedule();return true
  },screen(active){const changed=working!==!!active;working=!!active;if(changed){schedule();breathe()}
    if(changed&&working&&(flight||point?.peek))go(parking,true)
    queue()},
  visible(v){if(v===show)return;show=v;if(!v)release();stop();player.visible(v);changed()},
  destroy(){dead=true;dock.style.background='';orbit.onload=null;forget();cancelAnimationFrame(gazeRAF);release();stop();clearTimeout(breathTimer);cancelAnimationFrame(breathFrame);clearTimeout(timer);clearTimeout(settle);clearTimeout(recheck);cancelAnimationFrame(redraw)
    for(const [el,n,f] of events)el.removeEventListener(n,f,true)
    observer.disconnect();clockRoot.disconnect();clockObserver.disconnect();ro.disconnect();player.destroy();cv.remove();host.disabled=true}
 }
}
