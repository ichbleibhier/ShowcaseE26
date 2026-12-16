/* THE ADVICE STACK, AS PLAIN TEXT (index.html todayNotes / noteStackHTML). The engine decides which notes
   there are and what they say (deload, sleep, asymmetry, the exercise to watch, the plan's rules); this file
   only runs it on a copy of the state and turns each note's HTML into the text the phone draws. A note's
   buttons are the web's own controls and have no counterpart here, so they are cut before the text is read. */
import type { State } from "@element26/core";
import { plainText } from "../../lib/richtext";
import { withEngine } from "./rest";

export interface NoteRow {
  key: string;          // the engine's kind, plus its place in the stack when two share one
  act: boolean;         // the note asks something of you (the web draws its bar in the accent)
  label: string;        // "Deload week, day 2 of 7"
  line: string;         // the one line shown under it
  body: string;         // the rest, behind a tap; empty when the note has no more to say
}

const noButtons = (html: string) => html.replace(/<button\b[^>]*>[\s\S]*?<\/button>/gi, "");
/* the web's text with its layout paragraphs kept as paragraph breaks */
const paragraphs = (html: string) => noButtons(html).split(/<\/div>/i).map((p) => plainText(p).trim()).filter(Boolean).join("\n\n");

export function todayNoteRows(st: State, wid: string | undefined, now: Date): NoteRow[] {
  if (!wid) return [];
  let list: any[] = [];
  try { list = withEngine(st, now, (e) => e.todayNotes(wid)).result || []; } catch { return []; }
  const seen: Record<string, number> = {};
  return list.map((n) => {
    const i = (seen[n.k] = (seen[n.k] ?? -1) + 1);
    const tag = n.tag ? " " + plainText(String(n.tag)) : "";
    return {
      key: n.k + (i ? "-" + i : ""),
      act: !!n.act,
      label: plainText(String(n.label || "")) + tag,
      line: n.raw ? plainText(String(n.line || "")) : String(n.line || ""),
      body: paragraphs(String(n.body || "")),
    };
  }).filter((r) => r.label || r.line);
}
