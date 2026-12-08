/* THE ACCOUNT SERVICE, RUN FOR REAL AGAINST AN IN-MEMORY STORE (native brief, part 5).

   proxy/accountworker.js is imported as it is deployed and driven with real Request
   objects. Its KV namespace is a Map, so nothing here touches the production service
   or anybody's data. What it proves:

   1. DATA ISOLATION. One account's credential reads, writes and deletes only that account.
   2. AUTHENTICATION. A wrong key, a malformed header, an ID alone: all refused alike.
   3. ORIGIN. A browser page from another site is refused. The native app, which sends no
      Origin, is accepted on the authenticated routes, where the credential is the proof.
   4. RATE LIMITS. Account creation (per address and overall), sign-in checks, reports.
   5. DELETION. DELETE /account leaves no key that belongs to the account: data, shares,
      push registration, reminders, queued messages, send status, and problem reports.

   Push sending is not exercised (it needs a real push service); the stored records are. */
import worker from '../../proxy/accountworker.js';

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
/* A real P-256 key pair, so pushConfigured() is true and the push routes run. */
const pair = await crypto.subtle.generateKey({name: "ECDSA", namedCurve: "P-256"}, true, ["sign", "verify"]);
const raw = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
const b64u = b=> Buffer.from(b).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
const env = {E26_ACCOUNTS: kv(), VAPID_PUBLIC_KEY: b64u(raw), VAPID_PRIVATE_KEY: jwk.d};

const WEB = "https://ichbleibhier.github.io";
let ipN = 1;
async function call(method, path, {body, cred, origin = WEB, ip, headers = {}} = {}){
  const h = {...headers};
  if(origin !== null) h.Origin = origin;
  if(cred) h.Authorization = "Bearer " + cred.id + "." + cred.key;
  h["CF-Connecting-IP"] = ip || ("10.0.0." + (ipN++ % 250));
  if(body !== undefined){ h["Content-Type"] = "application/json"; }
  const res = await worker.fetch(new Request("https://acct.example" + path, {method, headers: h,
    body: body === undefined ? undefined : (typeof body === "string" ? body : JSON.stringify(body))}), env);
  let j = null; try{ j = await res.json(); }catch(e){}
  return {status: res.status, j, acao: res.headers.get("Access-Control-Allow-Origin")};
}
const keysOf = id=> [...env.E26_ACCOUNTS.m.keys()].filter(k=> k.includes(id));
const reportsOf = id=> [...env.E26_ACCOUNTS.m.entries()]
  .filter(([k, v])=> k.startsWith("report:") && v.value.includes(id)).map(([k])=> k);

console.log("1 - CREATE, SIGN IN, AND EACH CREDENTIAL ONLY EVER REACHES ITS OWN ACCOUNT");
const A = (await call("POST", "/account", {body: {name: "Ann"}})).j;
const B = (await call("POST", "/account", {body: {name: "Bo"}})).j;
ck("two accounts created with an ID and a key", /^E26-/.test(A.id) && /^[a-f0-9]{32,64}$/.test(A.key) && B.id !== A.id, JSON.stringify(A));
ck("the key is stored only as a hash", !JSON.stringify([...env.E26_ACCOUNTS.m.values()]).includes(A.key));
ck("sign-in check accepts the right pair", (await call("POST", "/session", {body: {id: A.id, key: A.key}})).status === 200);
await call("PUT", "/data", {cred: A, body: {savedAt: 5, data: {who: "A"}}});
await call("PUT", "/data", {cred: B, body: {savedAt: 6, data: {who: "B"}}});
ck("A reads A's data", (await call("GET", "/data", {cred: A})).j.data.who === "A");
ck("B reads B's data", (await call("GET", "/data", {cred: B})).j.data.who === "B");
ck("A's ID with B's key is refused", (await call("GET", "/data", {cred: {id: A.id, key: B.key}})).status === 401);
ck("an ID with no key is refused", (await call("GET", "/data", {headers: {Authorization: "Bearer " + A.id}})).status === 401);
ck("a malformed header is refused", (await call("GET", "/data", {headers: {Authorization: "Basic abc"}})).status === 401);
ck("a wrong key and an unknown ID get the same answer at sign-in",
   (await call("POST", "/session", {body: {id: A.id, key: "f".repeat(32)}})).status === 401
   && (await call("POST", "/session", {body: {id: "E26-ZZZZ-ZZZZ", key: "f".repeat(32)}})).status === 401);

console.log("\n2 - ORIGIN: OTHER WEBSITES ARE REFUSED; THE NATIVE APP NEEDS NO FAKE ORIGIN");
ck("another website's page is refused, even with a valid credential",
   (await call("GET", "/data", {cred: A, origin: "https://evil.example"})).status === 403);
const nat = await call("GET", "/data", {cred: A, origin: null});
ck("the native app (no Origin) reads its data with the credential", nat.status === 200 && nat.j.data.who === "A", nat.status);
ck("and without a credential it is still refused", (await call("GET", "/data", {origin: null})).status === 401);
ck("a reply to no Origin grants no browser access to anybody", nat.acao !== "*", nat.acao);
const natNew = await call("POST", "/account", {origin: null, body: {name: "Phone"}});
ck("the native app can create an account", natNew.status === 201 && /^E26-/.test(natNew.j.id), natNew.status);

console.log("\n3 - RATE LIMITS");
{
  const ip = "192.0.2.7"; let last;
  for(let i = 0; i < 25; i++) last = await call("POST", "/account", {ip, body: {}});
  ck("account creation is capped per address", last.status === 429, last.status);
  let sess;
  for(let i = 0; i < 40; i++) sess = await call("POST", "/session", {ip: "192.0.2.8", body: {id: A.id, key: "e".repeat(32)}});
  ck("repeated failed sign-in checks from one address are slowed down", sess.status === 429, sess.status);
  ck("and the right key still works from elsewhere", (await call("POST", "/session", {body: {id: A.id, key: A.key}})).status === 200);
  let rep;
  for(let i = 0; i < 8; i++) rep = await call("POST", "/report", {cred: B, body: {text: "hello " + i}});
  ck("reports are capped per account", rep.status === 429, rep.status);
  const big = await call("POST", "/report", {cred: A, body: JSON.stringify({text: "x".repeat(300000)})});
  ck("an oversized report body is refused before it is parsed", big.status === 413, big.status);
}

console.log("\n4 - DELETE /account LEAVES NOTHING OF THE ACCOUNT BEHIND");
{
  const C = (await call("POST", "/account", {body: {name: "Cy"}})).j;
  await call("PUT", "/data", {cred: C, body: {savedAt: 1, data: {x: 1}}});
  const sh = await call("POST", "/share", {cred: C, body: {days: 7, data: {snap: 1}}});
  const sub = await call("POST", "/push/subscribe", {cred: C, body: {endpoint: "https://fcm.googleapis.com/fcm/send/abc", keys: {p256dh: "A".repeat(87), auth: "B".repeat(22)}}});
  await call("POST", "/push/schedule", {cred: C, body: {items: [{kind: "train", at: Date.now() + 3600e3, title: "Push A today", body: "Smith bench 105 lb"}]}});
  await env.E26_ACCOUNTS.put("pend:" + C.id, JSON.stringify([{title: "x"}]));
  await env.E26_ACCOUNTS.put("psend:" + C.id, JSON.stringify({status: 201}));
  await call("POST", "/report", {cred: C, body: {text: "my plan import failed"}});
  const before = keysOf(C.id).length + reportsOf(C.id).length;
  ck("the account had data, a share, push, a reminder, a queue, a status and a report",
     sh.status === 201 && sub.status === 200 && before >= 8, before + " keys " + JSON.stringify(keysOf(C.id)));
  const del = await call("DELETE", "/account", {cred: C});
  ck("delete answers ok", del.status === 200, del.status);
  ck("no key naming the account is left", keysOf(C.id).length === 0, JSON.stringify(keysOf(C.id)));
  ck("no problem report carrying the account is left", reportsOf(C.id).length === 0, JSON.stringify(reportsOf(C.id)));
  ck("the share link is dead", (await call("GET", "/share/" + sh.j.token)).status === 404);
  ck("the old push token reads nothing", (await call("GET", "/push/pending?t=" + sub.j.token)).status === 401);
  ck("the credential no longer works", (await call("GET", "/data", {cred: C})).status === 401);
  ck("the other accounts are untouched", (await call("GET", "/data", {cred: A})).j.data.who === "A"
     && (await call("GET", "/data", {cred: B})).j.data.who === "B");
}

console.log("\n9 - THE OWN DOMAIN (decision 21): getelement26.com, with and without www, is let in");
{
  for(const o of ["https://getelement26.com", "https://www.getelement26.com", "https://ichbleibhier.github.io"]){
    const r = await call("GET", "/data", {cred: A, origin: o});
    ck(o + " reads its data and the CORS header names it", r.status === 200 && r.acao === o, r.status + " " + r.acao);
  }
  const sh = await call("POST", "/share", {cred: A, origin: "https://getelement26.com", body: {days: 7, data: {snap: 1}}});
  ck("a share link can be made from the new site", sh.status === 201 && !!sh.j.token, sh.status);
  const open = sh.j && sh.j.token ? await call("GET", "/share/" + sh.j.token, {origin: "https://www.getelement26.com"}) : {status: 0};
  ck("and a coach opening it on www.getelement26.com can read it", open.status === 200, open.status);
  for(const o of ["https://getelement26.com.evil.example", "https://evilgetelement26.com", "http://getelement26.com"]){
    const r = await call("GET", "/data", {cred: A, origin: o});
    ck("a look-alike (" + o + ") is still refused", r.status === 403, r.status);
  }
}

console.log(bad ? ("BROKEN: " + bad) : "all good");
process.exit(bad ? 1 : 0);
