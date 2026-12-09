const fs=require('fs');const D=__dirname;const F=JSON.parse(fs.readFileSync(D+'/../figure.json'));
const S='../../../../../../assets/shapes/';
// REAL numbers (tools/body-redo/data.mjs on tests/fixtures/state-2026-11-17.json): tiredness, sets/day, sleep. bodyLog weights from the fixture.
const fat=[9,12,8,6,11,15,15], sets=[19,0,0,19,19,13,0], days=['w','t','f','s','s','m','t'];
const wt=[['sep 17',138],['sep 24',137.6],['oct 6',139.6],['oct 17',139.8]];
const WEAK=new Set(['delts_front','delts_side']);
function fig(view,w){const [x,y,vw,vh]=F.MM_VIEW[view].split(' ').map(Number);const P=l=>l.map(d=>`<path d="${d}"/>`).join('');
 const all=Object.values(F.MM_REGIONS).map(r=>r[view]||[]).flat().concat(F.MM_INERT[view]);
 let s=`<svg viewBox="${F.MM_VIEW[view]}" width="${w}" height="${Math.round(w*vh/vw)}"><defs><filter id="gl${view}"><feGaussianBlur stdDeviation="9"/></filter></defs><g fill="#1a1816" stroke="#1a1816" stroke-width="9" stroke-linejoin="round">${P(all)}</g><g fill="#2a2724" stroke="rgba(235,230,220,.22)" stroke-width="1.2">${P(F.MM_INERT[view])}</g>`;
 let glow='',body='';
 for(const[k,r]of Object.entries(F.MM_REGIONS)){const p=r[view]||[];if(!p.length||k==='tibialis')continue;const g=F.RG[k];const on=WEAK.has(g);const mid=['chest','quads','abs'].includes(g)||(['lats','upper_back','traps','hams','glutes'].includes(g));
  let inner=P(p);const c=F.MM_CLIP[k]&&F.MM_CLIP[k][view];
  if(c){const id='c'+k+view+w;inner=`<defs><clipPath id="${id}">${c.map(q=>`<rect x="${q[0]}" y="${q[1]}" width="${q[2]}" height="${q[3]}"/>`).join('')}</clipPath></defs><g clip-path="url(#${id})">${inner}</g>`}
  if(on)glow+=`<g fill="#f3efe6" opacity=".7">${inner}</g>`;
  body+=`<g fill="${on?'#f3efe6':mid?'#8d877e':'#3b3733'}" stroke="rgba(235,230,220,.32)" stroke-width="1.2" stroke-linejoin="round">${inner}</g>`}
 return s+`<g filter="url(#gl${view})">${glow}</g>`+body+'</svg>'}
// chart helpers
function line(vals,w,h,{min,max,id,labels}={}){const lo=min??Math.min(...vals),hi=max??Math.max(...vals);const pad=14;const X=i=>pad+i*(w-2*pad)/(vals.length-1),Y=v=>h-18-(v-lo)/(hi-lo||1)*(h-40);
 // smooth path
 const pts=vals.map((v,i)=>[X(i),Y(v)]);let d=`M${pts[0][0]} ${pts[0][1]}`;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],cx=(a[0]+b[0])/2;d+=` C${cx} ${a[1]} ${cx} ${b[1]} ${b[0]} ${b[1]}`}
 const last=pts[pts.length-1];
 return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="overflow:visible"><defs><linearGradient id="f${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9E6E1" stop-opacity=".30"/><stop offset="1" stop-color="#E9E6E1" stop-opacity="0"/></linearGradient><filter id="b${id}"><feGaussianBlur stdDeviation="5"/></filter></defs>
 ${[0,1,2].map(i=>`<line x1="0" x2="${w}" y1="${h-18-i*(h-40)/2}" y2="${h-18-i*(h-40)/2}" stroke="rgba(233,230,225,.08)"/>`).join('')}
 <path d="${d} L${last[0]} ${h-18} L${pts[0][0]} ${h-18}Z" fill="url(#f${id})"/>
 <path d="${d}" fill="none" stroke="#E9E6E1" stroke-width="6" opacity=".35" filter="url(#b${id})"/>
 <path d="${d}" fill="none" stroke="#F4F1EA" stroke-width="2.6" stroke-linecap="round"/>
 ${pts.slice(0,-1).map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="2.6" fill="#0a0a0a" stroke="#E9E6E1" stroke-width="1.4"/>`).join('')}
 <circle cx="${last[0]}" cy="${last[1]}" r="12" fill="#E9E6E1" opacity=".22"/><circle cx="${last[0]}" cy="${last[1]}" r="5.5" fill="#fff"/>
 ${labels?labels.map((t,i)=>`<text x="${X(i)}" y="${h-2}" text-anchor="middle" fill="#A9A9A9" font-size="11">${t}</text>`).join(''):''}</svg>`}
function bars(vals,w,h,labels){const n=vals.length,bw=26,gap=(w-n*bw)/(n-1),mx=Math.max(...vals);
 return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4F1EA"/><stop offset="1" stop-color="#8f8a82"/></linearGradient><linearGradient id="bh" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
 ${vals.map((v,i)=>{const x=i*(bw+gap),bh=Math.max(v/mx*(h-40),6),y=h-20-bh;const today=i===n-1;
 return v?`<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="13" fill="url(#bg)"/><rect x="${x+3}" y="${y+4}" width="7" height="${Math.max(bh-12,4)}" rx="3.5" fill="url(#bh)"/>`:`<rect x="${x}" y="${h-26}" width="${bw}" height="6" rx="3" fill="rgba(233,230,225,.14)"/>`}).join('')}
 ${labels.map((t,i)=>`<text x="${i*(bw+gap)+bw/2}" y="${h-3}" text-anchor="middle" fill="${i===n-1?'#E9E6E1':'#A9A9A9'}" font-size="11">${t}</text>`).join('')}</svg>`}
const img=(f,w,st)=>`<img class="shape" src="${S}${f}.webp" width="${w}" style="${st}">`;
// ---- hero options
const R=140,C=2*Math.PI*R;
const heroes={
a:`<div class="hero" style="height:420px">
 ${img('glass-torus-m',300,'left:46px;top:0;opacity:.2;filter:grayscale(1)')}
 <div style="position:absolute;left:46px;top:0;width:300px;height:300px;-webkit-mask:conic-gradient(from 0deg,#000 0 63%,transparent 63% 100%);mask:conic-gradient(from 0deg,#000 0 63%,transparent 63% 100%)">${img('glass-torus-m',300,'left:0;top:0;filter:drop-shadow(0 0 22px rgba(233,230,225,.25))')}</div>
 <div class="num" style="top:auto;bottom:6px"><div class="disp" style="font-size:60px;line-height:60px">63%</div></div></div>`,
b:`<div class="hero" style="height:420px">
 <svg width="393" height="380" viewBox="0 0 393 380" style="position:absolute;left:-20px;top:0"><defs><filter id="ga"><feGaussianBlur stdDeviation="7"/></filter><linearGradient id="arc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E9E6E1"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>
 <g transform="rotate(-90 196 190)"><circle cx="196" cy="190" r="${R+10}" fill="none" stroke="rgba(233,230,225,.1)" stroke-width="3"/>
 <circle cx="196" cy="190" r="${R+10}" fill="none" stroke="#E9E6E1" stroke-width="12" opacity=".5" filter="url(#ga)" stroke-linecap="round" stroke-dasharray="${(2*Math.PI*(R+10)*.63).toFixed(1)} 9999"/>
 <circle cx="196" cy="190" r="${R+10}" fill="none" stroke="url(#arc)" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(2*Math.PI*(R+10)*.63).toFixed(1)} 9999"/></g></svg>
 ${img('glass-star',250,'left:71px;top:65px')}${img('glass-capsule-xs',70,'left:6px;top:230px')}${img('glass-rbox-s',64,'right:4px;top:44px')}
 <div class="num" style="top:auto;bottom:6px"><div class="disp" style="font-size:60px;line-height:60px;color:#E9E6E1">63%</div></div></div>`,
c:`<div class="hero" style="height:420px">
 <svg width="393" height="380" viewBox="0 0 393 380" style="position:absolute;left:-20px;top:0">${[...Array(60)].map((_,i)=>{const a=i/60*2*Math.PI-Math.PI/2,r1=150,r2=i%5?164:174,on=i<38;const cx=196,cy=190;return `<line x1="${cx+r1*Math.cos(a)}" y1="${cy+r1*Math.sin(a)}" x2="${cx+r2*Math.cos(a)}" y2="${cy+r2*Math.sin(a)}" stroke="${on?'#F4F1EA':'rgba(233,230,225,.16)'}" stroke-width="${on?3:2.4}" stroke-linecap="round"/>`}).join('')}</svg>
 ${img('glass-jack',270,'left:61px;top:55px;filter:drop-shadow(0 0 28px rgba(233,230,225,.22))')}
 <div class="num" style="top:auto;bottom:6px"><div class="disp" style="font-size:60px;line-height:60px">63%</div></div></div>`};
const css=`.hero{position:relative}.num{position:absolute;left:0;right:0;top:130px;text-align:center}.sec{padding:30px 0 26px;border-top:1px solid var(--line)}.sec .n{font-family:'Inter Display';font-weight:700;font-size:52px;line-height:52px;letter-spacing:-.03em}.sec .u{font-size:16px;color:var(--dim);margin-left:4px;font-family:'Instrument Sans';letter-spacing:0;font-weight:400}.sec p{color:var(--dim);font-size:16px;margin:8px 0 18px;max-width:320px}.callout{position:absolute;font-size:12px;padding:4px 9px;border-radius:12px;background:#141416;box-shadow:inset 0 0 0 1px var(--line)}`;
function sections(){
 const sectionHead=k=>`<div class="k" style="margin-bottom:6px">${k}</div>`;
 return `
 <div class="sec">${sectionHead('load')}<div class="n">81<span class="u">sets this cycle</span></div><p>32 hard sets this week sit inside it. A full week of work, not too much.</p>${bars(sets,333,120,days)}</div>
 <div class="sec">${sectionHead('weak points')}<div class="n">7<span class="u">to look at</span></div><p>Side delts have stalled. Front delts first.</p>
  <div style="display:flex;justify-content:center;gap:22px;position:relative">${fig('front',150)}${fig('back',150)}</div>
  <div class="row"><span>side delts</span><span class="dim">stalled</span></div><div class="row"><span>front delts</span><span class="dim">first</span></div></div>
 <div class="sec">${sectionHead('body weight')}<div class="n">138.4<span class="u">lb, 7-day average</span></div><p>Steady. Four weigh-ins since september.</p>${line(wt.map(w=>w[1]),333,130,{id:'w',min:137,max:140.4,labels:wt.map(w=>w[0])})}</div>
 <div class="sec">${sectionHead('tiredness, last 7 days')}<div class="n">15<span class="u">out of 100, low is fresh</span></div><p>Tiredness stayed low all week.</p>${line(fat,333,120,{id:'t',min:0,max:40,labels:['wed','thu','fri','sat','sun','mon','tue']})}
  <div class="row" style="margin-top:18px"><span>sleep</span><span class="dim">5.8 h on nov 13, the one logged night</span></div></div>`}
function full(o){return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=393"><title>9${o} full</title><link rel="stylesheet" href="../../../base.css"><link rel="stylesheet" href="../../v.css"><style>html,body{height:auto}body{height:auto;min-height:852px;overflow:visible;padding-bottom:150px}.scroll{position:relative;top:54px;bottom:auto;overflow:visible;padding-bottom:0}.sb{position:absolute}.tabs{position:absolute}.home{position:absolute}${css}</style></head><body><div class="sb"><span>9:44</span><i></i></div><div class="scroll"><div class="hd"><h1>body</h1><span>go lighter today</span></div>${heroes[o]}<div style="text-align:center;margin:-6px 0 18px"><div class="disp" style="font-size:34px">go lighter today</div><div class="dim" style="margin-top:4px">5 of 6 workouts · legs b next</div></div><div class="btn">plan a lighter legs b</div>${sections()}</div><div class="tabs"><b>today</b><b>history</b><b class="on">body</b><b>plan</b><b>research</b></div><div class="home"></div></body></html>`}
const sheet=(k,inner)=>`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=393"><title>${k}</title><link rel="stylesheet" href="../../../../base.css"><link rel="stylesheet" href="../../../v.css"><style>${css}.sheet{top:60px;padding-top:12px}.sheet .sec{border:0}</style></head><body><div class="sb"><span>9:44</span><i></i></div><div class="scrim"></div><div class="sheet"><div class="grab"></div><h1 class="disp" style="font-size:30px;margin-bottom:6px">${k}</h1>${inner}</div></body></html>`;
for(const o of 'abc'){fs.mkdirSync(D+'/9'+o,{recursive:true});fs.writeFileSync(D+'/9'+o+'/full.html',full(o));
 fs.writeFileSync(D+'/9'+o+'/top.html',full(o))}
fs.mkdirSync(D+'/sheets',{recursive:true});
const mk=(f,k,inner)=>{fs.mkdirSync(D+'/sheets/'+f,{recursive:true});fs.writeFileSync(D+'/sheets/'+f+'/index.html',sheet(k,inner))};
mk('load','load',`<div class="sec"><div class="n">81<span class="u">sets this cycle</span></div><p>The whole cycle so far. 32 of them are hard sets from this week, so they are inside the 81, not on top of it.</p>${bars(sets,333,150,days)}<div class="row" style="margin-top:20px"><span>hard sets this week</span><b>32</b></div><div class="row"><span>workouts through the cycle</span><b>5 of 6</b></div><div class="row"><span>load this cycle</span><span class="dim">high</span></div></div>`);
mk('weak-points','weak points',`<div class="sec"><div class="n">7<span class="u">to look at</span></div><p>Where you are doing too little or too much, most urgent first.</p><div style="display:flex;justify-content:center;gap:22px">${fig('front',160)}${fig('back',160)}</div><div class="row" style="margin-top:14px"><span>side delts</span><span class="dim">stalled, change the stimulus</span></div><div class="row"><span>front delts</span><span class="dim">first</span></div></div>`);
mk('body-weight','body weight',`<div class="sec"><div class="n">138.4<span class="u">lb, 7-day average</span></div><p>Weigh-ins since september.</p>${line(wt.map(w=>w[1]),333,190,{id:'w2',min:137,max:140.4,labels:wt.map(w=>w[0])})}${wt.map(w=>`<div class="row"><span>${w[0]}</span><b>${w[1]}</b></div>`).join('')}</div>`);
