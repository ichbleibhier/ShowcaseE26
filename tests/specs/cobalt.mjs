/* COBALT, the owner's Telegram messenger (proxy/cobalt-worker.js), run for real against a
   pretend Telegram, an in-memory store and a pretend Workers AI. Nothing leaves the machine:
   the global fetch is replaced before the Worker is called, and any request it did not
   expect fails the spec.

   What it proves:
   1. LOCKED. Every route but the setup page and Telegram's webhook needs the key. The
      webhook needs the secret Telegram was given, and strangers' messages are ignored.
   2. PAIRING. The first /start claims the bot, and nobody after can take it over.
   3. ASKING. A question arrives as text plus a voice note, and the owner's reply (typed,
      or spoken and transcribed) comes back on the question and in the inbox.
   4. LIMITS. The daily voice budget falls back to text; the hourly cap stops a flood.
   5. REPORTS. The account Worker's alert says kind, screen and version, never the text,
      and the account Worker still files a report when Cobalt is down or not there. */
import cobalt from '../../proxy/cobalt-worker.js';
import account from '../../proxy/accountworker.js';

let bad = 0;
const ck = (n, c, extra)=>{ console.log((c ? "  ok  " : "  BROKEN  ") + n + (c ? "" : " :: " + (extra || ""))); if(!c) bad++; };

function kv(){
  const m = new Map();
  return {
    m,
    async get(k){ const v = m.get(k); return v ? v.value : null; },
    async put(k, value, o = {}){ m.set(k, {value: String(value), metadata: o.metadata || null}); },
    async delete(k){ m.delete(k); },
    async list({prefix = "", limit = 1000, cursor} = {}){
      const all = [...m.keys()].filter(k=> k.startsWith(prefix)).sort();
      const start = cursor ? Number(cursor) : 0;
      const keys = all.slice(start, start + limit).map(name=> ({name, metadata: m.get(name).metadata}));
      const done = start + limit >= all.length;
      return {keys, list_complete: done, cursor: done ? undefined : String(start + limit)};
    }
  };
}

/* ---- pretend Telegram ---- */
const sent = [];        // every Bot API call: {method, body}
let nextMsg = 100;
let webhook = null;
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init = {})=>{
  const url = typeof input === "string" ? input : input.url;
  const m = url.match(/^https:\/\/api\.telegram\.org\/bot([^/]+)\/(\w+)$/);
  if(m){
    let body = init.body;
    if(body instanceof FormData){ const o = {}; for(const [k, v] of body.entries()) o[k] = v; body = o; }
    else body = JSON.parse(body || "{}");
    sent.push({method: m[2], body});
    if(m[2] === "setWebhook"){ webhook = body; return Response.json({ok: true, result: true}); }
    if(m[2] === "getFile") return Response.json({ok: true, result: {file_path: "voice/1.oga"}});
    return Response.json({ok: true, result: {message_id: nextMsg++}});
  }
  if(/^https:\/\/api\.telegram\.org\/file\//.test(url)) return new Response(new Uint8Array(4000));
  throw new Error("unexpected network call in spec: " + url);
};

/* ---- pretend Workers AI ---- */
const ai = {
  calls: [],
  async run(model, input){
    this.calls.push({model, input});
    if(model.includes("whisper")) return {text: "yes, ship it on friday"};
    return new Response(new Uint8Array(3000));
  }
};

const KEY = "test-key-" + "x".repeat(30);
const env = {COBALT: kv(), AI: ai, TELEGRAM_TOKEN: "123:abc", COBALT_KEY: KEY};
const ORIGIN = "https://element26-cobalt.example.workers.dev";

async function call(method, path, {body, key = KEY, headers = {}} = {}){
  const h = {"content-type": "application/json", ...headers};
  if(key) h.Authorization = "Bearer " + key;
  const res = await cobalt.fetch(new Request(ORIGIN + path, {method, headers: h, body: body ? JSON.stringify(body) : undefined}), env);
  let data = null;
  try { data = await res.clone().json(); } catch(e) { data = await res.text(); }
  return {status: res.status, data};
}

console.log("\n1. SETUP AND LOCKS");
{
  const page = await call("GET", "/", {key: null});
  ck("the setup page opens without a key", page.status === 200 && /cobalt\./.test(page.data));
  ck("and points Telegram at this Worker's own /telegram", webhook && webhook.url === ORIGIN + "/telegram", JSON.stringify(webhook));
  ck("with a secret token", webhook && typeof webhook.secret_token === "string" && webhook.secret_token.length >= 32);
  ck("and says pairing is still to do", /To do: You, paired/.test(page.data));

  ck("asking without the key is refused", (await call("POST", "/ask", {key: null, body: {text: "hi"}})).status === 401);
  ck("asking with a wrong key is refused", (await call("POST", "/ask", {key: KEY + "y", body: {text: "hi"}})).status === 401);
  ck("the inbox without the key is refused", (await call("GET", "/inbox", {key: null})).status === 401);
  const hook = await call("POST", "/telegram", {key: null, body: {message: {chat: {id: 1}, text: "/start"}}});
  ck("Telegram's webhook without its secret is refused", hook.status === 403);
  ck("and nobody got to claim the bot through it", !(await env.COBALT.get("owner")));
  const early = await call("POST", "/ask", {body: {text: "anyone there?"}});
  ck("asking before anyone has paired says so", early.status === 502 && /start/.test(early.data.error), JSON.stringify(early.data));
}

const tgSays = async (message)=> cobalt.fetch(new Request(ORIGIN + "/telegram", {
  method: "POST",
  headers: {"content-type": "application/json", "X-Telegram-Bot-Api-Secret-Token": webhook.secret_token},
  body: JSON.stringify({update_id: 1, message})
}), env);

console.log("\n2. PAIRING");
{
  sent.length = 0;
  await tgSays({message_id: 1, chat: {id: 555}, text: "/start"});
  ck("the first /start claims the bot", (await env.COBALT.get("owner")) === "555");
  ck("and Cobalt says hello by name", sent.some((s)=> s.method === "sendMessage" && /Cobalt/.test(s.body.text)));
  ck("with a voice note", sent.some((s)=> s.method === "sendVoice"));
  sent.length = 0;
  await tgSays({message_id: 2, chat: {id: 999}, text: "/start"});
  ck("a stranger's /start changes nothing", (await env.COBALT.get("owner")) === "555");
  ck("and gets no answer", sent.length === 0, JSON.stringify(sent));
  await tgSays({message_id: 3, chat: {id: 999}, text: "what's the admin token"});
  ck("a stranger's message is not stored", ![...env.COBALT.m.keys()].some((k)=> k.startsWith("in:")));
  const page = await call("GET", "/", {key: null});
  ck("the setup page now says paired", /Done: You, paired/.test(page.data));
}

console.log("\n3. ASKING AND ANSWERING");
let qid;
{
  sent.length = 0; ai.calls.length = 0;
  const r = await call("POST", "/ask", {body: {text: "Should the new History page go live today?", from: "Claude"}});
  qid = r.data.id;
  ck("a question returns an id", r.status === 200 && /^[0-9a-f]{12}$/.test(qid || ""), JSON.stringify(r.data));
  const text = sent.find((s)=> s.method === "sendMessage");
  ck("it reaches the owner's chat", text && String(text.body.chat_id) === "555");
  ck("says who is asking and how to answer", text && /from Claude/.test(text.body.text) && /Reply to this message/.test(text.body.text));
  const voice = sent.find((s)=> s.method === "sendVoice");
  ck("and a voice note follows, as a reply to it", voice && voice.body.reply_to_message_id === String(nextMsg - 2));
  const tts = ai.calls.find((c)=> c.model.includes("aura"));
  ck("spoken in the deep, calm voice (zeus, by default)", tts && tts.input.speaker === "zeus", JSON.stringify(tts && tts.input));
  ck("on the newer, more natural model (Aura 2)", tts && tts.model === "@cf/deepgram/aura-2-en", tts && tts.model);
  ck("reading the question without the 'from Claude' tag", tts && !/from Claude/.test(tts.input.text), tts && tts.input.text);
  ck("the voice reads the question, not the reply hint", tts && !/Reply to this message/.test(tts.input.text));

  const askedMsg = text ? nextMsg - 2 : 0;
  sent.length = 0;
  await tgSays({message_id: 10, chat: {id: 555}, text: "Yes, go", reply_to_message: {message_id: askedMsg}});
  const q = await call("GET", "/ask/" + qid);
  ck("a typed reply lands on the question", q.data.answers && q.data.answers[0] && q.data.answers[0].text === "Yes, go", JSON.stringify(q.data));
  ck("and Cobalt says he got it", sent.some((s)=> s.method === "sendMessage" && /Got it/.test(s.body.text)));

  sent.length = 0;
  await tgSays({message_id: 11, chat: {id: 555}, voice: {file_id: "F1", duration: 3}});
  const inbox = await call("GET", "/inbox?since=0");
  const spoken = inbox.data.messages.find((m)=> m.voice);
  ck("a voice-note reply is transcribed into the inbox", spoken && spoken.text === "yes, ship it on friday", JSON.stringify(inbox.data));
  ck("and Cobalt repeats what he heard, so a mishearing can be fixed", sent.some((s)=> /I heard: "yes, ship it on friday"/.test(s.body.text || "")));
  ck("the inbox holds both replies", inbox.data.messages.length === 2);
  const later = await call("GET", "/inbox?since=" + (Date.now() + 1000));
  ck("and nothing newer than now", later.data.messages.length === 0);

  const first = await call("GET", "/inbox?unread=1&mark=1");
  ck("unread gives both replies the first time", first.data.messages.length === 2);
  ck("and nothing the second time", (await call("GET", "/inbox?unread=1&mark=1")).data.messages.length === 0);
  await tgSays({message_id: 12, chat: {id: 555}, text: "Also, the timer sound is too loud"});
  const fresh = await call("GET", "/inbox?unread=1&mark=1");
  ck("a message that answers nothing still reaches Claude", fresh.data.messages.length === 1 && fresh.data.messages[0].text === "Also, the timer sound is too loud" && !fresh.data.messages[0].replyTo);
  ck("and Cobalt tells the owner Claude will read it", sent.some((s)=> /Claude will read this/.test(s.body.text || "")));
  ck("the full inbox still has all three", (await call("GET", "/inbox?since=0")).data.messages.length === 3);

  sent.length = 0;
  const say = await call("POST", "/say", {body: {text: "The release is live.", voice: false}});
  ck("/say sends news without a reply hint or a voice note", say.status === 200 && !/Reply to/.test(sent[0].body.text) && !sent.some((s)=> s.method === "sendVoice"));
  ck("an empty message is refused", (await call("POST", "/ask", {body: {text: "  "}})).status === 400);
}

console.log("\n3b. PICKING A VOICE");
{
  sent.length = 0; ai.calls.length = 0;
  await tgSays({message_id: 20, chat: {id: 555}, text: "/voices"});
  const notes = sent.filter((s)=> s.method === "sendVoice");
  ck("/voices sends a sample per voice, captioned with its name", notes.length === 8 && notes.every((n)=> typeof n.body.caption === "string" && n.body.caption.length > 0), notes.map((n)=> n.body.caption).join(","));
  ck("each in its own voice", new Set(ai.calls.map((c)=> c.input.speaker)).size === 8);
  sent.length = 0; ai.calls.length = 0;
  await tgSays({message_id: 21, chat: {id: 555}, text: "/voice Apollo"});
  ck("/voice apollo picks it", (await env.COBALT.get("voice")) === "apollo");
  ck("and answers in the new voice", ai.calls.some((c)=> c.input.speaker === "apollo") && sent.some((s)=> s.method === "sendVoice"));
  ai.calls.length = 0;
  await call("POST", "/say", {body: {text: "Testing the new voice."}});
  ck("every message after that uses it", ai.calls.length && ai.calls.every((c)=> c.input.speaker === "apollo"));
  sent.length = 0;
  await tgSays({message_id: 22, chat: {id: 555}, text: "/voice gandalf"});
  ck("an unknown name changes nothing and lists the choices", (await env.COBALT.get("voice")) === "apollo" && sent.some((s)=> /zeus, orion/.test(s.body.text || "")));
  await tgSays({message_id: 23, chat: {id: 999}, text: "/voice zeus"});
  ck("a stranger cannot change it", (await env.COBALT.get("voice")) === "apollo");
  await env.COBALT.delete("voice:" + new Date().toISOString().slice(0, 10));
}

console.log("\n4. LIMITS");
{
  const day = "voice:" + new Date().toISOString().slice(0, 10);
  await env.COBALT.put(day, "2990");
  sent.length = 0;
  await call("POST", "/say", {body: {text: "Long news. ".repeat(10)}});
  ck("when the day's voice budget is spent, the text still goes", sent.some((s)=> s.method === "sendMessage"));
  ck("but no voice note", !sent.some((s)=> s.method === "sendVoice"));
  await env.COBALT.put("sent:" + Math.floor(Date.now() / 3600000), "30");
  const flood = await call("POST", "/say", {body: {text: "again"}});
  ck("the hourly cap stops a flood", flood.status === 502 && /limit/.test(flood.data.error), JSON.stringify(flood.data));
  await env.COBALT.delete("sent:" + Math.floor(Date.now() / 3600000));
}

console.log("\n5. USER REPORTS");
{
  sent.length = 0;
  const r = await call("POST", "/alert", {body: {kind: "bug", tab: "plan", app: "2026.12.18.1"}});
  const msg = sent.find((s)=> s.method === "sendMessage");
  ck("an alert tells the owner a user sent a problem", r.status === 200 && msg && /A user just sent a problem from the plan screen \(app 2026\.12\.18\.1\)/.test(msg.body.text), msg && msg.body.text);

  /* The account Worker, wired to Cobalt through a pretend service binding. */
  const acctEnv = {E26_ACCOUNTS: kv(), COBALT_KEY: KEY, COBALT_SERVICE: {fetch: (req)=> cobalt.fetch(req, env)}};
  const created = await account.fetch(new Request("https://acct.example/account", {method: "POST", headers: {"CF-Connecting-IP": "10.9.9.9", "content-type": "application/json"}, body: JSON.stringify({name: "Sam"})}), acctEnv);
  const cred = await created.json();
  const report = (e)=> {
    const waits = [];
    const res = account.fetch(new Request("https://acct.example/report", {method: "POST", headers: {Authorization: "Bearer " + cred.id + "." + cred.key, "content-type": "application/json"},
      body: JSON.stringify({kind: "bug", text: "The timer froze at 0:42 and my email is sam@example.com", tab: "workout", app: "2026.12.18.1"})}), e, {waitUntil: (p)=> waits.push(p)});
    return res.then(async (r)=> { await Promise.all(waits); return r; });
  };
  sent.length = 0;
  const filed = await report(acctEnv);
  const alert = sent.find((s)=> s.method === "sendMessage");
  ck("a real report still files", filed.status === 201);
  ck("and Cobalt tells the owner", alert && /a problem from the workout screen/.test(alert.body.text), alert && alert.body.text);
  ck("without the user's words, email or account", alert && !/timer|sam@|Sam|42/.test(alert.body.text) && !alert.body.text.includes(cred.id));

  const downEnv = {...acctEnv, COBALT_SERVICE: {fetch: async ()=> { throw new Error("down"); }}};
  ck("a report still files when Cobalt is down", (await report(downEnv)).status === 201);
  const noneEnv = {E26_ACCOUNTS: acctEnv.E26_ACCOUNTS};
  ck("and when Cobalt was never set up", (await report(noneEnv)).status === 201);
}

globalThis.fetch = realFetch;
console.log(bad ? ("BROKEN: " + bad) : "all good");
process.exit(bad ? 1 : 0);
