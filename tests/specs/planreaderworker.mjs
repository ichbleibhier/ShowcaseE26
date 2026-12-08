/* THE PLAN READER'S PROXY, RUN WITH NO NETWORK AND NO KEY (lane PI, owner decision 8).

   proxy/gemini-worker.js is imported as a module and its fetch() handler is called with
   real Request objects. Google is a stub: globalThis.fetch is replaced for the run, so
   nothing leaves this machine and no key exists. The rate limiter is a stub binding.

   What it pins down:
   1. the phone (no Origin) is let through and gets Google's answer verbatim;
   2. the web app's own origins still are;
   3. A BROWSER PAGE ON ANY OTHER SITE IS STILL REFUSED, and costs nothing upstream;
   4. the limits a script meets apply to the phone's path too: the per-address cap, the
      model allowlist, the body cap, POST only;
   5. CONTROL: the same request with a foreign Origin is refused, so 1 can fail. */
import worker from "../../proxy/gemini-worker.js";

let bad = 0;
const ck = (n, c, extra)=>{ console.log((c ? "  ok  " : "  BROKEN  ") + n + (c ? "" : " :: " + (extra || ""))); if(!c) bad++; };

const URL0 = "https://element26-gemini.example.workers.dev/";
const upstream = [];
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init)=>{
  upstream.push({url: String(url), init});
  return new Response(JSON.stringify({candidates: [{content: {parts: [{text: "{\"verdict\":\"ok\"}"}]}}]}),
    {status: 200, headers: {"Content-Type": "application/json"}});
};
const body = JSON.stringify({model: "gemini-3.6-flash", contents: [{role: "user", parts: [{text: "Mon: Bench 3x8"}]}]});
const req = (headers = {}, init = {})=> new Request(URL0, Object.assign({method: "POST", headers: Object.assign({"Content-Type": "application/json"}, headers), body}, init));
let allowCalls = 0;
const env = (ok = true)=> ({GEMINI_API_KEY: "test-key-not-real",
  PLAN_LIMIT: {limit: async ({key})=>{ allowCalls++; return {success: ok}; }}});

try{
  console.log("1 - THE PHONE APP (NO ORIGIN) IS LET THROUGH");
  {
    upstream.length = 0;
    const r = await worker.fetch(req(), env());
    const j = await r.json();
    ck("a POST with no Origin is answered 200", r.status === 200, r.status + " " + JSON.stringify(j));
    ck("with Google's answer verbatim", j.candidates && j.candidates[0].content.parts[0].text === "{\"verdict\":\"ok\"}", JSON.stringify(j));
    ck("it went upstream once, to the model asked for, with the key attached server-side",
       upstream.length === 1 && /models\/gemini-3\.6-flash:generateContent$/.test(upstream[0].url)
       && upstream[0].init.headers["x-goog-api-key"] === "test-key-not-real", JSON.stringify(upstream.map((u)=> u.url)));
    const sent = upstream[0] ? JSON.parse(upstream[0].init.body) : {model: "(nothing went upstream)"};
    ck("and the model field was taken off the body before forwarding", sent.model === undefined && Array.isArray(sent.contents), JSON.stringify(sent));
    ck("the model that answered is named", r.headers.get("X-E26-Model") === "gemini-3.6-flash", r.headers.get("X-E26-Model"));
  }

  console.log("\n2 - THE WEB APP'S ORIGINS STILL ARE");
  for(const o of ["https://ichbleibhier.github.io", "https://brother12334.github.io"]){
    const r = await worker.fetch(req({Origin: o}), env());
    ck(o + " is answered 200 and its CORS header names it", r.status === 200 && r.headers.get("Access-Control-Allow-Origin") === o, r.status);
  }

  console.log("\n2b - THE OWN DOMAIN (decision 21) IS LET IN, LOOK-ALIKES ARE NOT");
  for(const o of ["https://getelement26.com", "https://www.getelement26.com"]){
    const r = await worker.fetch(req({Origin: o}), env());
    ck(o + " is answered 200 and its CORS header names it", r.status === 200 && r.headers.get("Access-Control-Allow-Origin") === o, r.status);
  }
  for(const o of ["https://getelement26.com.evil.example", "http://getelement26.com", "https://xgetelement26.com"]){
    const r = await worker.fetch(req({Origin: o}), env());
    ck(o + " is refused", r.status === 403, r.status);
  }

  console.log("\n3 - A BROWSER PAGE ON ANOTHER SITE IS STILL REFUSED");
  {
    upstream.length = 0; allowCalls = 0;
    const r = await worker.fetch(req({Origin: "https://someone-else.example"}), env());
    const j = await r.json();
    ck("a foreign Origin gets 403 in Google's error shape", r.status === 403 && j.error && /Origin not allowed/.test(j.error.message), r.status + " " + JSON.stringify(j));
    ck("and it cost nothing: nothing went upstream and the limiter was not touched", upstream.length === 0 && allowCalls === 0, upstream.length + " " + allowCalls);
    const pre = await worker.fetch(new Request(URL0, {method: "OPTIONS", headers: {Origin: "https://someone-else.example"}}), env());
    ck("its preflight is not granted that origin", pre.status === 204 && pre.headers.get("Access-Control-Allow-Origin") === "null", pre.headers.get("Access-Control-Allow-Origin"));
    const r2 = await worker.fetch(req({Origin: "null"}), env());
    ck("an opaque \"null\" Origin (a sandboxed page, a file://) is refused too", r2.status === 403, r2.status);
  }

  console.log("\n4 - THE LIMITS A SCRIPT MEETS STILL APPLY ON THE PHONE'S PATH");
  {
    upstream.length = 0; allowCalls = 0;
    const r = await worker.fetch(req(), env(false));
    const j = await r.json();
    ck("over the per-address cap: 429 with the proxy's own words (the app tells it from a quota)",
       r.status === 429 && /too many plan reads/i.test(j.error.message) && upstream.length === 0 && allowCalls === 1, r.status + " " + JSON.stringify(j));
    const bad1 = await worker.fetch(new Request(URL0, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({model: "gemini-ultra-expensive", contents: []})}), env());
    ck("a model not on the list: 400, nothing upstream", bad1.status === 400 && upstream.length === 0, bad1.status);
    const big = await worker.fetch(new Request(URL0, {method: "POST", body: "x".repeat(14 * 1024 * 1024 + 1)}), env());
    ck("a body over the cap: 413", big.status === 413, big.status);
    const get = await worker.fetch(new Request(URL0, {method: "GET"}), env());
    ck("GET: 405", get.status === 405, get.status);
    const nokey = await worker.fetch(req(), {PLAN_LIMIT: env().PLAN_LIMIT});
    ck("no key configured: 500, nothing upstream", nokey.status === 500 && upstream.length === 0, nokey.status);
  }

  console.log("\n5 - CONTROL");
  {
    const a = await worker.fetch(req(), env());
    const b = await worker.fetch(req({Origin: "https://ichbleibhier.github.io.evil.example"}), env());
    ck("the identical request differs only by a look-alike foreign Origin, and that one is refused, so 1 can fail", a.status === 200 && b.status === 403, a.status + " " + b.status);
  }
}finally{ globalThis.fetch = realFetch; }
console.log(bad ? ("BROKEN: " + bad) : "all good");
process.exit(bad ? 1 : 0);
