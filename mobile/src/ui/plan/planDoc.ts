/* THE PLAN AS A DOCUMENT (lane FG): the web's downloadPlanDoc. The document is the engine's buildPlanHTML (the
   web's own), saved the way the web saves it: an HTML page with a byte-order mark and a .doc name, which Word,
   Pages and Google Docs open as a document. The phone hands it to the share sheet (Save to Files, Mail,
   AirDrop, Print) through ui/data/files.ts, as the backup file goes. */
import { createEngine, type State } from "@element26/core";
import type { OutFile } from "../data/model";
import { slugOf } from "../data/model";

export function planDocFile(st: State, who: string | null | undefined, now: number): OutFile {
  const e = createEngine({ profileName: () => String(who || "").trim() || "Me" }, { nowMs: () => now });
  e.setState(JSON.parse(JSON.stringify(st || {})) as State);
  return {
    name: "training-programme-" + slugOf(who) + "-" + e.todayStr() + ".doc",
    text: "﻿" + e.buildPlanHTML(),
    mime: "application/msword", uti: "com.microsoft.word.doc",
  };
}
