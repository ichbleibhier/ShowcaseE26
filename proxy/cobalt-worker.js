/* COBALT: the voice of the people building Element 26, in the owner's pocket.

   Cobalt is how an AI working on this repo (Claude, mostly) reaches the owner: a Telegram
   bot that texts them, sends a spoken voice note in a deep, calm voice, and takes their
   answer back, typed or spoken. The account Worker also uses it to say that a user has
   filed a problem report. Owner decision #34: Telegram because it is free, the name
   Cobalt (element 27, the one after iron), a deep and calm voice.

   Everything here is free: Telegram's bot API costs nothing, and the voice (Deepgram Aura
   on Workers AI) and the transcription of the owner's spoken replies (Whisper on Workers
   AI) come out of Cloudflare's free daily allowance. On the free plan Cloudflare refuses
   work past that allowance rather than billing for it, and this Worker keeps itself well
   under it anyway (VOICE_CHARS_PER_DAY), falling back to text when the budget is spent.

   A separate Worker from the account service on purpose: it holds a Telegram token, and
   the account Worker holds everybody's training data. Neither should hold the other's.

   ROUTES
     GET  /            Setup page. Points Telegram's webhook at this Worker (idempotent,
                       and harmless to call: the target is always this Worker itself) and
                       says what is still missing.
     POST /telegram    Telegram's webhook. Only accepted with the secret header Telegram
                       was given at setup, and only messages from the owner's chat count.
     POST /ask         {text, voice?, urgent?, from?}   A question that wants an answer.
     POST /say         {text, voice?, urgent?, from?}   News that does not.
     POST /alert       {kind, tab, app}                 From the account Worker: a report.
     GET  /inbox?since=<ms>                             The owner's messages since then.
     GET  /inbox?unread=1&mark=1                        Those not yet read, then marked read.
     GET  /ask/<id>                                     One question and its answers.
   Every route but / and /telegram needs  Authorization: Bearer <COBALT_KEY>.

   BINDINGS (wrangler.cobalt.toml, or the Cloudflare dashboard)
     KV  COBALT          the inbox, questions, counters
     AI  AI              Workers AI
     secret TELEGRAM_TOKEN   from @BotFather
     secret COBALT_KEY       a long random password; what callers present
     var    OWNER_CHAT_ID    optional; otherwise the first chat to send /start claims it
     var    COBALT_VOICE     optional Aura speaker, default "zeus"; the owner's /voice pick wins */

const NAME = "Cobalt";
/* Aura 2 sounds far more like a person than Aura 1 (owner, 18 Dec: the first voice "doesn't
   sound realistic"); Aura 1 is kept as the fallback if Aura 2 refuses a request. */
const TTS_MODELS = ["@cf/deepgram/aura-2-en", "@cf/deepgram/aura-1"];
/* Deep male Aura 2 voices the owner can audition with /voices and pick with /voice <name>. */
const VOICES = ["zeus", "orion", "apollo", "atlas", "hyperion", "draco", "arcas", "orpheus"];
const STT_MODEL = "@cf/openai/whisper-large-v3-turbo";
const DEFAULT_VOICE = "zeus";

const MAX_TEXT = 3500;              // Telegram's own cap is 4096
const MAX_SPOKEN = 600;             // a voice note is a summary, not a reading of the text
const VOICE_CHARS_PER_DAY = 3000;   // Aura 2: about 8,200 of the 10,000 free daily neurons
const MESSAGES_PER_HOUR = 30;       // a runaway loop must not be able to flood the owner
const ALERTS_PER_HOUR = 6;          // report alerts; the rest are counted, not sent
const INBOX_DAYS = 30;

/* ---------- small helpers ---------- */

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json" } });

const hourKey = (p) => p + ":" + Math.floor(Date.now() / 3600000);
const dayKey = (p) => p + ":" + new Date().toISOString().slice(0, 10);

async function bump(env, key, ttl) {
  const n = (Number(await env.COBALT.get(key)) || 0) + 1;
  await env.COBALT.put(key, String(n), { expirationTtl: ttl });
  return n;
}

async function sha256hex(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/* Compare hashes, not the strings, so the comparison takes the same time whatever was sent. */
async function sameSecret(a, b) {
  if (!a || !b) return false;
  const [x, y] = await Promise.all([sha256hex(a), sha256hex(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}

/* The webhook secret is derived from COBALT_KEY, so there is one secret less to set up. */
const hookSecret = async (env) => (await sha256hex("telegram:" + env.COBALT_KEY)).slice(0, 48);

function newId() {
  const a = new Uint8Array(6);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function toBase64(buf) {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/* ---------- Telegram ---------- */

async function tg(env, method, body) {
  const isForm = body instanceof FormData;
  const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/${method}`, {
    method: "POST",
    headers: isForm ? undefined : { "content-type": "application/json" },
    body: isForm ? body : JSON.stringify(body),
  });
  const out = await res.json().catch(() => ({}));
  if (!out.ok) throw new Error(`telegram ${method}: ${out.description || res.status}`);
  return out.result;
}

async function ownerChat(env) {
  return env.OWNER_CHAT_ID || (await env.COBALT.get("owner")) || null;
}

/* ---------- the voice ---------- */

/* Speech for a text, as {bytes, type, name}, or null if there is no budget or it failed.
   Ogg/Opus first, which Telegram shows as a proper voice note; MP3 if that is refused. */
async function currentVoice(env) {
  return (await env.COBALT.get("voice")) || env.COBALT_VOICE || DEFAULT_VOICE;
}

/* What the voice reads: the message as a person would say it, without the bits that are for
   reading (the "from Claude" tag, links, code marks). */
function forSpeaking(text) {
  return text
    .replace(/\n*\(from [^)]*\)\s*$/, "")
    .replace(/https?:\/\/\S+/g, "the link")
    .replace(/[`*_#>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function speak(env, text, speaker) {
  if (!env.AI) return null;
  const clean = forSpeaking(text);
  const spoken = clean.length > MAX_SPOKEN ? clean.slice(0, MAX_SPOKEN).replace(/\s+\S*$/, "") + "..." : clean;
  const used = Number(await env.COBALT.get(dayKey("voice"))) || 0;
  if (used + spoken.length > VOICE_CHARS_PER_DAY) return null;

  speaker = speaker || (await currentVoice(env));
  const formats = [
    { opts: { encoding: "opus", container: "ogg" }, type: "audio/ogg", name: "cobalt.ogg" },
    { opts: {}, type: "audio/mpeg", name: "cobalt.mp3" },
  ];
  for (const model of TTS_MODELS) {
    for (const f of formats) {
      try {
        const out = await env.AI.run(model, { text: spoken, speaker, ...f.opts }, { returnRawResponse: true });
        const bytes = await (out instanceof Response ? out : new Response(out)).arrayBuffer();
        if (bytes.byteLength < 200) continue;
        await env.COBALT.put(dayKey("voice"), String(used + spoken.length), { expirationTtl: 172800 });
        return { bytes, type: f.type, name: f.name };
      } catch (e) { /* try the next format, then the next model */ }
    }
  }
  return null;
}

async function sendVoiceNote(env, chat, audio, replyTo, caption) {
  const form = new FormData();
  form.append("chat_id", String(chat));
  if (replyTo) form.append("reply_to_message_id", String(replyTo));
  if (caption) form.append("caption", caption);
  form.append("voice", new Blob([audio.bytes], { type: audio.type }), audio.name);
  return tg(env, "sendVoice", form);
}

async function hear(env, fileId) {
  const file = await tg(env, "getFile", { file_id: fileId });
  const res = await fetch(`https://api.telegram.org/file/bot${env.TELEGRAM_TOKEN}/${file.file_path}`);
  if (!res.ok) throw new Error("download " + res.status);
  const out = await env.AI.run(STT_MODEL, { audio: toBase64(await res.arrayBuffer()) });
  return String((out && out.text) || "").trim();
}

/* ---------- sending ---------- */

/* Sends one message (and its voice note) to the owner. Returns Telegram's message id. */
async function send(env, { text, voice = true, urgent = false, replyHint = false }) {
  const chat = await ownerChat(env);
  if (!chat) throw new Error("no owner yet: open the bot in Telegram and send /start");
  if ((await bump(env, hourKey("sent"), 7200)) > MESSAGES_PER_HOUR) throw new Error("hourly limit reached");

  const body = (urgent ? "URGENT\n" : "") + text + (replyHint ? "\n\n(Reply to this message to answer.)" : "");
  const msg = await tg(env, "sendMessage", {
    chat_id: chat,
    text: body.slice(0, 4096),
    disable_notification: false,
  });

  if (voice) {
    const audio = await speak(env, text);
    if (audio) {
      try { await sendVoiceNote(env, chat, audio, msg.message_id); } catch (e) { /* the text already arrived */ }
    }
  }
  return msg.message_id;
}

/* ---------- what the owner sends ---------- */

async function onUpdate(env, update) {
  const m = update.message;
  if (!m || !m.chat) return;
  const chat = String(m.chat.id);
  const owner = await ownerChat(env);
  const text = String(m.text || "").trim();

  if (!owner) {
    /* Claiming. The bot is new and its address is known only to the owner, so the first
       /start is theirs. Setting OWNER_CHAT_ID pins it and makes this branch unreachable. */
    if (/^\/start\b/.test(text)) {
      await env.COBALT.put("owner", chat);
      const hello = `Hey, I'm ${NAME}. I'll message you here when something on Element 26 needs you: a question only you can answer, a user with a problem, or news. Reply by text or by voice note, whichever is easier.`;
      await send(env, { text: hello });
    }
    return;
  }
  if (chat !== owner) return; // a private bot: everybody else is ignored, silently

  if (/^\/start\b/.test(text) || /^\/help\b/.test(text)) {
    await tg(env, "sendMessage", { chat_id: chat, text: `${NAME} here. Reply to any of my questions to answer it, or just write to me and whoever works on the app next will read it. /voices plays the voices I can use; /voice <name> picks one.` });
    return;
  }

  /* /voices: one short sample per voice, each captioned with its name, so the owner picks by ear. */
  if (/^\/voices\b/.test(text)) {
    await tg(env, "sendMessage", { chat_id: chat, text: `Here are ${VOICES.length} voices. Reply /voice and the name of the one you like, for example /voice ${VOICES[1]}.` });
    for (const v of VOICES) {
      const audio = await speak(env, `Hey, it's ${NAME}. This is what I'd sound like as ${v}.`, v);
      if (!audio) {
        await tg(env, "sendMessage", { chat_id: chat, text: "That's today's voice allowance used up. The rest tomorrow: send /voices again." });
        break;
      }
      await sendVoiceNote(env, chat, audio, null, v);
    }
    return;
  }

  const pick = text.match(/^\/voice\s+([a-z]+)/i);
  if (pick || /^\/voice\b/.test(text)) {
    const v = pick && pick[1].toLowerCase();
    if (!v || !VOICES.includes(v)) {
      await tg(env, "sendMessage", { chat_id: chat, text: `I'm ${await currentVoice(env)} right now. Send /voices to hear the others, then /voice and a name: ${VOICES.join(", ")}.` });
      return;
    }
    await env.COBALT.put("voice", v);
    const audio = await speak(env, `Done. This is my voice from now on.`, v);
    if (audio) await sendVoiceNote(env, chat, audio, m.message_id, `Voice: ${v}`);
    else await tg(env, "sendMessage", { chat_id: chat, text: `Done: I'm ${v} from now on.` });
    return;
  }

  let said = text;
  let spoken = false;
  if (!said && (m.voice || m.audio)) {
    try {
      said = await hear(env, (m.voice || m.audio).file_id);
      spoken = true;
    } catch (e) {
      await tg(env, "sendMessage", { chat_id: chat, text: "I couldn't make that voice note out. Could you type it?", reply_to_message_id: m.message_id });
      return;
    }
  }
  if (!said) said = m.caption || "";
  if (!said) return;

  const replyTo = m.reply_to_message ? await env.COBALT.get("tm:" + m.reply_to_message.message_id) : null;
  const at = Date.now();
  const entry = { at, text: said.slice(0, MAX_TEXT), voice: spoken, replyTo };
  await env.COBALT.put("in:" + String(at).padStart(15, "0") + ":" + newId(), JSON.stringify(entry), { expirationTtl: INBOX_DAYS * 86400 });

  if (replyTo) {
    const q = JSON.parse((await env.COBALT.get("q:" + replyTo)) || "null");
    if (q) {
      q.answers.push({ at, text: entry.text, voice: spoken });
      await env.COBALT.put("q:" + replyTo, JSON.stringify(q), { expirationTtl: INBOX_DAYS * 86400 });
    }
  }
  /* Say what was heard, so a voice note that was misheard can be corrected straight away. */
  const heard = spoken ? ` I heard: "${entry.text}"` : "";
  const ack = replyTo ? `Got it, I'll pass that on.${heard}` : `Got it. Claude will read this the next time it works on the app.${heard}`;
  await tg(env, "sendMessage", { chat_id: chat, text: ack, reply_to_message_id: m.message_id });
}

/* ---------- the setup page ---------- */

async function setupPage(env, origin) {
  const rows = [];
  const ok = (good, label, fix) => rows.push(`<li class="${good ? "ok" : "no"}">${good ? "Done" : "To do"}: ${label}${good || !fix ? "" : ` <span>${fix}</span>`}</li>`);
  ok(!!env.TELEGRAM_TOKEN, "Telegram bot token", "Add the secret TELEGRAM_TOKEN (from @BotFather).");
  ok(!!env.COBALT_KEY, "Cobalt key", `Add the secret COBALT_KEY. A fresh random one you can copy: <code>${newId()}${newId()}${newId()}${newId()}</code>`);
  ok(!!env.COBALT, "Storage", "Bind a KV namespace as COBALT.");
  ok(!!env.AI, "Voice", "Bind Workers AI as AI.");

  let hook = false;
  if (env.TELEGRAM_TOKEN && env.COBALT_KEY) {
    try {
      await tg(env, "setWebhook", { url: origin + "/telegram", secret_token: await hookSecret(env), allowed_updates: ["message"] });
      hook = true;
    } catch (e) { /* shown below */ }
  }
  ok(hook, "Telegram connected to this Worker", "Check the token, then reload this page.");
  const owner = env.COBALT ? await ownerChat(env) : null;
  ok(!!owner, "You, paired", "Open your bot in Telegram and send /start. Cobalt will say hello.");

  return new Response(`<!doctype html><meta name="viewport" content="width=device-width"><title>${NAME}</title>
<style>body{background:#0a0a0a;color:#ebe6dc;font:16px/1.5 system-ui;max-width:34rem;margin:3rem auto;padding:0 1rem}
h1{font-weight:800;letter-spacing:-.04em;font-size:3rem;margin:0}li{margin:.5rem 0}.ok{color:#9fd8b8}.no{color:#ebe6dc}span{color:#8c877e}code{color:#ebe6dc;word-break:break-all}</style>
<h1>cobalt.</h1><p>Setup</p><ul>${rows.join("")}</ul>`, { headers: { "content-type": "text/html; charset=utf-8" } });
}

/* ---------- routes ---------- */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (path === "/" && request.method === "GET") return setupPage(env, url.origin);

    if (path === "/telegram" && request.method === "POST") {
      if (!env.COBALT_KEY || !(await sameSecret(request.headers.get("X-Telegram-Bot-Api-Secret-Token"), await hookSecret(env)))) {
        return json({ error: "forbidden" }, 403);
      }
      const update = await request.json().catch(() => null);
      /* Answer Telegram at once; transcribing a voice note can take a few seconds. */
      const work = update ? onUpdate(env, update).catch(() => {}) : Promise.resolve();
      if (ctx && ctx.waitUntil) ctx.waitUntil(work); else await work;
      return json({ ok: true });
    }

    const auth = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!env.COBALT_KEY || !(await sameSecret(auth, env.COBALT_KEY))) return json({ error: "unauthorized" }, 401);
    if (!env.COBALT || !env.TELEGRAM_TOKEN) return json({ error: "not set up: open this Worker's address in a browser" }, 500);

    try {
      if ((path === "/ask" || path === "/say") && request.method === "POST") {
        const b = await request.json().catch(() => ({}));
        let text = String(b.text || "").trim().slice(0, MAX_TEXT);
        if (!text) return json({ error: "text is required" }, 400);
        if (b.from) text = `${text}\n\n(from ${String(b.from).slice(0, 60)})`;
        const asking = path === "/ask";
        const messageId = await send(env, { text, voice: b.voice !== false, urgent: !!b.urgent, replyHint: asking });
        if (!asking) return json({ ok: true });
        const id = newId();
        const ttl = INBOX_DAYS * 86400;
        await env.COBALT.put("q:" + id, JSON.stringify({ id, at: Date.now(), text, answers: [] }), { expirationTtl: ttl });
        await env.COBALT.put("tm:" + messageId, id, { expirationTtl: ttl });
        return json({ ok: true, id });
      }

      if (path === "/alert" && request.method === "POST") {
        const b = await request.json().catch(() => ({}));
        const kind = ["bug", "idea", "other"].includes(b.kind) ? b.kind : "bug";
        const n = await bump(env, hourKey("alerts"), 7200);
        if (n > ALERTS_PER_HOUR) return json({ ok: true, held: true });
        const where = b.tab ? ` from the ${String(b.tab).slice(0, 24)} screen` : "";
        const ver = b.app ? ` (app ${String(b.app).slice(0, 16)})` : "";
        const many = n === ALERTS_PER_HOUR ? " That's the sixth this hour, so I'll stay quiet about more until the hour is up." : "";
        const word = kind === "bug" ? "a problem" : kind === "idea" ? "an idea" : "a message";
        await send(env, { text: `A user just sent ${word}${where}${ver}. It's in the admin console.${many}`, voice: kind === "bug" });
        return json({ ok: true });
      }

      if (path === "/inbox" && request.method === "GET") {
        /* ?unread=1 starts where the last ?mark=1 left off, so every session sees each of the
           owner's messages once without having to remember anything itself. */
        const unread = url.searchParams.get("unread") === "1";
        const since = unread ? Number(await env.COBALT.get("readUntil")) || 0 : Number(url.searchParams.get("since")) || 0;
        const out = [];
        let cursor;
        do {
          const page = await env.COBALT.list({ prefix: "in:", cursor, limit: 1000 });
          for (const k of page.keys) {
            const at = Number(k.name.split(":")[1]);
            if (at > since) out.push(k.name);
          }
          cursor = page.list_complete ? null : page.cursor;
        } while (cursor);
        const messages = [];
        for (const k of out.slice(-100)) {
          const v = await env.COBALT.get(k);
          if (v) messages.push(JSON.parse(v));
        }
        if (url.searchParams.get("mark") === "1" && messages.length) {
          await env.COBALT.put("readUntil", String(messages[messages.length - 1].at));
        }
        return json({ messages });
      }

      const q = path.match(/^\/ask\/([0-9a-f]{12})$/);
      if (q && request.method === "GET") {
        const v = await env.COBALT.get("q:" + q[1]);
        return v ? json(JSON.parse(v)) : json({ error: "not found" }, 404);
      }
    } catch (e) {
      return json({ error: String(e.message || e) }, 502);
    }
    return json({ error: "not found" }, 404);
  },
};
