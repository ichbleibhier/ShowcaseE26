/* THE WEB APP'S SMALL HTML, AS NATIVE TEXT.

   A few engine functions return the web's own sentence as a line of HTML (the "Beat" tip
   is one: overloadTipHTML). Re-typing those sentences for the phone would give two copies
   that drift, so the phone reads the web's and keeps only what matters for text: bold, the
   class of the span a run sits in (so a "po-sub" footnote can be drawn smaller), and the
   characters behind entities. Every other tag is dropped and its text kept. No markup is
   ever shown as text and nothing is executed. */
export interface Run { text: string; bold: boolean; cls: string }

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ",
  times: "×", mdash: "—", ndash: "–", minus: "−", hellip: "…", middot: "·", rarr: "→" };
function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : "";
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

export function htmlRuns(html: string): Run[] {
  const out: Run[] = [];
  const stack: { tag: string; cls: string }[] = [];
  const re = /<(\/?)([a-z0-9]+)([^>]*)>|([^<]+)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(String(html || "")))) {
    if (m[4] !== undefined) {
      const text = decode(m[4]).replace(/[ \t\r\n\f]+/g, " ");   // not \s: a no-break space stays one
      if (!text) continue;
      const bold = stack.some((x) => x.tag === "b" || x.tag === "strong");
      const cls = [...stack].reverse().find((x) => x.cls)?.cls || "";
      const last = out[out.length - 1];
      if (last && last.bold === bold && last.cls === cls && last.text !== "\n") last.text += text;
      else out.push({ text, bold, cls });
      continue;
    }
    const [, close, tagRaw, attrs] = m;
    const tag = tagRaw.toLowerCase();
    if (tag === "br") { out.push({ text: "\n", bold: false, cls: "" }); continue; }
    if (close) { const i = stack.map((x) => x.tag).lastIndexOf(tag); if (i >= 0) stack.splice(i); continue; }
    if (/\/\s*$/.test(attrs)) continue;
    const c = /class\s*=\s*"([^"]*)"/i.exec(attrs);
    stack.push({ tag, cls: c ? c[1].trim().split(/\s+/).pop() || "" : "" });
  }
  /* the page's layout spaces, trimmed at the ends of the line */
  if (out.length) { out[0].text = out[0].text.replace(/^[ \t\r\n\f]+/, ""); out[out.length - 1].text = out[out.length - 1].text.replace(/[ \t\r\f]+$/, ""); }
  return out.filter((r) => r.text);
}
export const plainText = (html: string) => htmlRuns(html).map((r) => r.text).join("");
