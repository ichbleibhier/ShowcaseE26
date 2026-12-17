/* WHAT CHANGED (index.html openWhatsNew / whatsNewHTML / markNewsSeen).

   The web keeps its release notes in NEWS, a list of {k: heading, s: paragraphs}, and the version
   those notes are about in NEWS_FOR. Both are read off the engine rather than retyped, so the
   phone's "What changed" cannot drift from the web's and a note written once is carried by both.

   Two deliberate differences from the web, each for a reason the web does not have:

   1. The "Element 26 is moving" entry is dropped. It tells a reader on the website to download
      their data because the app is moving to the App Store, and on a phone that has come from the
      App Store it is at best confusing and at worst false. Dropped by heading, not by position,
      so re-ordering NEWS cannot drop the wrong one. (The web's separate move notice, openMoveNotice,
      is owner decision 11 and is not built here either.)

   2. The web's closing card offers "Build me a plan". The phone's plan builder is a different
      screen on a different tab, so the caller is handed the fact that the offer exists and decides,
      rather than this file reaching across the app.

   NEWS_FOR is the version the NOTES are about. It is not the build you are running, which comes
   from the app's own manifest; both are shown, because on the phone they are rarely the same. */
import { createEngine } from "@element26/core";
import { htmlRuns, type Run } from "../../lib/richtext";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

export interface NewsSection { n: number; head: string; paras: Run[][] }
export interface NewsFacts { version: string; sections: NewsSection[] }

/* the one entry that does not belong on a phone, matched on its own words */
const WEB_ONLY = /^element 26 is moving$/i;

function engine(): Any {
  try { return createEngine({}) as Any; } catch { return {}; }
}

export function newsFacts(): NewsFacts {
  const E = engine();
  const version = String(E.NEWS_FOR || "");
  const raw = Array.isArray(E.NEWS) ? E.NEWS : [];
  const sections: NewsSection[] = [];
  for (const x of raw) {
    const head = String((x && x.k) || "");
    if (!head || WEB_ONLY.test(head.trim())) continue;
    const paras = (Array.isArray(x.s) ? x.s : [])
      .map((line: Any) => htmlRuns(String(line || "")))
      .filter((runs: Run[]) => runs.length);
    if (!paras.length) continue;
    sections.push({ n: sections.length + 1, head, paras });
  }
  return { version, sections };
}

/* The web reopens its page when NEWS_FOR changes and not when the build number does; the phone
   keeps the same mark in the same field, so a reader who has seen the notes on one surface is not
   shown them again on the other. */
export function newsSeen(st: Any): boolean {
  const E = engine();
  return !!st && String(st.seenNews || "") === String(E.NEWS_FOR || "");
}

export function markNewsSeen(st: Any): Any {
  const E = engine();
  return { ...(st || {}), seenNews: String(E.NEWS_FOR || "") };
}
