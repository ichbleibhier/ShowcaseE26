const {chromium}=require('playwright');const fs=require('fs');const D=__dirname;
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:2});const p=await c.newPage();
const band=l=>`<div style="background:#FFD60A;color:#000;font:800 64px/84px Helvetica,Arial,sans-serif;text-align:center;height:84px;letter-spacing:2px">${l}</div>`;
const lab=async(dir,label,out)=>{await p.goto('file://'+D+'/'+dir+'/index.html');await p.waitForTimeout(400);await p.screenshot({path:D+'/'+dir+'/raw.png',fullPage:true});
 const q=await c.newPage();fs.writeFileSync(D+'/_l.html',`<body style="margin:0;background:#000;width:393px">${band(label)}<img src="file://${D}/${dir}/raw.png" width=393 style="display:block"></body>`);await q.setViewportSize({width:393,height:900});await q.goto('file://'+D+'/_l.html');await q.waitForTimeout(300);await q.screenshot({path:D+'/'+out,fullPage:true});await q.close()};
const sheet=async(labels,out)=>{const q=await c.newPage();fs.writeFileSync(D+'/_s.html',`<body style="margin:0;background:#000;display:flex;gap:16px;padding:16px;width:max-content;align-items:flex-start">${labels.map(l=>`<img src="file://${D}/${l}.png" width=393>`).join('')}</body>`);await q.setViewportSize({width:labels.length*409+16,height:960});await q.goto('file://'+D+'/_s.html');await q.waitForTimeout(500);await q.screenshot({path:D+'/'+out,fullPage:true});await q.close()};
for(const k of ['S1','S2','S3','S4'])await lab(k.toLowerCase(),k,k+'.png');
for(const k of ['M1','M2','M3'])await lab(k.toLowerCase(),k,k+'.png');
for(const k of ['M1','M2','M3'])await lab('m'+k.toLowerCase().replace('m','s'),k+' sheet',k+'-sheet.png');
await sheet(['S1','S2','S3','S4'],'shapes.png');await sheet(['M1','M2','M3'],'compare.png');await b.close()})()
