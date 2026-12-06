/* Picture of the look picker: node design/shapes/shoot-looks.mjs -> design/shapes/shots/looks.png */
import { chromium } from '../../tests/specs/_e26.mjs';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const b = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const p = await b.newPage({viewport:{width:1140, height:900}, deviceScaleFactor:1});
const errs = []; p.on('pageerror', e=> errs.push(e.message)); p.on('console', m=> m.type()==='error' && errs.push(m.text()));
await p.goto('file://' + path.join(here, 'looks.html'));
await p.waitForTimeout(7000);
await p.screenshot({path: path.join(here, 'shots/looks.png'), fullPage:true});
console.log(errs.length ? errs : 'no errors', await p.evaluate(()=> document.querySelectorAll('canvas').length + ' canvases'));
await b.close();
