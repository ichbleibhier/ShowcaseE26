/* THE WORDS THIS APP USES (index.html GLOSSARY / openGlossary).
   The app says MEV, RPE, ACWR and e1RM on half its screens, and the web has always had a definition
   behind every one of them: a term you can tap, 33 entries, each with the reasoning rather than a
   one-line gloss. The phone said the same words and explained none of them.

   The entries are the web's own, read off the engine, so there is one copy of every definition. They
   are written as small HTML, so they are split into blocks here (a definition, then paragraphs, then
   lists and tables as paragraphs) and each block is turned into text runs by lib/richtext, which is
   the same reader the phone already uses for the engine's sentences. No markup is ever shown as text
   and nothing is executed. */
import { createEngine } from "@element26/core";
import { htmlRuns, type Run } from "../../lib/richtext";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

export interface Term { id: string; title: string }
/* a block is a paragraph of the entry: `lead` is the bold definition the web draws first */
export interface Block { runs: Run[]; lead: boolean; item: boolean }

function table(): Record<string, Any> {
  try { const g = (createEngine({}) as Any).GLOSSARY; return g && typeof g === "object" ? g : {}; }
  catch { return {}; }
}

/* Every term, in the web's own order, which runs from the words a beginner meets first (RPE, the
   volume landmarks) to the techniques. Alphabetical would bury RPE at the bottom. */
export function terms(): Term[] {
  const g = table();
  return Object.keys(g).map((id) => ({ id, title: String((g[id] && g[id].title) || id) }));
}

export function termTitle(id: string): string {
  const g = table();
  return String((g[id] && g[id].title) || "");
}

/* The entry, as blocks. Anything the web draws as a block becomes one; everything inside it keeps
   its bold and its class, which is how the definition line is told from the paragraphs. */
export function termBlocks(id: string): Block[] {
  const g = table();
  const html = String((g[id] && g[id].html) || "");
  if (!html) return [];
  const out: Block[] = [];
  /* split on the closing tag of anything block-shaped, keeping what the tag was */
  const re = /<(p|div|li|h4|tr)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
  let m: RegExpExecArray | null;
  let found = false;
  while ((m = re.exec(html))) {
    found = true;
    const cls = (/class\s*=\s*"([^"]*)"/i.exec(m[2] || "") || [])[1] || "";
    const runs = htmlRuns(m[3]);
    if (!runs.length) continue;
    out.push({ runs, lead: /gl-def/.test(cls), item: m[1].toLowerCase() === "li" || m[1].toLowerCase() === "tr" });
  }
  /* an entry with no block tags at all is one paragraph, which is better than nothing */
  if (!found) { const runs = htmlRuns(html); if (runs.length) out.push({ runs, lead: false, item: false }); }
  return out;
}
