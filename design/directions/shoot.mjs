/* Screenshots of every direction prototype, same viewport and data for all.
   node design/directions/shoot.mjs [dirs] [screens]  ->  design/directions/shots/<dir>-<screen>.png (+ -full) */
import { chromium } from '../../tests/specs/_e26.mjs';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, 'shots'); mkdirSync(out, {recursive:true});
const dirs = (process.argv[2] || 'a,b,c').split(','), screens = (process.argv[3] || 'today,workout,records,settings').split(',');
const b = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
for(const d of dirs){
  const p = await b.newPage({viewport:{width:393, height:852}, deviceScaleFactor:2});
  const errs = []; p.on('pageerror', e=> errs.push(e.message));
  for(const s of screens){
    await p.goto('file://' + path.join(here, d + '.html') + '?embed=1&s=' + s);
    await p.waitForTimeout(2500);
    await p.screenshot({path: path.join(out, `${d}-${s}.png`)});
    await p.screenshot({path: path.join(out, `${d}-${s}-full.png`), fullPage:true});
  }
  if(errs.length) console.log(d, 'ERRORS', errs);
  await p.close();
}
await b.close();
console.log('done');
