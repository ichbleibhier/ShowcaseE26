/* THE APP'S WORDS DON'T READ AS MACHINE-WRITTEN (owner, 2026-12-06). Renders each screen
   with the standard fixture, reads what a person sees and what a screen reader says, and
   runs tools/copy/tells.mjs over it: dashes as the all-purpose joint, stock AI words,
   "it's not X, it's Y" contrasts and chat leftovers.

   The pass goes screen by screen, each one approved by the owner. A screen in CLEAN has
   been rewritten and must stay at zero: new copy there that brings a tell back fails here.
   The rest are reported with their count, so the next screen's work is visible. */
import { harvest, SCREENS } from '../../tools/copy/harvest.mjs';
import { lint, around } from '../../tools/copy/tells.mjs';

const CLEAN = ['today', 'workout', 'move', 'onboarding:import', 'onboarding:plan',
  'onboarding:where', 'onboarding:weight', 'onboarding:done',          // pass 1, R15 (approved)
  'history', 'program', 'body', 'research', 'settings'];               // pass 2, R16
let fails = 0;
const ok = (c, m)=>{ if(c) console.log('ok  ', m); else { fails++; console.log('BROKEN', m); } };

/* The rules themselves, so a loosened regex can't pass an empty screen. */
ok(lint('Save it somewhere safe — Files or Drive.').some(f=> f.rule === 'dash'), 'rules: a dash between words is a tell');
ok(!lint('4 × 6–8 reps').length && !lint('L\n–\nR\n–').length, 'rules: a range and a blank cell are not');
ok(lint("It's not a tracker, it's a coach.").some(f=> f.rule === 'not-x-but-y'), 'rules: the not-X-but-Y contrast is a tell');
ok(lint('Unlock your potential and elevate your training. Heels elevated on plates.').filter(f=> f.rule === 'ai-word').length === 2, 'rules: stock AI words');

const res = await harvest();
/* Each first-run step is its own screen: the same text twice means the harness showed the
   wrong one, and a clean result would prove nothing. */
const ob = CLEAN.filter(s=> s.startsWith('onboarding:')).map(s=> res[s] && res[s].text);
ok(new Set(ob).size === ob.length, 'first run: every step rendered its own text');
for(const screen of SCREENS){
  const v = res[screen];
  if(!v || v.error){ ok(!CLEAN.includes(screen), `${screen}: rendered (${v && v.error})`); continue; }
  const text = v.text + '\n' + v.labels.join('\n');
  const found = lint(text);
  if(CLEAN.includes(screen)){
    ok(text.trim().length > 200, `${screen}: has its copy on screen (${text.length} chars)`);
    ok(found.length === 0, `${screen}: no AI-writing tells` + (found.length ? ': ' + found.map(f=> `[${f.rule}] ${around(text, f.at, 40)}`).join(' | ') : ''));
  }else console.log('todo', `${screen}: ${found.length} tell${found.length === 1 ? '' : 's'} left for its pass`);
}
if(fails){ console.log(fails + ' copy checks BROKEN'); process.exit(1); }
