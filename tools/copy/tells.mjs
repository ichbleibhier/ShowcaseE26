/* WHAT MAKES APP TEXT READ AS MACHINE-WRITTEN, AS RULES A TEST CAN RUN.

   The owner asked for the app's words not to sound or test as AI-written, on the web app
   and on the native app. The checklist is the "humanizer" skill (blader/humanizer, MIT,
   v4.0.0), which is built on Wikipedia's "Signs of AI writing". Only the tells a program
   can find without false alarms on ordinary UI copy are here. The rest (staged openers,
   triads, inflated claims) need a reader, and are handled by the rewrite itself.

   Plain JavaScript with no imports, so the web specs (node) and the native app's tests
   (jest) run the same rules. lint(text) returns [{rule, match, at}]. */

/* §8: dashes used as the all-purpose joint. In UI copy a comma, colon, full stop or
   brackets says which joint is meant. A spaced en dash is the same habit. A dash between
   two numbers ("6–8 reps") is a range, not a tell, and a dash standing alone is a blank
   value in a table (L – R –), not a sentence. Only a dash with words on both sides of it
   on the same line counts. */
const DASH = /[A-Za-z0-9,.)’'"]{2}[ \t]?—[ \t]?[A-Za-z(“"']|[A-Za-z,.)]{2}[ \t]–[ \t][A-Za-z(“"']/g;

/* §12 and §16: words models use far more often than people, and sales words. Whole
   words only; "key" stays allowed (an account key is a real thing here). Words a lifter
   uses literally are listed only in their figurative phrase: "heels elevated on plates"
   and a dip-belt harness are gym words, "elevate your training" is not. */
const WORDS = [
  "additionally", "crucial", "delve", "delves", "deep dive", "enhance", "enhances",
  "enhanced", "garner", "interplay", "intricate", "pivotal", "robust", "showcase",
  "showcases", "showcasing", "tapestry", "testament", "underscore", "underscores",
  "vibrant", "seamless", "seamlessly", "elevate your", "elevates your", "unlock",
  "unlocks", "unlocked", "unlocking", "empower", "empowers", "journey", "game-changer",
  "game changer", "effortless", "effortlessly", "meticulous", "meticulously", "leverage",
  "harness the", "harness your", "supercharge", "level up", "next level", "embark", "realm", "navigate the",
  "in today's", "whether you're", "look no further", "dive in", "dive into",
];
const WORD_RE = new RegExp("\\b(" + WORDS.map(w=> w.replace(/[-\s]/g, "[-\\s]")).join("|") + ")\\b", "gi");

/* §1: the contrast that only adds weight. "It's not X, it's Y", "not just X, but Y",
   "isn't about X. It's about Y". A plain negative ("not saved yet") is fine. */
const NOT_X = [
  /\b(it'?s|this is|that'?s)\s+not\s+(just\s+|only\s+|about\s+)?[^.!?]{1,60}[,;—]\s*(it'?s|but)\b/gi,
  /\bnot\s+(just|only|merely)\s+[^.!?]{1,60}[,;—]?\s*but\b/gi,
  /\b(isn'?t|is not|aren'?t|are not)\s+about\s+[^.!?]{1,60}[.;,—]\s*(it'?s|they'?re)\s+about\b/gi,
];

/* §22: leftovers from a chat. */
const RESIDUE = /\b(great question|i hope this helps|certainly!|as an ai|let me know if you|feel free to|happy to help)\b/gi;

export function lint(text){
  const out = [];
  const s = String(text || "");
  const add = (rule, re)=>{ re.lastIndex = 0; let m;
    while((m = re.exec(s))){ out.push({rule, match: m[0].trim(), at: m.index}); if(!re.global) break; } };
  add("dash", DASH);
  add("ai-word", WORD_RE);
  NOT_X.forEach(re=> add("not-x-but-y", re));
  add("chat-residue", RESIDUE);
  return out;
}

/* A line of context around a finding, for the report. */
export function around(text, at, n = 50){
  const s = String(text);
  return s.slice(Math.max(0, at - n), at + n).replace(/\s+/g, " ").trim();
}
