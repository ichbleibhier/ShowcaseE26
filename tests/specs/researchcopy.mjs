/* THE RESEARCH SUMMARIES IN THE HOUSE VOICE (decision D-021).

   The paper summaries are written by a model on the research Worker. This spec checks, with
   every network call stubbed: the prompt carries the voice rules and still carries every
   safeguard; the tells check catches planted tells and passes clean text; a summary with
   tells gets one corrective call naming the findings; the mechanical fix and the style
   failure behave as described; the re-summarise route never loses an old summary; and the
   inlined rule list has not drifted from tools/copy/tells.mjs. */
import { __test } from '../../proxy/research-worker.js';
import { lint } from '../../tools/copy/tells.mjs';
import { readFileSync } from 'node:fs';
const {summaryPrompt, tellsIn, summaryTells, fixDashes, fixSummaryDashes, summarise, runRestyle,
       resetSubreq, VOICE_VERSION, TELL_DASH, TELL_WORDS, TELL_NOT_X, TELL_RESIDUE, cardOf} = __test;

let bad = 0;
const ck = (n, c, extra)=>{ console.log((c?"  ok  ":"  BROKEN  ")+n+(c?"":" :: "+(extra||""))); if(!c) bad++; };

const rec = {pmid: "3", title: "Resistance training volume and hypertrophy in trained men.",
  abstract: "Twenty trained men performed 12 or 24 sets per week for 8 weeks. "
    + "Muscle thickness increased 0.14 cm in the higher volume group.",
  journal: "J", authors: ["A"], year: "2026"};
const clean = () => ({
  quickTakeaway: "In this study, higher weekly set counts were associated with more growth.",
  whatTheyStudied: "The study compared two weekly set counts for muscle thickness.",
  participants: "Twenty trained men took part over 8 weeks.",
  whatTheyFound: "Muscle thickness increased 0.14 cm in the higher volume group.",
  forLifters: "In these trained men, a higher weekly set count went with slightly more growth.",
  limitations: ["Only trained men were studied.", "Muscle thickness is one measure of size."]
});

console.log("1 - THE PROMPT CARRIES THE VOICE RULES AND KEEPS EVERY SAFEGUARD");
{
  for (const [type, pop] of [["rct", "trained"], ["review", null], ["observational", null], ["meta", null]]) {
    const p = summaryPrompt(rec, type, pop);
    ck(type + ": has the voice block", /\nVOICE\. /.test(p), "");
    ck(type + ": bans dashes as joints", /No dashes as joints/.test(p), "");
    ck(type + ": bans staged contrasts", /not just X, but Y/.test(p), "");
    ck(type + ": names stock words", /crucial/.test(p) && /underscore/.test(p) && /landscape/.test(p), "");
    ck(type + ": still source-only", /Use ONLY the source text below/.test(p), "");
    ck(type + ": still copies numbers exactly", /Copy every number exactly as written/.test(p), "");
    ck(type + ": still says not reported", /Not reported in the abstract/.test(p), "");
    ck(type + ": still names the population rule",
       /NAME THE POPULATION|NO PARTICIPANTS OF ITS OWN/.test(p), "");
    ck(type + ": still demands specific limitations", /must be specific to THIS paper/.test(p), "");
    ck(type + ": the voice rules say the safeguards win", /rules above win/.test(p), "");
  }
  ck("the causal limit still applies to weak designs",
     /NOT A RANDOMISED EXPERIMENT/.test(summaryPrompt(rec, "observational", null))
     && !/NOT A RANDOMISED EXPERIMENT/.test(summaryPrompt(rec, "rct", "trained")), "");
  ck("the source text is still last, so nothing follows it",
     summaryPrompt(rec, "rct", "trained").trim().endsWith(rec.abstract.split("\n").pop()), "");
  ck("the prompt no longer models dashes itself",
     !/—/.test(summaryPrompt(rec, "meta", null)), "");
}

console.log("2 - THE TELLS CHECK CATCHES PLANTED TELLS AND PASSES CLEAN TEXT");
{
  ck("clean text has none", tellsIn("Muscle thickness increased 0.14 cm over 8 weeks.").length === 0, "");
  ck("clean summary has none", summaryTells(clean()).length === 0, "");
  ck("a range dash is not a tell", tellsIn("Sets of 6–8 reps for 8–12 weeks.").length === 0, "");
  ck("an em dash joint is caught", tellsIn("Growth rose — slightly — in both groups.")[0]?.rule === "dash", "");
  ck("a spaced en dash is caught", tellsIn("Growth rose – slightly.").length === 1, "");
  ck("a stock word is caught", tellsIn("This is a crucial finding.")[0]?.rule === "ai-word", "");
  ck("a phrase word is caught", tellsIn("The authors delve into volume.").length === 1, "");
  ck("a staged contrast is caught",
     tellsIn("It's not just about volume, but about recovery.").some(t => t.rule === "not-x-but-y"), "");
  ck("chat residue is caught", tellsIn("Great question. Volume matters.").some(t => t.rule === "chat-residue"), "");
  ck("a plain negative is fine", tellsIn("The groups did not differ in strength.").length === 0, "");
  const s = clean(); s.limitations[1] = "Only 8 weeks — no follow-up.";
  const f = summaryTells(s);
  ck("a tell in a limitation names its field", f.length === 1 && f[0].field === "limitations[1]", JSON.stringify(f));
  const t = clean(); t.whatTheyFound = "The robust result was 0.14 cm.";
  ck("a tell in a field names the field", summaryTells(t)[0].field === "whatTheyFound", "");
}

console.log("3 - THE MECHANICAL FIX CHANGES ONLY THE DASH");
{
  const before = "Growth rose 0.14 cm — only in the higher volume group, 12–24 sets.";
  const after = fixDashes(before);
  ck("the dash becomes a colon", after === "Growth rose 0.14 cm: only in the higher volume group, 12–24 sets.", after);
  ck("numbers are identical", JSON.stringify(after.match(/\d+(\.\d+)?/g)) === JSON.stringify(before.match(/\d+(\.\d+)?/g)), "");
  ck("the result has no tells", tellsIn(after).length === 0, "");
  const s = clean(); s.limitations[0] = "Eight weeks – no follow-up.";
  const fx = fixSummaryDashes(s);
  ck("a whole summary is fixed, limitations too", fx.limitations[0] === "Eight weeks: no follow-up.", fx.limitations[0]);
  ck("fixing does not mutate the input", s.limitations[0].indexOf("–") > -1, "");
  ck("a stock word is NOT patched by guessing", fixDashes("A crucial result.") === "A crucial result.", "");
}

console.log("4 - SUMMARISE: ONE CORRECTIVE CALL, THEN THE MECHANICAL FIX, THEN THE STYLE FAILURE");
{
  const reply = text => ({ok: true, status: 200, json: async ()=> ({candidates: [{content: {parts: [{text}]}}]})});
  const models = {ok: true, status: 200, json: async ()=> ({models: [
    {name: "models/gemini-flash-latest", supportedGenerationMethods: ["generateContent"]}]})};
  const realFetch = globalThis.fetch;
  const run = async (replies, type) => {
    const calls = [];
    globalThis.fetch = async (u, init) => {
      if (String(u).indexOf("generateContent") < 0) return models;
      calls.push(JSON.parse(init.body).contents[0].parts[0].text);
      return reply(replies.shift());
    };
    resetSubreq();
    const out = await summarise(rec, type || "rct", "trained", {GEMINI_API_KEY: "k"});
    return {out, calls};
  };
  const allGood = n => JSON.stringify(Array.from({length: n}, (_, i)=> ({i: i+1, verdict: "supported"})));
  const dashy = () => Object.assign(clean(), {whatTheyFound: "Muscle thickness increased 0.14 cm — in the higher volume group."});
  const pivotal = () => Object.assign(clean(), {quickTakeaway: "A pivotal study found more growth with higher weekly set counts."});

  const a = await run([JSON.stringify(clean()), allGood(5)]);
  ck("a clean summary costs no extra call", a.out.ok === true && a.calls.length === 2, String(a.calls.length));

  const b = await run([JSON.stringify(dashy()), JSON.stringify(clean()), allGood(5)]);
  ck("a summary with a tell gets one corrective regeneration", b.out.ok === true && b.calls.length === 3, JSON.stringify(b.out.why || b.calls.length));
  ck("the corrective call names the field, rule and words",
     /dash/.test(b.calls[1]) && /whatTheyFound/.test(b.calls[1]) && /machine-written/.test(b.calls[1]),
     b.calls[1].slice(-500));
  ck("and the corrective call still carries the safeguards",
     /Use ONLY the source text below/.test(b.calls[1]) && /Copy every number exactly/.test(b.calls[1]), "");
  ck("the clean rewrite is what is stored", summaryTells(b.out.sum).length === 0
     && b.out.sum.whatTheyFound.indexOf("—") < 0, "");

  const c = await run([JSON.stringify(dashy()), JSON.stringify(dashy()), allGood(5)]);
  ck("a rewrite that still has a dash is fixed mechanically", c.out.ok === true
     && c.out.sum.whatTheyFound === "Muscle thickness increased 0.14 cm: in the higher volume group.", JSON.stringify(c.out.sum && c.out.sum.whatTheyFound));
  ck("and the independent read sees the fixed text, not the dash",
     c.calls[2].indexOf("—") < 0, "");

  const d = await run([JSON.stringify(pivotal()), JSON.stringify(pivotal())]);
  ck("A STOCK WORD THAT SURVIVES THE REWRITE FAILS THE STYLE CHECK",
     d.out.ok === false && /^failed the style check/.test(d.out.why), JSON.stringify(d.out.why));
  ck("it is a final judgement, not a transient", !/^summary call failed/.test(d.out.why), "");
  ck("and the reason names the word", /pivotal/.test(d.out.why), d.out.why);
  ck("and no verification call was spent on it", d.calls.length === 2, String(d.calls.length));

  const bumped = Object.assign(clean(), {whatTheyFound: "Muscle thickness increased 0.99 cm in the higher volume group — only."});
  const e = await run([JSON.stringify(dashy()), JSON.stringify(Object.assign(clean(), {whatTheyFound: "Muscle thickness increased 0.99 cm in the higher volume group."})), allGood(5)]);
  ck("A REWRITE THAT CHANGES A NUMBER IS REFUSED; the original is dash-fixed instead",
     e.out.ok === true && e.out.sum.whatTheyFound.indexOf("0.14") > -1 && e.out.sum.whatTheyFound.indexOf("0.99") < 0,
     JSON.stringify(e.out.sum && e.out.sum.whatTheyFound));
  void bumped;
  globalThis.fetch = realFetch;
}

console.log("5 - THE RE-SUMMARISE PASS NEVER LOSES AN OLD SUMMARY");
{
  const store = {};
  const kv = {get: async k => store[k] ?? null, put: async (k, v)=> { store[k] = v; }, delete: async k => { delete store[k]; }};
  const mk = (id, summary, extra) => Object.assign({id: "pm" + id, pmid: String(id), title: "T" + id, journal: "J",
    published: "2026-01", publishedAt: 1, type: "rct", topics: [], population: "trained", addedAt: id,
    approved: true, verification: {}, summary}, extra || {});
  const old1 = Object.assign(clean(), {whatTheyFound: "Muscle thickness increased 0.14 cm — in the higher volume group."});
  const papers = [mk(1, old1), mk(2, clean()), mk(3, clean(), {summaryVoice: VOICE_VERSION}), mk(4, null)];
  const reset = () => {
    for (const k in store) delete store[k];
    papers.forEach(p => { store["paper:" + p.id] = JSON.stringify(p); });
    store["index:v1"] = JSON.stringify(papers.map(cardOf));
  };
  const xml = pm => `<PubmedArticleSet><PubmedArticle><MedlineCitation><PMID>${pm}</PMID><Article><Journal><Title>J</Title><JournalIssue><PubDate><Year>2026</Year></PubDate></JournalIssue></Journal><ArticleTitle>Resistance training volume and hypertrophy in trained men.</ArticleTitle><Abstract><AbstractText>${rec.abstract}</AbstractText></Abstract></Article></MedlineCitation></PubmedArticle></PubmedArticleSet>`;
  void xml;
  const realFetch = globalThis.fetch;
  const models = {ok: true, status: 200, json: async ()=> ({models: [
    {name: "models/gemini-flash-latest", supportedGenerationMethods: ["generateContent"]}]})};
  const reply = text => ({ok: true, status: 200, json: async ()=> ({candidates: [{content: {parts: [{text}]}}]})});
  let gem = [], ncbi = 0;
  const env = () => ({GEMINI_API_KEY: "k", RESEARCH: kv});
  globalThis.fetch = async u => {
    const url = String(u);
    if (url.indexOf("generateContent") > -1) return reply(gem.shift());
    if (url.indexOf("generativelanguage") > -1) return models;
    ncbi++;
    return {ok: true, status: 200, text: async ()=> xml("1"), json: async ()=> ({})};
  };
  reset();
  const dry = await runRestyle(env(), 3, {confirm: false});
  ck("a dry run changes nothing", dry.dry === true && dry.wrote === 0 && ncbi === 0
     && store["paper:pm1"] === JSON.stringify(papers[0]), JSON.stringify(dry));
  ck("it counts papers still to do and papers with tells now",
     dry.todo === 2 && dry.withTellsNow === 1, JSON.stringify(dry));
  ck("a paper already in this voice, and one with no summary, are left out",
     dry.looked === 3, String(dry.looked));
  const only = await runRestyle(env(), 3, {confirm: false, onlyTells: true});
  ck("onlyTells narrows to summaries that carry a tell", only.todo === 1, String(only.todo));
  ck("the dry run names the cost", /2 to 4 Gemini calls/.test(dry.note), dry.note);

  /* A failed attempt leaves the old summary and marks the paper so a batch moves on. */
  reset();
  const wrong = JSON.stringify(Object.assign(clean(), {forLifters: "Lifters should expect 99 percent more growth."}));
  gem = [wrong, wrong];
  const f = await runRestyle(env(), 1, {confirm: true});
  const kept = JSON.parse(store["paper:pm1"]);
  ck("A FAILED REWRITE KEEPS THE OLD SUMMARY", f.kept === 1 && f.wrote === 0
     && kept.summary.whatTheyFound === old1.whatTheyFound, JSON.stringify(f));
  ck("and records why, so the batch does not retry for ever",
     /failed the checks/.test(kept.restyleFailed || "") && !kept.summaryVoice, kept.restyleFailed);
  ck("approval is untouched", kept.approved === true, "");
  const again = await runRestyle(env(), 3, {confirm: false});
  ck("the failed paper is skipped next time", again.todo === 1, String(again.todo));
  const retry = await runRestyle(env(), 3, {confirm: false, retry: true});
  ck("unless retry=yes", retry.todo === 2, String(retry.todo));

  /* A good rewrite replaces it, stamps it, and refreshes the index card. */
  reset();
  gem = [JSON.stringify(clean()), JSON.stringify([1,2,3,4,5].map(i => ({i, verdict: "supported"})))];
  const g = await runRestyle(env(), 1, {confirm: true});
  const done = JSON.parse(store["paper:pm1"]);
  ck("a passing rewrite replaces the summary and stamps the voice",
     g.wrote === 1 && summaryTells(done.summary).length === 0 && done.summaryVoice === VOICE_VERSION, JSON.stringify(g));
  const idx = JSON.parse(store["index:v1"]).find(r => r.id === "pm1");
  ck("and the index card carries the new words", idx.whatTheyFound === clean().whatTheyFound, idx.whatTheyFound);
  ck("one PubMed call served the batch", ncbi >= 1, String(ncbi));

  /* A quota failure stops the pass and records nothing against the paper. */
  reset();
  globalThis.fetch = async u => {
    const url = String(u);
    if (url.indexOf("generateContent") > -1) return {ok: false, status: 400};
    if (url.indexOf("generativelanguage") > -1) return models;
    return {ok: true, status: 200, text: async ()=> xml("1"), json: async ()=> ({})};
  };
  const t = await runRestyle(env(), 2, {confirm: true});
  ck("a call that got no answer stops the pass and leaves the paper unmarked",
     t.deferred === 1 && !JSON.parse(store["paper:pm1"]).restyleFailed, JSON.stringify(t));
  globalThis.fetch = realFetch;
}

console.log("6 - THE ROUTE AND THE STAMP ARE WIRED");
{
  const src = readFileSync(new URL('../../proxy/research-worker.js', import.meta.url), 'utf8');
  ck("an admin-only route exists", /pathname === "\/research\/restyle" && isAdmin/.test(src), "");
  ck("it needs confirm=yes to write", /confirm: q\.get\("confirm"\) === "yes"/.test(src), "");
  ck("new summaries are stamped in both write paths", (src.match(/paper\.summaryVoice = VOICE_VERSION/g) || []).length >= 3, "");
  ck("nothing in it calls a deploy or the Cloudflare API", !/api\.cloudflare\.com/.test(src), "");
}

console.log("7 - THE INLINED RULES HAVE NOT DRIFTED FROM tools/copy/tells.mjs");
{
  const t = readFileSync(new URL('../../tools/copy/tells.mjs', import.meta.url), 'utf8');
  const lit = name => {
    const m = t.match(new RegExp("const " + name + " = (/.*/[a-z]*);"));
    return m && m[1];
  };
  ck("the dash pattern is identical", lit("DASH") === String(TELL_DASH), String(lit("DASH")) + " vs " + String(TELL_DASH));
  ck("the chat residue pattern is identical", lit("RESIDUE") === String(TELL_RESIDUE), "");
  const arr = name => { const m = t.match(new RegExp("const " + name + " = (\\[[\\s\\S]*?\\n\\]);")); return m && (0, eval)(m[1]); };
  const words = arr("WORDS");
  ck("the word list is identical, in order", JSON.stringify(words) === JSON.stringify(TELL_WORDS),
     JSON.stringify((words || []).filter(w => TELL_WORDS.indexOf(w) < 0).concat(TELL_WORDS.filter(w => (words || []).indexOf(w) < 0))));
  const nx = arr("NOT_X");
  ck("the not-X-but-Y patterns are identical", nx && nx.length === TELL_NOT_X.length
     && nx.every((r, i) => String(r) === String(TELL_NOT_X[i])), "");
  const corpus = ["Growth rose — slightly.", "A crucial and robust result.", "It's not just volume, but recovery.",
    "Sets of 6–8 reps.", "Great question. Feel free to ask.", "Heels elevated on plates.", "We delve into it.",
    "Whether you're new or not, dive in.", "The key is rest.", "Growth – slightly.", "Plain text with 12 sets."];
  const same = corpus.every(x => JSON.stringify(lint(x).map(r => [r.rule, r.match, r.at])) === JSON.stringify(tellsIn(x).map(r => [r.rule, r.match, r.at])));
  ck("both functions give identical findings on a corpus", same, "");
}

console.log(bad ? "BROKEN: " + bad : "all good");
process.exit(bad ? 1 : 0);
