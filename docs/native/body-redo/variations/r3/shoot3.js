const {chromium}=require('playwright');const fs=require('fs');const D=__dirname;
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:2});const p=await c.newPage();
const labelled=async(dir,label)=>{await p.goto('file://'+D+'/'+dir+'/index.html');await p.waitForTimeout(400);await p.screenshot({path:D+'/'+dir+'/raw.png'});
 const h=`<body style="margin:0;background:#000;width:393px"><div style="background:#FFD60A;color:#000;font:800 64px/84px Helvetica,Arial,sans-serif;text-align:center;height:84px;letter-spacing:2px">${label}</div><img src="file://${D}/${dir}/raw.png" width=393 style="display:block"></body>`;
 const q=await c.newPage();fs.writeFileSync(D+'/_l.html',h);await q.setViewportSize({width:393,height:936});await q.goto('file://'+D+'/_l.html');await q.waitForTimeout(300);await q.screenshot({path:D+'/'+label+'.png'});await q.close()};
const sheet=async(labels,out)=>{const h=`<body style="margin:0;background:#000;display:flex;gap:16px;padding:16px;width:max-content">${labels.map(l=>`<img src="file://${D}/${l}.png" width=393>`).join('')}</body>`;
 const q=await c.newPage();await q.setViewportSize({width:labels.length*409+16,height:960});fs.writeFileSync(D+'/_s.html',h);await q.goto('file://'+D+'/_s.html');await q.waitForTimeout(500);await q.screenshot({path:D+'/'+out,fullPage:true});await q.close()};
const O=['O1','O2','O3','O4'],L=['L1','L2','L3','L4','L5','L6'];
for(const l of O)await labelled(l.toLowerCase(),l);for(const l of L)await labelled(l.toLowerCase(),l);
await sheet(O,'objects.png');await sheet(L,'lower.png');await b.close()})()
