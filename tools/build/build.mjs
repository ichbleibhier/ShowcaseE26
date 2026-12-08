/* THE PUBLISH STEP (owner, review R07: "Yes - add a publish step").

   Writes a compact copy of the app to dist/ at the repository root. The source files are
   never changed: index.html stays as written, comments and all, and the specs keep reading
   it. Only the copy that would be served to phones is compacted.

   What changes in the copy:
   - every inline <script> in index.html, and every .js file under glass/ and sw.js, is
     minified with esbuild (comments, spacing, local names). Top-level names are kept,
     because the page's scripts share them as globals;
   - inline <style> blocks and .css files are minified the same way;
   - everything else the app serves (assets, fonts, icons, manifest, sound) is copied as is.
   What is left out: the developer folders (tests, design, review, docs, tools, ...).

   Run:   cd tools/build && npm install && npm run build
   Check: E26_APP_ROOT=dist node tests/run.js <specs>   (drives the built copy)
*/
import { transform } from 'esbuild';
import { readFile, writeFile, mkdir, rm, cp, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = path.join(ROOT, 'dist');
/* Folders and files that are for developers, not for phones. */
const SKIP = new Set(['.git', '.github', 'dist', 'site-dist', 'launch', 'mobile', 'packages', 'store', 'node_modules', 'tests', 'design', 'review', 'docs',
  'handoff', 'tools', 'proxy', 'ad-kit', '.review-latest', 'LICENSE']);
const SKIP_RE = /^wrangler\..*\.toml$|^wrangler\.toml$|\.md$|\.py$|\.sh$|^\./;

const minJS = async (code, name)=> (await transform(code, {loader: 'js', minify: true, target: 'es2019',
  legalComments: 'none', format: undefined, sourcefile: name})).code;
const minCSS = async (code, name)=> (await transform(code, {loader: 'css', minify: true, sourcefile: name})).code;

async function copyTree(rel){
  const src = path.join(ROOT, rel), dst = path.join(OUT, rel);
  const st = await stat(src);
  if(st.isDirectory()){
    await mkdir(dst, {recursive: true});
    for(const f of await readdir(src)){
      if(!rel && (SKIP.has(f) || SKIP_RE.test(f))) continue;
      if(rel && f.startsWith('.')) continue;
      await copyTree(rel ? path.join(rel, f) : f);
    }
    return;
  }
  if(/\.js$/.test(rel)) return writeFile(dst, await minJS(await readFile(src, 'utf8'), rel));
  if(/\.css$/.test(rel)) return writeFile(dst, await minCSS(await readFile(src, 'utf8'), rel));
  if(rel === 'index.html') return writeFile(dst, await buildHTML(await readFile(src, 'utf8')));
  await cp(src, dst);
}

async function buildHTML(html){
  const parts = [];
  let i = 0;
  const re = /<(script|style)(\s[^>]*)?>([\s\S]*?)<\/\1>/gi;
  let m;
  /* HTML comments go, but only in the HTML between blocks: "<!--" also occurs inside the
     scripts' own strings, and cutting there broke the whole program. */
  const strip = t=> t.replace(/<!--(?!\[if)[\s\S]*?-->/g, '');
  while((m = re.exec(html))){
    parts.push(strip(html.slice(i, m.index)));
    const [whole, tag, attrs = '', body] = m;
    i = m.index + whole.length;
    const external = /\bsrc\s*=/.test(attrs);
    const type = (attrs.match(/\btype\s*=\s*["']?([^"'\s>]+)/i) || [])[1];
    if(tag.toLowerCase() === 'script' && !external && (!type || /javascript|module/.test(type)) && body.trim()){
      const code = await minJS(body, 'index.html#script');
      /* "</script" inside a string would end the block early in the minified copy too. */
      parts.push(`<script${attrs}>${code.replace(/<\/script/gi, '<\\/script')}</script>`);
    } else if(tag.toLowerCase() === 'style' && body.trim()){
      parts.push(`<style${attrs}>${await minCSS(body, 'index.html#style')}</style>`);
    } else parts.push(whole);
  }
  parts.push(strip(html.slice(i)));
  return parts.join('');
}

await rm(OUT, {recursive: true, force: true});
await copyTree('');
const a = await readFile(path.join(ROOT, 'index.html')), b = await readFile(path.join(OUT, 'index.html'));
const mb = n=> (n / 1048576).toFixed(2) + ' MB';
console.log(`index.html  source ${mb(a.length)} (gzip ${mb(gzipSync(a).length)})  ->  dist ${mb(b.length)} (gzip ${mb(gzipSync(b).length)})`);
console.log('Built into dist/. Source files unchanged.');
