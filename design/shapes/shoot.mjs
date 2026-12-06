/* Screenshots of the shape lab: node design/shapes/shoot.mjs -> design/shapes/shots/ */
import { chromium } from '../../tests/specs/_e26.mjs';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const b = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p = await b.newPage({viewport:{width:393, height:852}, deviceScaleFactor:2});
const errs = []; p.on('pageerror', e=> errs.push(e.message)); p.on('console', m=> m.type()==='error' && errs.push(m.text()));
await p.goto('file://' + path.join(here, 'index.html'));
await p.waitForTimeout(6000);
await p.screenshot({path: path.join(here, 'shots/lab-full.png'), fullPage:true});
console.log(errs.length ? errs : 'no errors');
await b.close();
