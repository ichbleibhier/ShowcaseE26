/* Runs the app's voice rules (tools/copy/tells.mjs) over the launch site's text. */
import { lint } from '../copy/tells.mjs';
import { readFileSync } from 'node:fs';
let n = 0;
for (const f of ['launch/index.html', 'launch/privacy.html', 'launch/site.js']) {
  const t = readFileSync(f, 'utf8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, f.endsWith('.js') ? '$&' : '').replace(/<[^>]+>/g, ' ');
  for (const h of lint(t)) { n++; console.log(f, h.rule, JSON.stringify(h.match)); }
}
console.log(n ? 'TELLS: ' + n : 'no tells found');
process.exit(n ? 1 : 0);
