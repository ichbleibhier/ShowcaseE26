/* PROBLEM REPORT (START_HERE.bat option 4). Writes Element26-problem-report.txt to the
   Desktop: versions, and the result of every check. No names, no paths outside the
   project, no account data. Send the file together with a screenshot from the iPhone. */
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '../..');
const run = (cmd, cwd)=>{
  try{ return {ok: true, out: execSync(cmd, {cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 600000})}; }
  catch(e){ return {ok: false, out: String(e.stdout || '') + String(e.stderr || '')}; }
};
const tail = (s, n = 40)=> s.split(/\r?\n/).filter(Boolean).slice(-n).join('\n');
const pkg = JSON.parse(readFileSync(path.join(ROOT, 'mobile/package.json'), 'utf8'));
const lines = [];
const add = (...a)=> lines.push(...a);
add('ELEMENT 26 - problem report', 'Made: ' + new Date().toISOString(), '',
  'System: ' + os.type() + ' ' + os.release() + ' ' + os.arch(),
  'Node: ' + process.version + '   npm: ' + run('npm -v').out.trim(),
  'App version: ' + JSON.parse(readFileSync(path.join(ROOT, 'mobile/app.json'), 'utf8')).expo.version,
  'Expo SDK: ' + pkg.dependencies.expo + '   React Native: ' + pkg.dependencies['react-native'],
  'Installed: ' + (existsSync(path.join(ROOT, 'mobile/node_modules/expo/package.json')) ? 'yes' : 'NO - choose 1 or 2 in START_HERE first'), '');
console.log('Running the checks for the report (a minute or two)...');
for(const [name, cmd, cwd] of [['Shared calculations', 'npm test', 'packages/core'], ['Code check', 'npx tsc --noEmit', 'mobile'],
                              ['App tests', 'npx jest --forceExit', 'mobile']]){
  const r = run(cmd, path.join(ROOT, cwd));
  add('=== ' + name + ': ' + (r.ok ? 'PASSED' : 'FAILED') + ' ===', r.ok ? '' : tail(r.out), '');
}
const desk = [path.join(os.homedir(), 'OneDrive', 'Desktop'), path.join(os.homedir(), 'Desktop'), ROOT].find(existsSync);
const file = path.join(desk, 'Element26-problem-report.txt');
add('What to send: this file, a screenshot of the problem on the iPhone, and one sentence',
    'saying what you tapped just before it happened.');
writeFileSync(file, lines.join('\r\n'));
console.log('\nSaved: ' + file);
console.log('Send that file with a screenshot from your iPhone.');
