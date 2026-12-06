/* VOLUME COUNTS BOTH SIDES OF A PAIR.

   sessVolume() read en.sets directly. A one-limb movement logged as a pair keeps its
   weight and reps on st.sides.L / st.sides.R and nothing at the top level, so every paired
   set added 0 x 0 to the session's volume: History's session rows, the week's "lb moved",
   the "most weight you have moved on this day" note, the finish summary and the Word/PDF
   report all under-reported any session with single-arm or single-leg work.

   Three copies of the formula existed (History, finish, report). There is one now, and it
   reads through the side adapter like every other counter.

   Hand-checked numbers, not the function's own output: 100x10 + 100x8 = 1800, and
   L 50x10 + R 50x9 = 950. */
import { chromium, APP_URL } from './_e26.mjs';
import { readFileSync } from 'node:fs';
import { appFile } from './_e26.mjs';

const b = await chromium.launch(); const p = await b.newPage();
p.on('pageerror', e=> console.log('ERR', e.message));
await p.route(/^https?:/, r=> r.abort());
await p.goto(APP_URL, {waitUntil: 'domcontentloaded'});
await p.waitForFunction(()=> typeof S !== 'undefined' && !!S);

let bad = 0;
const ck = (what, ok, got)=>{ console.log((ok ? "  ok   " : "  BROKEN ") + what + (got === undefined ? "" : "  [" + got + "]")); if(!ok) bad++; };

const r = await p.evaluate(()=>{
  const plain = {entries:[{name:"Bench", sets:[{weight:"100",reps:"10",done:true},{weight:"100",reps:"8",done:true}]}]};
  const paired = {entries:[{name:"Single-Arm Dumbbell Row", perSide:true,
    sets:[{sides:{L:{weight:"50",reps:"10",done:true}, R:{weight:"50",reps:"9",done:true}}}]}]};
  const halfPair = {entries:[{name:"Bulgarian Split Squat", perSide:true,
    sets:[{sides:{L:{weight:"40",reps:"8",done:true}}}]}]};
  const mixed = {entries: plain.entries.concat(paired.entries)};
  return {plain: sessVolume(plain), paired: sessVolume(paired), half: sessVolume(halfPair),
          mixed: sessVolume(mixed), empty: sessVolume({entries:[]})};
});
ck("CONTROL: a two-handed session is load x reps", r.plain === 1800, r.plain);
ck("a paired set counts both of its sides", r.paired === 950, r.paired);
ck("a pair with one side logged counts that side", r.half === 320, r.half);
ck("a mixed session is the sum of both", r.mixed === 2750, r.mixed);
ck("an empty session is zero, not NaN", r.empty === 0, r.empty);

/* ONE DEFINITION. The finish pipeline and the report carried their own copies of the
   formula, which is how the pair bug was in three places; a fourth must not appear. */
const SRC = readFileSync(appFile('index.html'), 'utf8');
const copies = (SRC.match(/\(parseFloat\(st\.weight\)\|\|0\)\s*\*\s*\(parseFloat\(st\.reps\)\|\|0\)/g) || []).length;
ck("no second copy of the volume formula reads en.sets directly", copies === 0, copies);
const planted = "x + ((parseFloat(st.weight)||0)*(parseFloat(st.reps)||0))";
ck("CONTROL: the scan recognises a copy when there is one",
   (planted.match(/\(parseFloat\(st\.weight\)\|\|0\)\s*\*\s*\(parseFloat\(st\.reps\)\|\|0\)/g) || []).length === 1);

await b.close();
console.log(bad ? "\nBROKEN: " + bad : "\nall good");
process.exit(bad ? 1 : 0);
