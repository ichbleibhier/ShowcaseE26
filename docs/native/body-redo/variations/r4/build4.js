const fs=require('fs');const D=__dirname;const {fig,line,bars,fat,sets,days,wt}=require('./lib.js');
const css=`.n{font-family:'Inter Display';font-weight:700;letter-spacing:-.03em;line-height:1}.disp{font-family:'Inter Display';font-weight:700;letter-spacing:-.03em}
.q{font-size:13px;color:var(--dim)}.chev{color:var(--dim);font-size:26px;line-height:1;font-weight:300}
.tile{position:relative;border-radius:26px;background:#101012;box-shadow:inset 0 0 0 1px rgba(233,230,225,.14);padding:18px;height:158px;overflow:hidden}
.tile .a{font-family:'Inter Display';font-weight:700;font-size:28px;letter-spacing:-.025em;line-height:1.05;margin-top:10px}
.tile .s{font-size:14px;color:var(--dim);margin-top:6px}.tile .chev{position:absolute;right:16px;top:14px}
.scroll{overflow:visible}body{overflow:visible;height:auto}`;
const wrap=(t,body,extra='')=>`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=393"><title>${t}</title><link rel="stylesheet" href="../../../base.css"><link rel="stylesheet" href="../../v.css"><style>${css}${extra}</style></head><body>${body}</body></html>`;
const nav=`<div class="tabs" style="position:absolute"><b>today</b><b>history</b><b class="on">body</b><b>plan</b><b>research</b></div><div class="home" style="position:absolute"></div>`;
const R=140,cx=196.5,cy=190;
const SZ={s1:230,s2:215,s3:225,s4:215};
function hero(file){const size=SZ[file];
 const ticks=[...Array(60)].map((_,i)=>{const a=i/60*2*Math.PI-Math.PI/2,r1=150,r2=i%5?164:174,on=i<38;return `<line x1="${cx+r1*Math.cos(a)}" y1="${cy+r1*Math.sin(a)}" x2="${cx+r2*Math.cos(a)}" y2="${cy+r2*Math.sin(a)}" stroke="${on?'#F4F1EA':'rgba(233,230,225,.16)'}" stroke-width="${on?3:2.4}" stroke-linecap="round"/>`}).join('');
 return `<div style="position:relative;height:455px;margin:0 -20px"><svg width="393" height="455" viewBox="0 0 393 455" style="position:absolute;left:0;top:0">${ticks}</svg>
 <div style="position:absolute;left:${cx-135}px;top:${cy-135}px;width:270px;height:270px;border-radius:50%;background:radial-gradient(closest-side,rgba(233,230,225,.16),rgba(233,230,225,0))"></div>
 <img src="../obj/${file}.png" width="${size}" height="${size}" style="position:absolute;left:${cx-size/2}px;top:${cy-size/2}px;filter:drop-shadow(0 0 24px rgba(233,230,225,.22))">
 <div style="position:absolute;left:0;right:0;top:386px;text-align:center"><span class="n" style="font-size:56px">63%</span><div class="q" style="margin-top:6px;font-size:16px;color:var(--text)">recovered · take it easy today</div></div></div>`}
const head=`<div class="sb"><span>9:44</span><i></i></div>`;
const hd=`<div class="hd" style="margin-top:54px"><h1>body</h1><span>legs b next</span></div>`;
const btn=`<div class="btn" style="margin-top:32px">plan an easier workout</div>`;
['s1','s2','s3','s4'].forEach(k=>{fs.mkdirSync(D+'/'+k,{recursive:true});fs.writeFileSync(D+'/'+k+'/index.html',wrap('shape '+k,head+`<div class="scroll" style="position:absolute;top:0;left:0;right:0;padding:0 20px">${hd}${hero(k)}${btn}</div>`+nav))});
// tiles
const sp=(v,mn,mx,id)=>line(v,110,44,{id,min:mn,max:mx});
const W=wt.map(w=>w[1]);
const tile=(q,a,s,extra='')=>`<div class="tile"><div class="chev">›</div><div class="q">${q}</div><div class="a">${a}</div>${s?`<div class="s">${s}</div>`:''}${extra}</div>`;
const tired=tile('How tired am I?','Fresh','',`<div style="margin-top:8px;margin-left:-6px">${sp(fat,0,40,'a')}</div>`);
const train=tile('What should I train?','Front shoulders','');
const hard=tile('How hard have I trained?','Quite hard','81 sets so far');
const weight=tile('My weight','138.4 lb','steady',``);
const strip=`<div style="display:flex;align-items:center;justify-content:space-between;height:64px;border-radius:32px;background:#101012;box-shadow:inset 0 0 0 1px rgba(233,230,225,.14);padding:0 22px;margin-top:24px"><span class="q" style="font-size:15px">This week</span><span style="font-size:19px;font-weight:600">2 workouts</span><span class="chev">›</span></div>`;
const page=(t,inner)=>wrap(t,head+`<div class="scroll" style="position:relative;top:0;padding:0 20px 140px;min-height:852px">${hd}${hero('s1')}${btn}${inner}<div class="tabs" style="position:absolute;bottom:28px"><b>today</b><b>history</b><b class="on">body</b><b>plan</b><b>research</b></div><div class="home" style="position:absolute;bottom:8px"></div></div>`,`body{width:393px;height:auto;min-height:852px;overflow:visible}`);
const M={};
M[1]=page('M1',`${strip}<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:16px">${tired}${train}${hard}${weight}</div>`);
const wk=(q,a,s)=>`<div style="display:flex;align-items:center;justify-content:space-between;padding:18px 0;border-top:1px solid var(--line)"><div><div class="q">${q}</div><div class="disp" style="font-size:26px;margin-top:4px">${a}</div></div><div class="q" style="font-size:15px">${s}</div></div>`;
M[2]=page('M2',`<div class="tile" style="margin-top:24px;padding:20px 20px 4px;border-radius:30px;height:auto;overflow:visible"><div style="display:flex;justify-content:space-between"><div class="q" style="font-size:15px;color:var(--text)">This week</div><div class="chev">›</div></div>${wk('Workouts','2 done','of 6 in your plan')}${wk('How hard','Quite hard','')}${wk('How tired','Fresh','')}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:16px">${train}${weight}</div>`);
const rowq=(q,a)=>`<div style="display:flex;align-items:center;min-height:84px;border-top:1px solid var(--line)"><div style="flex:1"><div style="font-size:19px">${q}</div></div><div class="disp" style="font-size:20px;color:var(--text);margin-right:10px">${a}</div><div class="chev">›</div></div>`;
M[3]=page('M3',`<div style="margin-top:24px;border-bottom:1px solid var(--line)">${rowq('How tired am I?','Fresh')}${rowq('What should I train?','Front shoulders')}${rowq('How hard have I trained?','Quite hard')}${rowq('My weight','138.4 lb · steady')}${rowq('This week','2 workouts')}</div>`);
for(const n in M){fs.mkdirSync(D+'/m'+n,{recursive:true});fs.writeFileSync(D+'/m'+n+'/index.html',M[n])}
// one tapped sheet per version, plain and short
const sheet=(t,inner)=>wrap(t,head+`<div class="scrim" style="position:absolute;inset:0;background:rgba(0,0,0,.55)"></div><div class="sheet" style="top:96px;position:absolute"><div class="grab"></div>${inner}<div class="btn" style="position:absolute;left:20px;right:20px;bottom:40px">Got it</div></div>`);
const sh=(q,a,sent,chart)=>`<div class="q" style="font-size:15px">${q}</div><div class="disp" style="font-size:52px;line-height:1;margin-top:8px">${a}</div><p style="color:var(--dim);font-size:18px;margin:14px 0 26px">${sent}</p>${chart}`;
M.s1=sheet('M1 sheet',sh('How tired am I?','Fresh','Your body is rested. Tiredness stayed low all week.',line(fat,333,170,{id:'s1',min:0,max:40,labels:['wed','thu','fri','sat','sun','mon','tue']})));
M.s2=sheet('M2 sheet',sh('This week','2 workouts','You trained on Saturday and Monday.',bars(sets,333,170,days)+`<div class="q" style="margin-top:8px">sets per day</div>`));
M.s3=sheet('M3 sheet',sh('What should I train?','Front shoulders','They are the first thing to work on.',`<div style="display:flex;justify-content:center;gap:24px">${fig('front',150)}${fig('back',150)}</div>`));
for(const k of ['s1','s2','s3']){fs.mkdirSync(D+'/m'+k,{recursive:true});fs.writeFileSync(D+'/m'+k+'/index.html',M[k])}
