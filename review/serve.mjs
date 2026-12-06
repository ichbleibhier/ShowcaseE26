/* THE REVIEW CENTER'S SERVER. Local only, never deployed.

   Serves the repository on http://localhost:2626 so the review center and the real app
   can both be opened, and accepts one write: POST /api/feedback, which saves the review
   state to review/feedback/feedback.json — the file Claude reads to act on your choices.

   Nothing here touches the app, its data, or the network beyond this machine: it listens
   on 127.0.0.1 only.

   Run:  node review/serve.mjs        (or double-click review\Start-Review.bat on Windows) */
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, normalize, extname, dirname, sep } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'review', 'feedback');
const PORT = Number(process.env.E26_REVIEW_PORT || 2626);
const MIME = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.mjs':'text/javascript',
  '.css':'text/css', '.json':'application/json', '.webp':'image/webp', '.png':'image/png',
  '.jpg':'image/jpeg', '.gif':'image/gif', '.mp4':'video/mp4', '.webm':'video/webm',
  '.avif':'image/avif', '.ttf':'font/ttf', '.woff2':'font/woff2', '.svg':'image/svg+xml',
  '.mp3':'audio/mpeg', '.webmanifest':'application/manifest+json', '.md':'text/plain; charset=utf-8' };

const srv = createServer(async (q, r)=>{
  const url = decodeURIComponent(q.url.split('?')[0]);
  if(url === '/api/feedback' && q.method === 'POST'){
    let body = '';
    q.on('data', c=>{ body += c; if(body.length > 5e6) q.destroy(); });
    q.on('end', async ()=>{
      try{
        const data = JSON.parse(body);
        await mkdir(OUT, {recursive: true});
        data.savedAt = new Date().toISOString();
        await writeFile(join(OUT, 'feedback.json'), JSON.stringify(data, null, 2));
        r.writeHead(200, {'content-type':'application/json'}); r.end('{"ok":true}');
      }catch(e){ r.writeHead(400); r.end('{"ok":false}'); }
    });
    return;
  }
  if(url === '/') { r.writeHead(302, {location: '/review/'}); r.end(); return; }
  const f = normalize(join(ROOT, url.endsWith('/') ? url + 'index.html' : url));
  if(!f.startsWith(ROOT + sep) && f !== ROOT){ r.writeHead(403); r.end(); return; }
  try{
    const bytes = await readFile(f);
    r.writeHead(200, {'content-type': MIME[extname(f)] || 'application/octet-stream', 'cache-control':'no-store'});
    r.end(bytes);
  }catch(e){ r.writeHead(404); r.end('not found'); }
});
srv.listen(PORT, '127.0.0.1', ()=>{
  console.log('\n  Element 26 review center:  http://localhost:' + PORT + '/review/');
  console.log('  The app itself:            http://localhost:' + PORT + '/index.html');
  console.log('  Your choices are saved to: review/feedback/feedback.json\n  Close this window to stop.\n');
});
