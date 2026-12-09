const fs=require('fs');const D=__dirname;const F=JSON.parse(fs.readFileSync(D+'/../figure.json'));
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

module.exports={fig,line,bars,fat,sets,days,wt};
