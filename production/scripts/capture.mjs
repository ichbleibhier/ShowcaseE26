// Development-only capture from the pinned ad kit. Ordinary builds use bundled PNGs.
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {createReadStream,mkdirSync,mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..','..');
const out=process.argv[3] || join(root,'production','assets','screens');
mkdirSync(out,{recursive:true});
const profile=mkdtempSync(join(tmpdir(),'e26-capture-'));
const server=createServer((req,res)=>{
 const id=new URL(req.url,'http://localhost').pathname.slice(1);
 if(!/^\d\d-[a-z0-9]+$/.test(id)){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type','text/html; charset=utf-8');
 res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' data: blob:; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; media-src data: blob:; worker-src blob:; connect-src data: blob:");
 createReadStream(join(root,'ad-kit','screens',id,'index.html')).on('error',()=>res.end()).pipe(res);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const child=spawn(process.argv[2] || 'chromium',['--headless','--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--no-first-run','--remote-debugging-pipe','--user-data-dir='+profile],{stdio:['ignore','ignore','inherit','pipe','pipe']});
await new Promise(r=>child.once('spawn',r));
let buffer='',seq=0;
const calls=new Map();
child.stdio[4].on('data',chunk=>{
 buffer+=chunk;
 let pos;
 while((pos=buffer.indexOf('\0'))>=0){
  const message=JSON.parse(buffer.slice(0,pos));buffer=buffer.slice(pos+1);
  const wait=calls.get(message.id);
  if(wait){calls.delete(message.id);clearTimeout(wait.timer);message.error?wait.reject(message.error):wait.resolve(message.result);}
 }
});
function call(method,params={},sessionId){
 return new Promise((resolve,reject)=>{
  const id=++seq;
  const timer=setTimeout(()=>{calls.delete(id);reject(Error(method+' timed out'));},30000);
  calls.set(id,{resolve,reject,timer});
  child.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');
 });
}
const {targetId}=await call('Target.createTarget',{url:'about:blank'});
const {sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
const send=(method,params)=>call(method,params,sessionId);
const evaluate=async expression=>{
 const result=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
 if(result.exceptionDetails)throw Error(result.result.description);
 return result.result.value;
};
const records={};
async function capture(name,screen,t,change,describe){
 await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/'+screen+'?t='+t});
 for(let i=0;i<180;i++){
  await new Promise(r=>setTimeout(r,200));
  if(await evaluate("document.documentElement?.getAttribute('data-adkit-ready')==='1'"))break;
  if(i===179)throw Error('Ad kit page not ready: '+screen);
 }
 records[name]=await evaluate(`(async()=>{
 const q=s=>document.querySelector(s);
 const box=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
 const glyph=e=>{const range=document.createRange();range.selectNodeContents(e);const r=range.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
 ${change}
 await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 return ${describe};
 })()`);
 const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true});
 writeFileSync(join(out,name+'.png'),Buffer.from(data,'base64'));
 console.log(name,JSON.stringify(records[name]).slice(0,500));
 writeFileSync(join(out,'source.json'),JSON.stringify(records,null,2));
}
try{
 await send('Page.enable');
 await send('Emulation.setDeviceMetricsOverride',{width:393,height:852,deviceScaleFactor:4,mobile:true});
 await capture('hero','01-today',3,'','{crop:[0,0,393,852]}');
 await capture('volume-b','04-volume',4,`
 q('#modal h3 .pv-sq').remove();
 for(const n of [...document.body.children])if(n.classList.contains('pv-sq')&&n.style.position==='fixed'&&n.textContent.trim()==='Ch')n.remove();
 for(const n of q('#modal .pf-scale').children){
  if(n.textContent.trim()==='16')n.style.transform='translateX(-480%)';
  if(n.textContent.trim()==='17 NOW')n.style.fontSize='15px';
 }
 const p=q('#modal .sub');const parts=p.textContent.match(/^[\\s\\S]*?it recovers[.]/);
 if(parts)p.textContent=parts[0];
 `,`{crop:[0,96,393,275],key:[glyph(q('#modal h3')),box(q('.pf-big')),glyph(q('.pf-scale .at-end')),glyph([...q('.pf-scale').children].find(e=>e.textContent.includes('MINIMUM')))],focus:glyph(q('.pf-scale .at-end')),secondary:[glyph(q('#modal .sub'))],black:[60,179]}`);
 for(let i=0;i<4;i++)await capture('sets-'+i,'02-workout',5.6,`
 for(let j=0;j<3;j++)S.active.entries[0].sets[j].done=j<${i};
 render();window.scrollTo(0,420);
 `,`(()=>{const a=box(q('[data-e="0"][data-s="0"][data-f="weight"]'));const z=box(q('[data-e="0"][data-s="2"][data-f="done"]'));return {crop:[27,a[1]-29,366,z[3]+1],key:[[35,a[1]-25,358,z[3]]],focus:a,white:[a[0]+10,a[1]+10,a[2]-10,a[3]-10],black:[66,a[1]+12],values:S.active.entries[0].sets.slice(0,3).map(x=>[x.weight,x.reps,x.done])};})()`);
 await capture('max-b','07-e1rm',6.4,"q('.rb-hs').style.visibility='hidden';",`{crop:[9,137,384,325],key:[glyph(q('.rb-hero-v')),glyph(q('.rb-hero-k'))],focus:glyph(q('.rb-hero-v')),white:glyph(q('.rb-hero-v')),secondary:[box(q('.rb-up').parentElement)],black:[36,218]}`);
 await capture('load-b','06-injury',2,`
 openGlossary('acwr');
 const s=document.createElement('style');s.textContent='#modal,#modalBg{transition:none!important;animation:none!important}';document.head.append(s);
 const table=q('#modal .gl-table');table.style.width='266px';
 for(const item of table.querySelectorAll('td'))item.style.paddingBlock='13px';
 const cells=table.rows[1].cells;cells[0].textContent=cells[0].textContent.replace('-','–');
 const sentence=cells[1].textContent;const next=document.createElement('div');next.style.paddingTop='14px';next.textContent=sentence.slice(sentence.indexOf(' Load')+1);
 cells[1].textContent=sentence.split(' Load')[0];cells[1].append(next);
 `,`(()=>{const table=q('#modal .gl-table'),cells=table.rows[1].cells,r=box(table);const range=document.createRange();range.selectNodeContents(cells[1].firstChild);const p=range.getBoundingClientRect(),a=glyph(cells[0]);return {crop:[14,r[1]-4,r[2]+5,r[3]+4],key:[a,[p.left,p.top,p.right,p.bottom]],focus:[a[0],p.top,p.right,p.bottom],white:[p.left,p.top,p.right,p.bottom],secondary:[box(table.rows[0]),box(table.rows[2])],black:[r[0]+9,p.bottom+20]};})()`);
 await capture('grade-b','05-grade',4.5,`
 const item=S.sessions.find(x=>x.id==='adk0040');
 if(item.quality.total!==90)throw Error('Unexpected score');
 const number=q('.sc-tile.is-good [data-countup]');number.getAnimations().forEach(a=>a.finish());number.textContent=String(item.quality.total);
 `,`(()=>{const tile=q('.sc-tile.is-good'),number=tile.querySelector('b'),line=tile.querySelector('span');return {crop:box(tile),key:[glyph(number),glyph(line)],focus:glyph(number),secondary:[box(tile)],score:number.textContent};})()`);
 await capture('research-b','08-research',0,`
 RESEARCH_PAPER='pm41723912';render();
 q('[data-dg-screen=research-paper]').style.paddingInline='13px';q('.rs-dt').style.fontSize='23px';q('.rs-dt').style.lineHeight='1.12';
 const card=q('.rs-quick');card.style.marginTop='38px';const p=card.querySelector('p');p.textContent=p.textContent.match(/^[^.]+[.]/)?.[0]||p.textContent;
 window.scrollTo(0,0);
 `,`{crop:[0,0,393,Math.min(800,box(q('.rs-quick'))[3]+4)],key:[glyph(q('.rs-paper-back')),glyph(q('.rs-dt')),glyph(q('.rs-paper-byline'))],focus:glyph(q('.rs-dt')),white:glyph(q('.rs-dt')),secondary:[box(q('.rs-quick'))],black:[370,121],title:q('.rs-dt').textContent,journal:q('.rs-dmeta').textContent}`);
 for(let i=0;i<3;i++)await capture('wall-'+i,'08-research',0,`
 const cards=[...document.querySelectorAll('.rs-card[data-rspaper]')];
 const card=cards[cards.findIndex(c=>c.dataset.rspaper==='pm41723912')+${i}-1];
 card.scrollIntoView({block:'center'});
 const title=card.querySelector('.rs-title')||card.querySelector('.rs-ct')||[...card.querySelectorAll('*')].find(e=>e.textContent.length>65&&e.children.length===0);
 `,`{crop:box(title),title:title.textContent}`);
}finally{
 server.close();child.kill();child.once('exit',()=>rmSync(profile,{recursive:true,force:true}));
}
