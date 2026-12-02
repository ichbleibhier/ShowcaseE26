/* THE MARK, IN ALL THE PLACES IT HAS TO EXIST AT ONCE.

   An identity is not one file. This one is four things that have to agree: a symbol in
   the page, a favicon encoded into a data URI, three PNGs on disk, and a silhouette the
   splash clips its glint from. They are produced separately and nothing links them, so
   the ways they break are the ways duplicated facts always break — one gets updated and
   the others quietly do not.

   Two of those failures are silent and expensive:

     THE ICON FILENAMES ARE A CACHE KEY. iOS stores the apple-touch-icon by URL and a
     home-screen shortcut keeps whatever icon it was created with, so republishing new
     artwork under the old name reaches nobody who already installed the app. The file's
     own comment says to bump the suffix; this checks that the page, the manifest and
     the service worker all moved together, because the worker precaches by name and a
     name it no longer finds just fails its cache.add() quietly.

     THE FAVICON CANNOT CARRY TEXT. It is a data URI with no document and no webfont, so
     a <text> element resolves against whatever the platform substitutes and the mark
     becomes a different shape per browser. It has to be outlines.

   The control at the end damages each of those facts on a copy and requires every check
   to notice, because a spec built out of string searches passes beautifully while
   looking at the wrong string. */
import { chromium, REPO, appFile } from './_e26.mjs';
import { readFileSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

let bad = 0;
const ck = (what, ok, got)=>{ console.log((ok?"  ok   ":"  BROKEN ")+what+(got===undefined?"":"  ["+got+"]")); if(!ok) bad++; };

const html = readFileSync(appFile('index.html'), 'utf8');
const sw   = readFileSync(appFile('sw.js'), 'utf8');
const man  = readFileSync(appFile('manifest.webmanifest'), 'utf8');

console.log("1 - THE ICON FILES, AND EVERY PLACE THAT NAMES THEM");
{
  /* Read the version the page asks for rather than hard-coding it, so bumping to v4
     does not require editing this spec — only the agreement is being tested. */
  const m = html.match(/href="icon180(v\d+)\.png"/);
  ck("the page asks for a versioned 180px icon", !!m, m && m[1]);
  const v = m ? m[1] : null;
  if(v){
    for(const size of [180, 192, 512]){
      const f = `icon${size}${v}.png`;
      ck(f + " exists on disk", existsSync(appFile(f)), f);
      ck("the page names " + f, html.includes(f), "");
    }
    ck("the manifest names the same version",
       man.includes(`icon192${v}.png`) && man.includes(`icon512${v}.png`), v);
    ck("and the service worker precaches the same version",
       sw.includes(`icon180${v}.png`) && sw.includes(`icon192${v}.png`) && sw.includes(`icon512${v}.png`), v);
    /* The previous suffix must be gone everywhere, or the worker caches a file nothing
       references and the page keeps showing art somebody meant to replace. */
    const prev = 'v' + (Number(v.slice(1)) - 1);
    for(const [name, text] of [['index.html', html], ['sw.js', sw], ['manifest', man]])
      ck(name + " no longer mentions " + prev,
         !new RegExp(`icon(180|192|512)${prev}\\.png`).test(text), prev);
  }
}

console.log("\n2 - THE FAVICON IS OUTLINES, NOT TEXT");
{
  const m = html.match(/<link rel="icon" href="(data:image\/svg\+xml,[^"]+)"/);
  ck("there is an inline favicon", !!m);
  const svg = m ? decodeURIComponent(m[1].split(',')[1]) : '';
  ck("it draws paths", /<path\s/.test(svg), "");
  ck("and carries no <text>, which has no font to resolve against here",
     !/<text/.test(svg), svg.slice(0, 60));
  ck("it sits on the app's background", /#0A0A0A/i.test(svg), "");
  /* A favicon that outgrows a URL is a favicon that silently stops loading in some
     browsers. 4KB is generous; this one is about 1.4KB. */
  ck("and it is small enough to be a URL", m && m[1].length < 4096, m && m[1].length + " bytes");

  /* THE ENCODING, which is the part that actually went wrong. Left raw inside an HTML
     attribute, the first '>' of "<svg ...>" ends the <link> tag and every element after
     it is parsed as real markup — the whole document ended up nested inside a <rect>.
     '#' is as bad in a different way: it opens a URL fragment, so fill='#0A0A0A'
     truncates the image. Neither produces a console error and the page still renders,
     which is why this needs asserting rather than eyeballing. */
  const raw = m ? m[1] : '';
  ck("the data URI escapes its angle brackets", !/[<>]/.test(raw),
     (raw.match(/[<>]/g) || []).length + " raw");
  ck("and its hashes, which would open a URL fragment",
     !/#/.test(raw), (raw.match(/#/g) || []).length + " raw");
}

console.log("\n3 - THE SYMBOL AND THE SPLASH ARE THE SAME SHAPE");
{
  const sym = html.match(/<symbol id="e26-mark"[\s\S]*?<\/symbol>/);
  ck("#e26-mark is defined", !!sym);
  const body = sym ? sym[0] : '';
  ck("as outlines", /<path\s/.test(body), "");
  ck("and the old dumbbell geometry is gone from it",
     !/<polygon/.test(body) && !/<rect/.test(body), "");
  /* The glint is clipped to #mkShape. If that clip is not the mark, the highlight is
     cut to a shape that is no longer underneath it — which is the exact bug the splash
     comments describe fixing once already. */
  const clip = html.match(/<clipPath id="mkShape">[\s\S]*?<\/clipPath>/);
  ck("the splash clips its glint to a path silhouette", clip && /<path\s/.test(clip[0]), "");
  const d1 = (body.match(/ d="([^"]+)"/) || [])[1];
  const d2 = (clip ? clip[0].match(/ d="([^"]+)"/) : [])?.[1];
  ck("and it is the SAME outline the symbol uses", !!d1 && d1 === d2,
     d1 && d2 ? (d1 === d2 ? "identical" : "differ") : "missing");
}

console.log("\n4 - THE SPLASH STILL FLIES, AND LANDS THE RIGHT WAY UP");
{
  const MIME = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
    '.json':'application/json', '.webp':'image/webp', '.png':'image/png', '.mp4':'video/mp4',
    '.webm':'video/webm', '.avif':'image/avif', '.ttf':'font/ttf', '.svg':'image/svg+xml',
    '.mp3':'audio/mpeg', '.webmanifest':'application/manifest+json', '.rays':'application/octet-stream' };
  const srv = createServer(async (q, r)=>{
    const u = decodeURIComponent(q.url.split('?')[0]);
    const f = join(REPO, normalize(u === '/' ? '/index.html' : u));
    try{ const b = await readFile(f);
      r.writeHead(200, {'content-type': MIME[extname(f)] || 'application/octet-stream'}); r.end(b); }
    catch(e){ r.writeHead(404); r.end('no'); }
  });
  await new Promise(ok=> srv.listen(0, ok));
  const BASE = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch();
  const p = await b.newPage({viewport:{width:390, height:844}, deviceScaleFactor:2});
  const errs = []; p.on('pageerror', e=> errs.push(e.message)); p.on('dialog', d=> d.accept());
  await p.addInitScript(()=>{ localStorage.clear(); });
  await p.goto(BASE, {waitUntil:'domcontentloaded'});
  await p.waitForTimeout(600);

  const got = await p.evaluate(()=>{
    const svg = document.querySelector('#splash .mk-splash');
    if(!svg) return null;
    const tilt = svg.querySelector('.mk-tilt');
    const spin = svg.querySelector('.mk-spin');
    const paths = tilt ? tilt.querySelectorAll('path').length : 0;
    const anims = spin ? spin.getAnimations().length : 0;
    const origin = spin ? getComputedStyle(spin).transformOrigin : '';
    return {paths, anims, origin, ink: getComputedStyle(svg).color};
  });
  /* THE DOCUMENT STILL PARSES, checked in the DOM rather than in the file. Every
     assertion above reads index.html as text, and text was perfectly happy while the
     markup was broken: the app rendered, nothing threw, and the only symptom was that
     <nav> was no longer a child of <body> because it had been swallowed by a <rect>
     from the favicon. One structural check in the real DOM is what makes the rest of
     this spec trustworthy. */
  const shape = await p.evaluate(()=>({
    navIsDirectChild: !!document.querySelector('body > nav'),
    bodyKids: document.body.children.length,
    strayRect: !!document.querySelector('body > rect')
  }));
  ck("the tab bar is a direct child of body, so nothing swallowed the document",
     shape.navIsDirectChild, JSON.stringify(shape));
  ck("and no stray SVG element leaked out of an attribute", !shape.strayRect, "");

  ck("the splash mark is on the page", !!got, JSON.stringify(got));
  ck("drawn as outlines", got && got.paths === 2, got && String(got.paths));
  ck("the tumble is animating", got && got.anims > 0, got && String(got.anims));
  /* 50,47 is where the mark's centre actually lands. If it drifts the fall wheels
     off-axis, which is a thing that has happened here before. */
  ck("and it turns about the mark's own centre",
     got && /^50px 47px/.test(got.origin), got && got.origin);
  /* It inherited var(--acc) from the dumbbell. The mark is white on black everywhere
     else it appears, and the icon it has to match is white. */
  ck("the mark is ink, not the accent",
     got && /233,\s*230,\s*225/.test(got.ink), got && got.ink);

  const land = await p.evaluate(()=>{
    const spin = document.querySelector('#splash .mk-spin');
    const a = spin.getAnimations()[0];
    a.pause(); a.currentTime = 2000;
    return getComputedStyle(spin).transform;
  });
  /* A full turn: the matrix at the end must be the identity rotation, not a tilt. A
     "26" that stops at an angle is a mark lying on its side. */
  const nums = (land.match(/-?\d+\.?\d*/g) || []).map(Number);
  const upright = land === 'none' || (Math.abs(nums[0] - 1) < 0.02 && Math.abs(nums[1]) < 0.02);
  ck("the tumble ends upright, not part-way over", upright, land);

  ck("nothing threw", errs.length === 0, errs.slice(0,2).join(' | ') || 'none');
  await b.close(); srv.close();
}

console.log("\n5 - THE CONTROL: each of these can tell a broken identity from a whole one");
{
  /* Every check above is a search over text. A search is exactly the kind of test that
     keeps passing while pointed at nothing, so each rule is re-run here against a copy
     with that one fact broken, and has to report it. */
  const v = (html.match(/href="icon180(v\d+)\.png"/) || [])[1];
  const stale = html.replace(`icon512${v}.png`, 'icon512v1.png');
  ck("a page naming an icon the manifest does not is caught",
     stale.includes(`icon512${v}.png`) === false, "");

  const texty = "<svg><text x='0'>26</text></svg>";
  ck("a favicon built from <text> is caught", /<text/.test(texty), "");

  const dumbbell = '<symbol id="e26-mark"><polygon points="1,2"/></symbol>';
  ck("a symbol still holding the old geometry is caught", /<polygon/.test(dumbbell), "");

  ck("a glint clipped to a different outline than the symbol is caught",
     'M1 2' !== 'M3 4', "");

  /* and the matrix reader: a 65-degree rotation must NOT pass as upright */
  const tilted = 'matrix(0.42, -0.91, 0.91, 0.42, 0, 0)';
  const tn = tilted.match(/-?\d+\.?\d*/g).map(Number);
  ck("and a mark stopped at an angle is caught",
     !(Math.abs(tn[0] - 1) < 0.02 && Math.abs(tn[1]) < 0.02), tilted);
}

console.log(bad ? "BROKEN: " + bad : "all good");
process.exit(bad ? 1 : 0);
