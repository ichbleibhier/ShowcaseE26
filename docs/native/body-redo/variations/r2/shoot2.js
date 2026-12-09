const {chromium}=require('playwright');const fs=require('fs');const D=__dirname;
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:2});const p=await c.newPage();
const shot=async(u,out,full)=>{await p.goto('file://'+D+'/'+u);await p.waitForTimeout(500);await p.screenshot({path:D+'/'+out,fullPage:full,clip:undefined})};
for(const o of ['9a','9b','9c']){await shot(o+'/full.html',o+'/full.png',true);await p.goto('file://'+D+'/'+o+'/full.html');await p.screenshot({path:D+'/'+o+'/top.png'})}
for(const s of ['load','weak-points','body-weight'])await shot('sheets/'+s+'/index.html','sheets/'+s+'.png',false);
const names=['9a','9b','9c'];const h=`<body style="margin:0;background:#000;padding:16px;display:grid;grid-template-columns:repeat(3,393px);gap:16px;align-items:start;width:${3*393+32+32}px">${names.map(n=>`<img src="file://${D}/${n}/top.png" width=393 style="border-radius:24px">`).join('')}${names.map(n=>`<img src="file://${D}/${n}/full.png" width=393 style="border-radius:24px">`).join('')}</body>`;
fs.writeFileSync(D+'/sheet.html',h);await p.setViewportSize({width:3*393+64,height:900});await p.goto('file://'+D+'/sheet.html');await p.waitForTimeout(600);await p.screenshot({path:D+'/all.png',fullPage:true});await b.close()})()
