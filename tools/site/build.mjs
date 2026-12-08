#!/usr/bin/env node
/* Builds site-dist/ for Cloudflare Pages: the launch site (launch/) at the root and the web
   app (tools/build output) under /app/. Run: node tools/site/build.mjs */
import { spawnSync } from 'node:child_process';
import { cp, rm, mkdir, writeFile, readFile, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = path.join(ROOT, 'site-dist');
const run = (cmd, args, cwd) => { const r = spawnSync(cmd, args, { cwd, stdio: 'inherit' }); if (r.status) { console.error('failed:', cmd, args.join(' ')); process.exit(r.status); } };
if (!existsSync(path.join(ROOT, 'tools/build/node_modules/esbuild'))) run('npm', ['ci'], path.join(ROOT, 'tools/build'));
run('node', ['build.mjs'], path.join(ROOT, 'tools/build'));
await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
await cp(path.join(ROOT, 'launch'), OUT, { recursive: true });
await cp(path.join(ROOT, 'dist'), path.join(OUT, 'app'), { recursive: true });
/* Pages: no headers file needed for the site; the app keeps its own service worker, scoped to /app/ */
await writeFile(path.join(OUT, '_headers'), `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n/img/*\n  Cache-Control: public, max-age=31536000, immutable\n/sw.js\n  Cache-Control: no-cache\n`);
let n = 0, bytes = 0;
const walk = async d => { for (const f of await readdir(d)) { const p = path.join(d, f), s = await stat(p); if (s.isDirectory()) await walk(p); else { n++; bytes += s.size; } } };
await walk(OUT);
console.log(`site-dist/: ${n} files, ${(bytes / 1048576).toFixed(1)} MB. Launch site at /, web app at /app/.`);
