/* Bundles tools/site/src/stage.js with a tree-shaken three.js into launch/stage.min.js (committed).
   Run: cd tools/site && npm ci && node build-stage.mjs */
import { build } from 'esbuild';
import { statSync } from 'node:fs'; import { gzipSync } from 'node:zlib'; import { readFileSync } from 'node:fs';
await build({ entryPoints: ['src/stage.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', treeShaking: true,
  legalComments: 'none', banner: { js: '/* ELEMENT 26 live stage. Includes parts of three.js r170, MIT, (c) three.js authors: see vendor/three.LICENSE.txt */' },
  outfile: '../../launch/stage.min.js' });
const f = '../../launch/stage.min.js';
console.log(`launch/stage.min.js ${(statSync(f).size / 1024).toFixed(0)} KB (gzip ${(gzipSync(readFileSync(f)).length / 1024).toFixed(0)} KB)`);
