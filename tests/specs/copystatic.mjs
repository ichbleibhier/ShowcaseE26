/* EVERY STRING THE APP CAN SHOW, NOT ONLY THE SCREENS A SPEC OPENS (owner, 2026-12-06:
   no AI-sounding text "throughout the whole app"). copytells reads what the main screens
   render; this reads every user-facing string in index.html through tools/copy/extract.py
   (sheets, errors, the glossary, the importer, notifications) and runs the same rules
   (tools/copy/tells.mjs) over each one.

   Left out on purpose, and only these:
   - the instructions sent to the AI plan reader (the four *Prompt functions). Nobody reads
     them in the app, and their wording is tuned for a model, not a person;
   - text inside code comments, which the extractor can pick up from comments inside
     template literals;
   - ${...} expressions, which are code (s.unlock is a property, not the word). */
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
ok(rows.length > 4000, `extracted ${rows.length} strings (a collapse to a handful would prove nothing)`);

const PROMPTS = new Set(['exmSystemPrompt', 'aiCheckPrompt', 'aiSystemPrompt', 'aiMatchPrompt']);
const src = readFileSync(appFile('index.html'), 'utf8');
const squash = t=> t.replace(/\s+/g, ' ');
const comments = (src.match(/\/\*[\s\S]*?\*\//g) || []).map(squash).join('\n');
const norm = t=> t.replace(/\/\*[\s\S]*?(\*\/|$)/g, ' ').replace(/\$\{[^{}]*(\{[^{}]*\}[^{}]*)*\}/g, ' ')
  .replace(/\\u2014/g, '—').replace(/\\u2013/g, '–').replace(/\\u2019/g, '’').replace(/\\u00d7/g, '×');

const found = [];
for(const r of rows){
  if(PROMPTS.has(r.fn)) continue;
  const probe = squash(r.text).slice(0, 60);
  if(probe.length > 20 && comments.includes(probe)) continue;
  const t = norm(r.text);
  for(const f of lint(t)) found.push(`line ${r.line} [${f.rule}] ${around(t, f.at, 50)}`);
}
ok(found.length === 0, `no AI-writing tells in any string the app shows (${found.length} found)`);
found.slice(0, 60).forEach(f=> console.log('     ' + f));
if(fails){ console.log(fails + ' copy checks BROKEN'); process.exit(1); }
console.log('all good');
