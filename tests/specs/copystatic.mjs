/* EVERY STRING THE APP CAN SHOW, NOT ONLY THE SCREENS A SPEC OPENS (owner, 2026-12-06:
   no AI-sounding text "throughout the whole app"). copytells reads what the main screens
   render; this reads every user-facing string in index.html through tools/copy/extract.py
   (sheets, errors, the glossary, the importer, notifications) and runs the same rules
   (tools/copy/tells.mjs) over each one.

   Left out on purpose, and only these:
   - the instructions sent to the AI plan reader (the four *Prompt functions). Nobody reads
     them in the app, and their wording is tuned for a model, not a person;
   - text inside code comments: the extractor's lexer skips them, and a block comment left
     inside a template's text is stripped below. (This used to skip any string whose first 60
     characters also appeared in some comment, which hid five release notes that were
     quoted in a comment; that escape hatch is gone.)
   - ${...} expressions, which are code (s.unlock is a property, not the word);
   - messages to the browser console (console.log and friends), dropped by the extractor.

   The extractor decodes escapes, so "\u2014" in the source is read as the dash a person
   sees (lane CE, R23: about 600 strings written with escapes, or nested inside a ${...},
   had never been checked). On top of the shared rules this also catches a dash at a seam:
   a string that ends "Partials set added —" and is finished at runtime by another value,
   or "Undo — ${msg}". tells.mjs needs words on both sides of the dash, which a fragment
   never has. An em dash is never a range, so any em dash in a string with words in it is
   the joint; a spaced en dash is too, unless it sits between two numbers (a ${} counts as
   a number: "${lo}–${hi} g"). A string that is only " — " joins two runtime values
   (home.name + " — " + said), and that is the joint too: an em dash with a space beside
   it always is. A bare "—" with no words and no spaces (an empty cell) is a symbol. */
import { spawnSync } from 'node:child_process';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { appFile } from './_e26.mjs';
import { lint, around } from '../../tools/copy/tells.mjs';

let fails = 0;
const ok = (c, m)=>{ if(c) console.log('ok  ', m); else { fails++; console.log('BROKEN', m); } };

const out = path.join(mkdtempSync(path.join(tmpdir(), 'e26copy-')), 'copy.json');
const py = spawnSync('python3', [appFile('tools/copy/extract.py'), out], {encoding: 'utf8'});
ok(py.status === 0, 'the extractor ran (needs python3): ' + (py.stderr || '').slice(-200));
if(py.status !== 0) process.exit(1);
const rows = JSON.parse(readFileSync(out, 'utf8'));
ok(rows.length > 10000, `extracted ${rows.length} strings (a collapse to a handful would prove nothing)`);

/* The extractor hands over what a person sees: no "\u2014" left as six characters (a regex
   source, "\\s*\\u2013", is code and keeps its backslash), and the
   strings inside a ${...} (ok ? "Saved" : "Not yet") are rows of their own. */
const undecoded = rows.filter(r=> !/\\[sdw]|\(\?:/.test(r.text) && /\\u[0-9a-fA-F]{4}|\\x[0-9a-fA-F]{2}/.test(r.text.replace(/\$\{[^{}]*(\{[^{}]*\}[^{}]*)*\}/g, '')));
ok(undecoded.length === 0, `every escape decoded (${undecoded.length} left` + (undecoded.length ? ': line ' + undecoded[0].line : '') + ')');
ok(rows.some(r=> r.fn === 'whatsNewHTML' || /What changed/.test(r.text)) && rows.some(r=> r.kind === 'html'),
  'reads the strings nested in ${...} and the static page shell');

const PROMPTS = new Set(['exmSystemPrompt', 'aiCheckPrompt', 'aiSystemPrompt', 'aiMatchPrompt']);
const norm = t=> t.replace(/\/\*[\s\S]*?(\*\/|$)/g, ' ').replace(/\$\{[^{}]*(\{[^{}]*\}[^{}]*)*\}/g, ' ')
  .replace(/\\u2014/g, '—').replace(/\\u2013/g, '–').replace(/\\u2019/g, '’').replace(/\\u00d7/g, '×');

/* For the seam rule: ${} as a number, so "${lo}–${hi}" is a range; tags out, so a dash
   after </b> is still seen; ranges between numbers out. */
const seamText = t=> t.replace(/\/\*[\s\S]*?(\*\/|$)/g, ' ').replace(/\$\{[^{}]*(\{[^{}]*\}[^{}]*)*\}/g, '0')
  .replace(/<[^>]*>/g, ' ').replace(/[\d%]\s?–\s?[\d−-]/g, ' ');
ok(/—/.test(seamText('Partials set added —')) && /\s—\s/.test(seamText(' — ')) && !/\s—|—\s/.test(seamText('—')) && !/\s–|–\s/.test(seamText('${lo} – ${hi} g')),
  'seam rule: a dash at the end of a fragment counts, a range between two values does not');

const found = [];
for(const r of rows){
  if(PROMPTS.has(r.fn)) continue;
  const t = norm(r.text);
  const hits = lint(t);
  for(const f of hits) found.push(`line ${r.line} [${f.rule}] ${around(t, f.at, 50)}`);
  if(!hits.some(f=> f.rule === 'dash')){
    const bare = seamText(r.text);
    const m = (/[A-Za-z]/.test(bare) && /—|\s–|–\s/.exec(bare)) || /\s—|—\s/.exec(bare);
    if(m) found.push(`line ${r.line} [dash-seam] ${around(bare, m.index, 50)}`);
  }
}
ok(found.length === 0, `no AI-writing tells in any string the app shows (${found.length} found)`);
found.slice(0, 60).forEach(f=> console.log('     ' + f));
if(fails){ console.log(fails + ' copy checks BROKEN'); process.exit(1); }
console.log('all good');
