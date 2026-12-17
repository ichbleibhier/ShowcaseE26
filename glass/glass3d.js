/* GLASS3D — real-time glass shapes for Element 26.

   The app's heroes are pre-rendered clips with the word baked in: beautiful, but still. This
   draws the same family of objects LIVE, in one fragment shader, so they can do what a clip
   cannot:
     • bend the real word behind them — the background (the hero word, or anything drawn by
       `bg`) is a texture the glass refracts, entering and leaving the solid, so thick parts
       magnify and edges swim;
     • split light like a prism — red, green and blue leave the glass at slightly different
       angles (dispersion), so every edge carries the brand's rainbow;
     • turn under your finger — drag to spin with momentum, flick to send it, tap and it
       wobbles like set jelly, then it settles back into a slow idle turn.

   Shapes (signed distance fields, unit radius ≈ 1): jack (the Today X), star, torus, rbox,
   capsule, links, blob. Up to 3 per canvas.

   Cost control: only pixels inside a shape's bounding circle are ray-marched; the rest is one
   texture read. Device-pixel ratio capped (2 desktop / 1.5 touch) and lowered automatically if
   frames run slow. Stops when off screen or the page is hidden. Under prefers-reduced-motion
   it draws one still frame (and redraws only while you drag). No WebGL → returns null, and the
   caller keeps its existing still/clip. */
(function(){
const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
uniform vec2 uRes; uniform float uT; uniform sampler2D uBg; uniform int uN;
uniform vec4 uC[3];   // x, y (px, top-left origin), size (px), type
uniform mat3 uM[3];   // world -> object rotation
uniform vec4 uW[3];   // wobble amplitude, wobble phase, squash, unused
uniform float uPx;    // device px per css px
uniform float uTr;    // 1: transparent canvas, paint only the glass
/* THE LOOK (design/shapes/looks.html lets the owner pick one). The defaults are the app's
   current glass exactly; LOOKS below holds the alternatives. */
uniform vec4 uA;      // studio brightness, key-light gain, glazing bars (0..1), dispersion spread
uniform vec4 uB;      // rainbow-rim gain, fresnel base, reflection gain, studio seen through the glass
uniform vec4 uD;      // hot-spot gain, top-band gain, tint by thickness, frost
uniform vec3 uK;      // the tint colour
uniform float uO;     // 1: THE ORIGINAL X's shading (tools/glass/clear.py), below; the knobs above are then unused
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
float tor(vec3 p,float R,float r){return length(vec2(length(p.xy)-R,p.z))-r;}
int TY; float WA; float WP;
float shape(vec3 p){
  // jelly: a decaying standing wave over the surface after a tap
  float w = WA*sin(7.*p.x+WP)*sin(7.*p.y+WP*.8)*sin(7.*p.z+WP*1.2);
  float d;
  if(TY==0){ // the X: three thick arms with soft round tips, fused smoothly at the centre
    float L=.6,r=.27;
    d=cap(p,vec3(-L,0,0),vec3(L,0,0),r);
    d=smin(d,cap(p,vec3(0,-L,0),vec3(0,L,0),r),.18);
    d=smin(d,cap(p,vec3(0,0,-L*.85),vec3(0,0,L*.85),r*.96),.18);
  } else if(TY==1){ // star: six bulbous arms, a little depth
    d=1e5; float L=.66;
    for(int i=0;i<3;i++){ float a=float(i)*1.0472+.26; vec3 v=vec3(cos(a),sin(a),0.)*L;
      d=smin(d,cap(p,-v,v,.17),.16); d=smin(d,length(p-v)-.25,.12); d=smin(d,length(p+v)-.25,.12); }
    d=smin(d,length(p)-.3,.2);
  } else if(TY==2){ // torus, a fat ring
    d=tor(p,.6,.27);
  } else if(TY==3){ // rounded box
    vec3 q=abs(p)-vec3(.46); d=length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-.2;
  } else if(TY==4){ // capsule
    d=cap(p,vec3(-.52,0,0),vec3(.52,0,0),.36);
  } else if(TY==5){ // links: two rings through each other
    d=min(tor(p-vec3(-.3,0,0),.42,.13), tor((p-vec3(.3,0,0)).xzy,.42,.13));
  } else { // blob: four drops breathing into one
    float t=WP*.0+uT;
    d=length(p-vec3(sin(t*.7)*.32,cos(t*.6)*.22,0.))-.5;
    d=smin(d,length(p-vec3(-.45,.35+sin(t*.9)*.08,.1))-.3,.35);
    d=smin(d,length(p-vec3(.48,-.3,sin(t*.8)*.2))-.32,.35);
    d=smin(d,length(p-vec3(-.2,-.5,-.2))-.26,.35);
  }
  return d + w;
}
vec3 nrm(vec3 p){vec2 e=vec2(.0012,0.);return normalize(vec3(shape(p+e.xyy)-shape(p-e.xyy),shape(p+e.yxy)-shape(p-e.yxy),shape(p+e.yyx)-shape(p-e.yyx)));}
// the studio: two softboxes and a strip, a dark floor; what makes glass read as glass
float rect(vec3 d,vec3 c,vec3 u,vec3 v,vec2 s,float soft){vec3 n=normalize(c);float k=dot(d,n);if(k<=0.)return 0.;vec3 q=d/k-n;
  vec2 uv=vec2(dot(q,u),dot(q,v));vec2 a=abs(uv)-s;return (1.-smoothstep(0.,soft,max(a.x,a.y)))*k;}
vec3 env(vec3 d){
  vec3 c=mix(vec3(.05),vec3(.30,.30,.32),smoothstep(-.35,1.,d.y))*uA.x;                                  // a grey studio, as in the X's render
  c+=vec3(.5)*smoothstep(.1,0.,abs(d.y-.05))*smoothstep(-.2,.6,-d.z);                                // a horizon line behind
  float key=rect(d,vec3(-.5,.7,.7),vec3(.8,.6,0.),vec3(0.,0.,1.),vec2(.55,.7),.12);                  // big key: a window, top-left
  { vec3 n=normalize(vec3(-.5,.7,.7)); float k=max(dot(d,n),1e-3); vec3 q=d/k-n;
    vec2 g=abs(fract(vec2(dot(q,vec3(.8,.6,0.)),q.z)*2.2)-.5);                                       // its glazing bars
    key*=1.-.75*uA.z*(1.-smoothstep(.0,.04,min(g.x,g.y))); }
  c+=vec3(1.)*key*uA.y;
  c+=vec3(.95,.97,1.)*rect(d,vec3(-.95,.05,.3),vec3(0.,1.,0.),vec3(0.,0.,1.),vec2(1.2,.06),.05)*2.; // tall strip, left
  c+=vec3(.92,.96,1.)*rect(d,vec3(.95,.1,.35),vec3(0.,1.,0.),vec3(0.,0.,1.),vec2(1.2,.05),.05)*1.7; // tall strip, right
  c+=vec3(1.,.93,.85)*rect(d,vec3(-.2,-.25,1.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec2(.25,.05),.05)*1.;  // small front bar
  c+=vec3(.55,.62,.75)*smoothstep(.2,1.,-d.z)*.22;                                                   // back light: glass glows
  c+=vec3(.35,.4,.5)*smoothstep(.75,1.,-d.y)*.3;                                                     // floor bounce
  return c;}
vec3 film(float t){return .5+.5*cos(6.2832*(vec3(0.,.33,.67)+t));}
/* THE ORIGINAL X, PORTED. The pre-rendered heroes (Today's X and the rest) were drawn by
   tools/glass/clear.py: render_clear_hero() and clear_shade(), style A-bubble. These are
   those formulas, line for line and with the same numbers, so a live shape is shaded the
   way the X is: a dark studio seen in a Fresnel reflection (a smoky grey body), a pale
   rim light, a thin rainbow fringe at the very edge that turns with the angle, the bright
   crescent where light focuses through the glass, the window seen again off the inside of
   the back wall, tight glints, and a filmic roll-off. The Python works with y pointing
   down the page; fl() turns a direction into its axes, so every constant is copied as is. */
vec3 fl(vec3 v){return vec3(v.x,-v.y,v.z);}
float sgO(float x){return 1./(1.+exp(clamp(x,-60.,60.)));}
float lobeO(vec3 R,vec3 v,float w){return exp(-(1.-clamp(dot(R,normalize(v)),-1.,1.))/w);}
float rectO(vec3 R,vec3 c,vec3 e1,float a,float b,float soft,float bars){
  c=normalize(c); e1=normalize(e1-dot(e1,c)*c); vec3 e2=cross(c,e1);
  float u=dot(R,e1), v=dot(R,e2);
  float m=sgO((abs(u)-a)/soft)*sgO((abs(v)-b)/soft);
  if(bars>0.) m*=1.-.92*clamp(exp(-(u/bars)*(u/bars))+exp(-(v/bars)*(v/bars)),0.,1.);
  return dot(R,c)>0.?m:0.;}
vec3 envO(vec3 R){   // clear.py _env(): the paned window, the strips, a sky lobe, the bounce, a horizon
  float box=12.*rectO(R,vec3(-.5,-.68,.53),vec3(1.,0.,.4),.3,.18,.03,.022)+5.*lobeO(R,vec3(-.5,-.7,.5),.02);
  float strip=8.*rectO(R,vec3(.88,-.05,.47),vec3(0.,1.,0.),.32,.05,.02,0.)+3.*rectO(R,vec3(-.1,.8,.6),vec3(1.,0.,0.),.25,.04,.02,0.);
  float top=3.*lobeO(R,vec3(.05,-.98,.2),.05);
  float bounce=1.8*lobeO(R,vec3(.25,.88,.42),.14);
  float hz=exp(-(R.y/.35)*(R.y/.35));
  return box*vec3(1.,.98,.95)+strip*vec3(.85,.93,1.)+top*vec3(.8,.9,1.)+bounce*vec3(.92,.94,1.)+(.05+.08*hz)*vec3(.85,.9,1.);}
vec3 bg(vec2 frag){vec2 uv=frag/uRes;return texture2D(uBg,clamp(uv,0.,1.)).rgb;}
void main(){
  vec2 frag=vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y);  // top-left origin, device px
  vec3 col=uTr>.5?vec3(0.):bg(frag); float al=uTr>.5?0.:1.;
  for(int i=0;i<3;i++){
    if(i>=uN)break;
    vec4 C=uC[i]; vec2 c=C.xy*uPx; float S=C.z*uPx*.5;
    vec2 uv=(frag-c)/S; uv.y=-uv.y;
    float r2=dot(uv,uv);
    if(r2>1.7)continue;
    TY=int(C.w+.5); WA=uW[i].x; WP=uW[i].y;
    mat3 M=uM[i];
    /* the camera: 4 shape-radii away, or for the original X 1500 px away as clear.py's
       eye is (nearly straight on, so faces meet the studio at the angles they did there) */
    float cz=uO>.5?clamp(1500./C.z*2.,4.,24.):4.;
    vec3 ro=M*vec3(0.,0.,cz), rd=M*normalize(vec3(uv,-cz));
    float t=cz-1.6, md=1e5, mt=0.; bool hit=false;
    for(int k=0;k<72;k++){float d=shape(ro+rd*t); if(d<md){md=d;mt=t;} if(d<.0012){hit=true;break;} t+=d*.9; if(t>cz+1.6)break;}
    float pxw=2./S*1.2;                       // one device pixel in object units, for edge smoothing
    float a=hit?1.:1.-smoothstep(0.,pxw,md);
    if(a<=0.)continue;
    vec3 p=ro+rd*(hit?t:mt), n=nrm(p);
    vec3 MT=vec3(0.); // world-space versions for the background offset
    float cosi=clamp(dot(-rd,n),0.,1.);
    float fr=uB.y+(1.-uB.y)*pow(1.-cosi,4.);
    vec3 rfl=env(reflect(rd,n)*M)*uB.z;            // reflections in world (studio) space
    // into the glass, through it, out again
    vec3 ri=refract(rd,n,uO>.5?1./1.4:1./1.5);   // clear.py traces the inside at 1.4
    vec3 q=p-n*.004; float th=0.;
    for(int k=0;k<48;k++){float d=-shape(q+ri*th); if(d<.002)break; th+=max(d,.015); if(th>2.4)break;}
    vec3 pe=q+ri*th, ne=-nrm(pe);
    vec3 trans=vec3(0.);
    // dispersion: each colour leaves at its own angle
    for(int ch=0;ch<3;ch++){
      float ior=uO>.5?1.325+.025*float(ch):1.5-uA.w+uA.w*float(ch);     // red bends least, blue most (clear.py: 1.325, 1.35, 1.375)
      vec3 ro2=refract(ri,ne,ior);
      if(uO>.5&&dot(ro2,ro2)<.01) ro2=reflect(ri,ne);   // glass3d.py refract(): trapped light turns back off the wall and goes on
      vec3 b;
      if(dot(ro2,ro2)<.01&&uO<.5){ b=env(reflect(ri,ne)*M)*.85; }   // trapped inside: only the studio, never a far-off scrap of page (clear.py instead shows the page under where the ray meets the far wall: below)
      else{
        vec3 w=ro2*M; // to world
        vec2 off=clamp(w.xy*vec2(1.,-1.)*S*(.5+th*.45),-S*.8,S*.8);
        if(uO>.5){
          /* clear.py: each colour leaves the back wall and lands on the page, which lies
             2.2 tube-radii behind the shape's centre (glass3d.py Obj: z = 2.2 r; a box
             0.77 of its size). What it shows is measured from where the same ray would
             land with no glass in the way, so where the glass bends nothing, nothing
             moves: flat faces show the page straight through, as the X's render does. */
          float zP=TY==3?-1.02:TY==4?-.79:TY==1?-.37:TY==5?-.29:TY==6?-.9:-.59;
          vec3 pw=pe*M, rw=rd*M;
          vec3 ls=vec3(0.,0.,cz)+rw*((zP-cz)/rw.z);
          vec3 lr=w.z<-1e-3?pw+w*((zP-pw.z)/w.z):pw;   // trapped (or leaving upward): the page under the far wall, as transmission_points() does
          off=clamp((lr.xy-ls.xy)*vec2(1.,-1.)*S,-S*1.5,S*1.5);
        }
        vec3 seen=bg(frag+off);
        if(uD.w>0.){ seen=mix(seen,(bg(frag+off+vec2(S*.06,0.))+bg(frag+off-vec2(S*.06,0.))+bg(frag+off+vec2(0.,S*.06))+bg(frag+off-vec2(0.,S*.06)))*.25,uD.w)+vec3(.12)*uD.w; } // frosted
        if(uO>.5){ // clear.py blurs the page it refracts (gaussian, 1.4 px): the words through the glass are soft
          float bl=1.7*uPx;
          seen=seen*.4+(bg(frag+off+vec2(bl,0.))+bg(frag+off-vec2(bl,0.))+bg(frag+off+vec2(0.,bl))+bg(frag+off-vec2(0.,bl)))*.15;
        }
        b=uO>.5?seen:seen*.92+env(w)*uB.w;
      }
      trans[ch]=b[ch];
    }
    vec3 g;
    if(uO>.5){
      // clear_shade(d, n1, tint, 1, back_reflection(...)), A-bubble: sheen .15, rim .85 ^3, film 2.2, body film .1, crescent .7
      /* the box: its faces are flat, so the film's colour (set by the angle alone) would wash a
         whole face purple or olive. On the box the film lives where the glass curves, its
         rounded edges and corners, and the faces stay clear and smoky like the X's arms. */
      float ed=1.;
      if(TY==3){ vec3 v=max(abs(p)-.46,0.); ed=.12+.88*smoothstep(0.,.1,v.x+v.y+v.z-max(v.x,max(v.y,v.z))); }
      vec3 d=fl(rd*M), n1=fl(n*M), tint=vec3(.94,.97,1.);
      float ci=clamp(-dot(d,n1),0.,1.), fo=.04+.96*pow(1.-ci,5.);
      vec3 R=d+2.*ci*n1, T=refract(d,n1,1./1.45);
      float cau=.7*(4.2*lobeO(T,vec3(.45,.72,-.5),.035)+.9*lobeO(T,vec3(-.7,-.2,-.68),.025));
      vec3 fm=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+2.2*(1.-ci)+.1));
      vec3 c=envO(R)*fo*3.4*(.85+.15*fm)+cau*(1.-fo)*tint*.55;
      float rl=pow(1.-ci,3.)*(.5+1.2*lobeO(R,vec3(-.5,-.68,.53),.5))*.85;
      float lam=clamp(dot(n1,normalize(vec3(-.45,-.65,.62))),0.,1.);
      c+=.15*(.2*lobeO(R,vec3(-.45,-.6,.65),.38)+.07*lam)*tint+rl*(.75+.25*mix(vec3(1.),fm,ed))+ed*(pow(1.-ci,3.)*fm*.3*2.2+fm*.1*pow(1.-ci,1.3));
      vec3 hv=normalize(normalize(vec3(-.5,-.7,.5))-d);
      c+=vec3(pow(clamp(dot(n1,hv),0.,1.),500.)*2.2);
      vec3 di=fl(ri*M), n2=fl(ne*M);                          // the inside of the back wall (ne points in)
      float c2=clamp(-dot(di,n2),0.,1.);
      c+=(TY==3?.45:1.)*envO(di+2.*c2*n2)*(.04+.96*pow(1.-c2,5.))*3.6;   // the box's flat back wall mirrors the studio whole: kept faint
      c=1.-exp(-c*1.1);                                        // the filmic roll-off
      float bx=((1.-ci)-.62)/.13, band=exp(-bx*bx);            // the darker band inside the rim
      // render_clear_hero(): what is seen through it, thinly tinted, under the reflections
      g=trans*exp(-.03*th*.5)*tint*(1.-.05*band)*(1.-fo)+c;
    } else {
    trans*=mix(vec3(1.),uK,clamp(th*uD.z,0.,1.));   // a tint where it's thick
    g=mix(trans,rfl,fr);
    g+=film(fr*1.6+p.y*.25+uT*.03)*pow(1.-cosi,2.)*uB.x;          // the rainbow rim
    g+=vec3(1.)*pow(max(dot(reflect(rd,n)*M,normalize(vec3(-.4,.7,.6))),0.),120.)*uD.x; // hot spot
    g+=vec3(.9,.93,1.)*smoothstep(.55,.95,dot(reflect(rd,n)*M,normalize(vec3(-.3,.9,.3))))*uD.y; // broad top band
    }
    col=mix(col,g,a); al=max(al,a);
  }
  gl_FragColor=vec4(col,al);   // premultiplied: in transparent mode col already carries a
}`;
/* The looks. "studio" is the app's glass today (D-017 relight); the rest are candidates.
   a: studio, key, bars, dispersion · b: rim, fresnel, reflection, studio-through · d: hot spot,
   top band, tint depth, frost · k: tint colour */
const LOOKS = {
  studio:    {name:'Studio (current)',        a:[1, 3.2, 1, .07],   b:[.8, .07, 1.35, .8],  d:[1.6, .35, .6, 0],   k:[.86, .92, 1]},
  obsidian:  {name:'Smoked obsidian',         a:[.6, 4.2, 1, .08],  b:[.9, .1, 1.6, .35],   d:[2.2, .45, 1.4, 0],  k:[.42, .44, .5]},
  crystal:   {name:'Clear crystal',           a:[1.3, 2.6, 0, .05], b:[.45, .04, 1.1, 1.0], d:[1.4, .25, .3, 0],   k:[.97, .99, 1]},
  prism:     {name:'Prism (big rainbow split)', a:[1, 3, 1, .16],  b:[1.1, .06, 1.3, .8],  d:[1.6, .3, .5, 0],    k:[.9, .94, 1]},
  chrome:    {name:'Liquid chrome',           a:[1.2, 4, 1, .05],   b:[.5, .55, 1.7, .5],   d:[2.4, .6, .8, 0],    k:[.8, .82, .88]},
  pearl:     {name:'Iridescent pearl',        a:[1.1, 2.8, 0, .1],  b:[2.2, .12, 1.2, .9],  d:[1.2, .4, .5, 0],    k:[1, .95, .98]},
  frost:     {name:'Frosted glass',           a:[1.2, 2.4, 0, .04], b:[.5, .08, 1, 1.1],    d:[.8, .3, .4, .85],   k:[.95, .97, 1]},
  amber:     {name:'Warm amber',              a:[1, 3, 1, .07],     b:[.7, .07, 1.3, .8],   d:[1.6, .35, 1.1, 0],  k:[1, .78, .5]},
  ice:       {name:'Ice blue',                a:[1.1, 3, 1, .09],   b:[.9, .07, 1.3, .85],  d:[1.8, .4, 1.1, 0],   k:[.62, .82, 1]},
  /* xmatch IS the original X: o:1 switches to the ported clear.py shading (owner, 6 Dec: "the shading is off, the original X should be the shading for all shapes"). The other numbers are kept for the looks lab's sliders. */
  xmatch:    {name:'The original X',   a:[.45, 4.6, 1, .1],  b:[1.0, .12, 1.9, .12], d:[2.6, .65, 2.6, 0],  k:[.14, .14, .17], o:1},
  /* HISTORY'S GLASS (owner, 16 Dec: liked the prism split, "the shading isn't so clean").
     Prism clipped its highlight, and the dispersion then split that blown-out white into a
     red and yellow patch in the middle of the shape. Studio brightness down so the hot spot
     stops clipping, glazing bars off (they drew a window frame across the blob), and the
     split narrowed until only the rim carries colour. */
  /* HISTORY (owner, 17 Dec: "give me different options for shading it... that whole header
     feels empty and lifeless"). Steel has no colour at all: the life comes from broad white
     reflections rolling across the shape as it turns, not from a rainbow fringe. */
  steel:     {name:'Steel, reflections and no colour', a:[.8, 3.8, 0, .02], b:[.35, .5, 1.9, .45], d:[2.2, .5, .8, 0], k:[.62, .64, .68]},
  deepsplit: {name:'Deep glass, colour on the rim', a:[.55, 3.4, 0, .075], b:[.8, .08, 1.6, .45], d:[1.5, .4, 1.2, 0], k:[.44, .46, .52]},
  smoke:     {name:'Grey smoke (between 1 and 11)', a:[.7, 4, 1, .09], b:[.9, .1, 1.6, .4], d:[2, .5, 1.8, 0], k:[.4, .41, .45]},
  noir:      {name:'Noir, neon rim',          a:[.35, 2.2, 0, .12], b:[2.6, .05, 1.1, .2],  d:[1.2, .15, 1.8, 0],  k:[.3, .3, .36]}
};
const TYPES = {jack:0, star:1, torus:2, rbox:3, capsule:4, links:5, blob:6};
/* quaternion helpers */
const qmul = (a,b)=> [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1], a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0], a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3], a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qaxis = (x,y,z,ang)=>{ const l = Math.hypot(x,y,z) || 1, s = Math.sin(ang/2); return [x/l*s, y/l*s, z/l*s, Math.cos(ang/2)]; };
const qnorm = q=>{ const l = Math.hypot(...q); return q.map(v=> v/l); };
function qmat(q){ // object -> world, returned as world -> object (transpose) for the shader, column-major
  const [x,y,z,w] = q;
  const m = [1-2*(y*y+z*z), 2*(x*y+z*w), 2*(x*z-y*w),  2*(x*y-z*w), 1-2*(x*x+z*z), 2*(y*z+x*w),  2*(x*z+y*w), 2*(y*z-x*w), 1-2*(x*x+y*y)];
  return [m[0],m[3],m[6], m[1],m[4],m[7], m[2],m[5],m[8]];
}
function create(canvas, opts){
  const tr = !!opts.transparent;
  const gl = canvas.getContext('webgl', {alpha:tr, antialias:false, premultipliedAlpha:tr, preserveDrawingBuffer:false});
  if(!gl) return null;
  const sh = (type, src)=>{ const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n=> gl.getUniformLocation(pr, n);
  const u = {res:U('uRes'), t:U('uT'), bg:U('uBg'), n:U('uN'), c:U('uC'), m:U('uM'), w:U('uW'), px:U('uPx'), tr:U('uTr'), a:U('uA'), b:U('uB'), d:U('uD'), k:U('uK'), o:U('uO')};
  let look = LOOKS[opts.look] || (typeof opts.look === 'object' && opts.look) || LOOKS.studio;
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(u.bg, 0);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(pointer: coarse)').matches;
  let px = Math.min(touch ? 1.5 : 2, window.devicePixelRatio || 1);
  const bgc = document.createElement('canvas'), bctx = bgc.getContext('2d');
  /* each shape: position, size, its rotation, its spin, its jelly */
  let shapes = [];
  function setShapes(list){
    shapes = list.slice(0, 3).map(s=>({
      ...s, type: TYPES[s.type] ?? 0,
      q: qnorm(s.q || qmul(qaxis(1,0,0, s.tiltX ?? .5), qmul(qaxis(0,1,0, s.tiltY ?? -.6), qaxis(0,0,1, s.tiltZ || 0)))),
      idle: s.idle || [0, .25, 0], vel: [0,0,0], wob: 0, wph: 0
    }));
    frame(performance.now(), true);
  }
  function drawBg(){
    const w = canvas.width, h = canvas.height; bgc.width = w; bgc.height = h;
    bctx.setTransform(px, 0, 0, px, 0, 0);
    bctx.fillStyle = opts.ground || '#0A0A0A'; bctx.fillRect(0, 0, w, h);
    if(opts.bg) opts.bg(bctx, w/px, h/px);
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, bgc);
  }
  function size(){
    const r = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(r.width * px)); canvas.height = Math.max(1, Math.round(r.height * px));
    gl.viewport(0, 0, canvas.width, canvas.height); drawBg();
  }
  /* touch: drag spins the shape you grabbed; flick keeps it going; tap makes it wobble */
  let drag = null;
  const pick = (x, y)=> shapes.findIndex(s=> Math.hypot(x - s.x, y - s.y) < s.size * .42);
  /* The canvas can be pointer-transparent and listen on an element under it instead (the
     app's page), so taps on real controls are never taken by the glass. */
  const target = opts.pointerTarget || canvas;
  const SKIP = opts.skip || 'button,a,input,select,textarea,label,summary,[role=button],[contenteditable]';
  const down = e=>{
    if(e.button > 0 || (target !== canvas && e.target.closest && e.target.closest(SKIP))) return;
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, i = pick(x, y);
    if(i < 0) return;
    drag = {i, x, y, t: performance.now(), moved: 0, lx: x, ly: y, lt: performance.now()};
    try{ target.setPointerCapture(e.pointerId); }catch(err){} shapes[i].vel = [0,0,0];
  };
  target.addEventListener('pointerdown', down);
  const move = e=>{
    if(!drag) return;
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, s = shapes[drag.i];
    const dx = x - drag.lx, dy = y - drag.ly, now = performance.now(), dt = Math.max(8, now - drag.lt) / 1000;
    drag.moved += Math.hypot(dx, dy);
    const k = 2.6 / s.size;                     // a drag across the shape turns it about a radian and a half
    const rot = qaxis(dy, dx, 0, Math.hypot(dx, dy) * k);
    if(Math.hypot(dx, dy) > 0) s.q = qnorm(qmul(rot, s.q));
    s.vel = [dy * k / dt, dx * k / dt, 0];
    drag.lx = x; drag.ly = y; drag.lt = now;
    if(reduce) frame(now, true);
  };
  target.addEventListener('pointermove', move);
  const up = e=>{
    if(!drag) return; const s = shapes[drag.i];
    if(drag.moved < 6){ s.wob = 1; s.vel = [0,0,0]; }      // a tap: wobble
    if(performance.now() - drag.lt > 80) s.vel = [0,0,0];   // held still before letting go: no flick
    drag = null;
  };
  target.addEventListener('pointerup', up); target.addEventListener('pointercancel', up);
  /* the loop */
  let raf = 0, last = performance.now(), t0 = last, visible = true;
  /* HOW HARD IT MAY WORK. The frame interval is the honest measure of what a device can
     afford (the draw call returns before the GPU has done anything). Averaged over a
     few dozen frames, a device that cannot keep about 36 fps steps down: fewer pixels
     first, then every second and third frame, and finally no idle turning at all — the
     shape is then still until touched, and touching it still turns it. */
  let avg = 16, seen = 0, skip = 0, tick = 0, calm = false;
  function degrade(){
    if(px > 1){ px = Math.max(1, px - .25); size(); }
    else if(skip < 2) skip++;
    else calm = true;
    avg = 16; seen = 0;
  }
  function frame(now, once){
    const paused = !once && opts.paused && opts.paused();
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if(!once && !paused && opts.adapt !== false){
      avg = avg * .9 + dt * 1000 * .1; seen++;
      if(seen > 40 && avg > 28 * (skip + 1)) degrade();
    }
    const still = reduce || calm;
    for(const s of shapes){
      if(!drag || shapes[drag.i] !== s){
        const sp = Math.hypot(...s.vel);
        if(sp > .001){ s.q = qnorm(qmul(qaxis(s.vel[0], s.vel[1], s.vel[2], sp * dt), s.q)); s.vel = s.vel.map(v=> v * Math.pow(.18, dt)); }
        if(!still){ const ia = Math.hypot(...s.idle); s.q = qnorm(qmul(qaxis(...s.idle, ia * dt), s.q)); }
      }
      s.wob *= Math.pow(.06, dt); s.wph += dt * 22;
    }
    const moving = drag || shapes.some(s=> s.wob > .01 || Math.hypot(...s.vel) > .001);
    const draw = once || (!paused && (tick++ % (skip + 1) === 0) && (!calm || moving));
    if(draw){
      gl.uniform1f(u.tr, tr ? 1 : 0); gl.uniform2f(u.res, canvas.width, canvas.height); gl.uniform1f(u.t, (now - t0) / 1000); gl.uniform1f(u.px, px);
      gl.uniform1i(u.n, shapes.length);
      gl.uniform4fv(u.a, look.a); gl.uniform4fv(u.b, look.b); gl.uniform4fv(u.d, look.d); gl.uniform3fv(u.k, look.k); gl.uniform1f(u.o, look.o || 0);
      const C = new Float32Array(12), M = new Float32Array(27), W = new Float32Array(12);
      shapes.forEach((s, i)=>{ C.set([s.x, s.y, s.size, s.type], i*4); M.set(qmat(s.q), i*9); W.set([s.wob * .045, s.wph, 0, 0], i*4); });
      gl.uniform4fv(u.c, C); gl.uniformMatrix3fv(u.m, false, M); gl.uniform4fv(u.w, W);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if(!once && !reduce && visible) raf = requestAnimationFrame(frame);
    else if(!once && reduce && drag) raf = requestAnimationFrame(frame);
  }
  const io = new IntersectionObserver(es=>{ visible = es[0].isIntersecting && !document.hidden;
    cancelAnimationFrame(raf); if(visible){ last = performance.now(); raf = requestAnimationFrame(frame); } });
  io.observe(canvas);
  const vis = ()=>{ visible = !document.hidden; cancelAnimationFrame(raf); if(visible){ last = performance.now(); raf = requestAnimationFrame(frame); } };
  document.addEventListener('visibilitychange', vis);
  const ro = new ResizeObserver(()=>{ size(); frame(performance.now(), true); }); ro.observe(canvas);
  size(); setShapes(opts.shapes || []);
  if(reduce) frame(performance.now(), true); else raf = requestAnimationFrame(frame);
  return {
    setShapes, redrawBackground(){ drawBg(); frame(performance.now(), true); },
    setLook(l){ look = LOOKS[l] || (typeof l === 'object' && l) || LOOKS.studio; frame(performance.now(), true); },
    destroy(){ cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', vis);
      target.removeEventListener('pointerdown', down); target.removeEventListener('pointermove', move); target.removeEventListener('pointerup', up); target.removeEventListener('pointercancel', up);
      const lose = gl.getExtension('WEBGL_lose_context'); if(lose) lose.loseContext(); },
    get shapes(){ return shapes; },
    get pixelRatio(){ return px; },
    get load(){ return {px, skip, calm, avg: Math.round(avg)}; }
  };
}
window.Glass3D = {create, TYPES: Object.keys(TYPES), LOOKS};
})();
