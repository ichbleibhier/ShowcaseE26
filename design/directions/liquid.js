/* LIQUID — an original, procedural glass sculpture (WebGL, one fragment shader).

   A ray-marched metaball: one central mass and a ring of droplets, smooth-unioned so they
   neck and merge like liquid. It is DATA-DRIVEN, not decoration: each droplet is a day of
   the cycle; days already trained have merged into the mass, today's is the one leaving it,
   the rest wait in orbit. Shading is dark-glass: environment reflection, a fake refraction
   of the same environment, Fresnel rim and a thin-film iridescent edge — the same family as
   Element 26's rendered glass, made live.

   Cost: one full-screen triangle, 56 march steps, at most 10 blobs, rendered at device pixel
   ratio capped at 2 and only while on screen. Stops on prefers-reduced-motion (one still
   frame). Falls back to nothing (transparent) where WebGL is missing. */
(function(){
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 R;uniform float T;uniform vec4 B[10];uniform int N;uniform float K;
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float map(vec3 p){float d=1e5;for(int i=0;i<10;i++){if(i>=N)break;vec4 b=B[i];d=smin(d,length(p-b.xyz)-b.w,K);}return d;}
vec3 nrm(vec3 p){vec2 e=vec2(.0015,0.);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
vec3 env(vec3 d){
  float up=d.y*.5+.5;
  vec3 c=mix(vec3(.015),vec3(.10,.10,.11),pow(up,1.6));
  c+=vec3(1.)*pow(max(dot(d,normalize(vec3(-.5,.8,.6))),0.),22.)*1.6;   // key softbox
  c+=vec3(.9,.95,1.)*pow(max(dot(d,normalize(vec3(.8,.25,.4))),0.),40.)*.9; // rim strip
  c+=vec3(.6)*smoothstep(.96,1.,abs(d.x))*.25;
  return c;}
vec3 film(float t){return .5+.5*cos(6.2831*(vec3(.0,.33,.67)+t*1.3+.15));}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;
  vec3 ro=vec3(0.,0.,3.4),rd=normalize(vec3(uv,-1.75));
  float t=0.;bool hit=false;
  for(int i=0;i<56;i++){float d=map(ro+rd*t);if(d<.0015){hit=true;break;}t+=d;if(t>7.)break;}
  if(!hit){gl_FragColor=vec4(0.);return;}
  vec3 p=ro+rd*t,n=nrm(p);
  float fr=pow(1.-max(dot(-rd,n),0.),2.6);
  vec3 refl=env(reflect(rd,n));
  vec3 refr=env(refract(rd,n,.72))*.55;
  vec3 col=mix(refr,refl,.35+.65*fr)*1.25;
  col+=film(fr+p.y*.2)*fr*.55;                          // thin-film edge
  col+=pow(max(dot(reflect(rd,n),normalize(vec3(-.4,.7,.6))),0.),90.)*1.2; // hot spec
  float a=clamp(.5+fr*.8,0.,1.);
  gl_FragColor=vec4(col*a,a);
}`;
  function make(canvas, opts){
    const gl = canvas.getContext('webgl', {premultipliedAlpha:true, alpha:true, antialias:true});
    if(!gl) return null;
    const sh = (type, src)=>{ const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = n=> gl.getUniformLocation(pr, n);
    const uR = U('R'), uT = U('T'), uB = U('B'), uN = U('N'), uK = U('K');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = ()=>{ canvas.width = canvas.clientWidth * dpr; canvas.height = canvas.clientHeight * dpr; gl.viewport(0, 0, canvas.width, canvas.height); };
    size();
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, t0 = performance.now();
    function frame(now){
      const t = (now - t0) / 1000;
      const blobs = opts.blobs(t);
      const arr = new Float32Array(40); blobs.slice(0,10).forEach((b,i)=> arr.set(b, i*4));
      gl.uniform2f(uR, canvas.width, canvas.height); gl.uniform1f(uT, t);
      gl.uniform4fv(uB, arr); gl.uniform1i(uN, Math.min(10, blobs.length)); gl.uniform1f(uK, opts.k || .32);
      gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if(!reduce && !opts.still) raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return {stop(){ cancelAnimationFrame(raf); }};
  }
  /* The cycle as liquid: `days` = [{done, now}], in order. */
  function cycleBlobs(days){
    return t=>{
      const out = [[Math.sin(t*.5)*.03, Math.cos(t*.4)*.03, 0, .62]];
      const n = days.length;
      days.forEach((d, i)=>{
        const a = i / n * 6.2831 + t * .12 - 1.2;
        const r = d.done ? .55 : d.now ? .98 + Math.sin(t*1.3)*.06 : 1.22;
        const s = d.now ? .27 : d.done ? .2 : .14;
        out.push([Math.cos(a)*r, Math.sin(a)*r*.62 + Math.sin(t*.9+i)*.04, Math.sin(a)*.35, s]);
      });
      return out.slice(0, 10);
    };
  }
  window.Liquid = {make, cycleBlobs};
})();
