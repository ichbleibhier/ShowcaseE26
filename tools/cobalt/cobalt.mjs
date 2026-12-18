#!/usr/bin/env node
/* Talk to the owner through Cobalt (proxy/cobalt-worker.js): Telegram text plus a voice note.

     node tools/cobalt/cobalt.mjs ask "Should X go live today?" [--wait 30] [--urgent] [--no-voice]
     node tools/cobalt/cobalt.mjs say "The release is live." [--urgent] [--no-voice]
     node tools/cobalt/cobalt.mjs inbox [--hours 72]
     node tools/cobalt/cobalt.mjs unread [--quiet]      new since the last unread, then marked read
     node tools/cobalt/cobalt.mjs answer <id>

   Where it sends: COBALT_URL, else the address in tools/cobalt/url.txt.
   The key: COBALT_KEY. In a Claude cloud session the key is saved on the environment as a
   network secret for Cobalt's host, and the session's proxy adds it to the request, so the
   script never sees it and sends a placeholder. When and how to use this: AGENTS.md. */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

/* Node's own fetch ignores HTTPS_PROXY unless told; cloud sessions go out through one. */
if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY) {
  const r = spawnSync(process.execPath, process.argv.slice(1), { stdio: "inherit", env: { ...process.env, NODE_USE_ENV_PROXY: "1", NODE_NO_WARNINGS: "1" } });
  process.exit(r.status ?? 1);
}

const here = path.dirname(fileURLToPath(import.meta.url));
const fileUrl = (() => { try { return fs.readFileSync(path.join(here, "url.txt"), "utf8").trim(); } catch { return ""; } })();
const BASE = (process.env.COBALT_URL || fileUrl).replace(/\/+$/, "");
const KEY = process.env.COBALT_KEY || "placeholder-the-proxy-adds-the-real-key";

const [cmd, ...rest] = process.argv.slice(2);
const flag = (name) => rest.includes("--" + name);
const opt = (name, d) => { const i = rest.indexOf("--" + name); return i > -1 ? rest[i + 1] : d; };
const words = rest.filter((a, i) => !a.startsWith("--") && !(i > 0 && ["--wait", "--hours"].includes(rest[i - 1]))).join(" ").trim();

function die(msg) { console.error(msg); process.exit(1); }
if (!BASE) die("Cobalt is not set up yet: no COBALT_URL and no tools/cobalt/url.txt. See docs/cobalt/SETUP.md.");

async function call(method, p, body) {
  const res = await fetch(BASE + p, {
    method,
    headers: { Authorization: "Bearer " + KEY, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) die(`Cobalt said ${res.status}: ${data.error || "no reason given"}`);
  return data;
}

const from = process.env.COBALT_FROM || "Claude";
const show = (m) => `${new Date(m.at).toISOString().replace("T", " ").slice(0, 16)} UTC${m.voice ? " (voice)" : ""}${m.replyTo ? ` [answer to ${m.replyTo}]` : ""}: ${m.text}`;

if (cmd === "ask" || cmd === "say") {
  if (!words) die(`Usage: cobalt.mjs ${cmd} "message"`);
  const r = await call("POST", "/" + cmd, { text: words, voice: !flag("no-voice"), urgent: flag("urgent"), from });
  if (cmd === "say") { console.log("Sent."); process.exit(0); }
  console.log(`Asked. Question id: ${r.id}`);
  const minutes = Number(opt("wait", 0));
  if (minutes > 0) {
    const until = Date.now() + minutes * 60000;
    while (Date.now() < until) {
      await new Promise((ok) => setTimeout(ok, 20000));
      const q = await call("GET", "/ask/" + r.id);
      if (q.answers && q.answers.length) { q.answers.forEach((a) => console.log("ANSWER: " + show(a))); process.exit(0); }
    }
    console.log(`No answer within ${minutes} minutes. Check later with: node tools/cobalt/cobalt.mjs answer ${r.id}`);
  }
} else if (cmd === "inbox") {
  const since = Date.now() - Number(opt("hours", 72)) * 3600000;
  const { messages } = await call("GET", "/inbox?since=" + since);
  if (!messages.length) console.log("No messages from the owner in that time.");
  messages.forEach((m) => console.log(show(m)));
} else if (cmd === "unread") {
  /* Each message once: shows what came in since the last `unread`, then marks it read.
     The session-start hook runs this, so a new session opens with the owner's messages. */
  const { messages } = await call("GET", "/inbox?unread=1&mark=1");
  if (!messages.length) { if (!flag("quiet")) console.log("No new messages from the owner."); process.exit(0); }
  console.log(`NEW MESSAGES FROM THE OWNER, sent through Cobalt (${messages.length}). Read them and act on them; record decisions in docs/native/OWNER-DECISIONS.md:`);
  messages.forEach((m) => console.log("- " + show(m)));
} else if (cmd === "answer") {
  if (!words) die("Usage: cobalt.mjs answer <id>");
  const q = await call("GET", "/ask/" + words);
  console.log("QUESTION: " + q.text);
  if (!q.answers.length) console.log("No answer yet.");
  q.answers.forEach((a) => console.log("ANSWER: " + show(a)));
} else {
  die("Commands: ask, say, inbox, unread, answer. See the top of tools/cobalt/cobalt.mjs.");
}
