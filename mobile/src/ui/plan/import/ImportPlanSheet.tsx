/* BRING IN YOUR PLAN, ON THE PHONE (lane PI, owner decision 8: "Yes and also make a manual one";
   this is the AI half).

   The web's importer, screen by screen (index.html "THE IMPORTER"), in one sheet:
     pick      a file (PDF, photo, text) or pasted text
     notice    what is sent and to whom, before anything is sent (the phone's addition)
     reading   the screening call, then the reading, stage by stage (AI_STEPS)
     caution   the document is doubtful: read it anyway, or use another
     blocked   not a usable plan: nothing was imported
     questions one page per thing the document left open, with the recommendation and why
     review    what was read, and the web's confirmation; "Add the plan" adopts it
   Every rule is the web's: the requests, the screening, the programme, the questions and what
   adopting writes all come from lib/planimport.ts and the engine (tests/specs/importparity.mjs).
   The state is stored with AppState.replaceState, so it saves and syncs like any plan change,
   and the plan history gets the web's "programme" row.

   The lead opens it from the Plan tab: <ImportPlanSheet visible onClose onAdopted />. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Text, View } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import type { ImportQuestion, ImportResult } from "@element26/core";
import { useApp } from "../../../state/AppState";
import { Sheet, Field, PressableScale, Button } from "../../kit";
import { E, ETYPE } from "../../theme";
import { SP } from "../../tokens";
import { HairlineRow, PrimaryButton, SecondaryButton, SectionLabel, StatTriplet, DoneCheck } from "../../editorial";
import { announce } from "../../a11y";
import { plainText } from "../../../lib/richtext";
import * as buzz from "../../../lib/haptics";
import {
  ImportError, adoptImport, answered, buildParts, buildResult, confirmWords, extract, importSteps, readerFor, resolveNames,
  screen, applyAllRecommended, visibleQuestions, type CallOpts, type LastError, type Part, type PickedFile, type Reader,
} from "../../../lib/planimport";
import { pickPlanFiles } from "./pickfile";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export type ImportStage = "pick" | "notice" | "reading" | "caution" | "blocked" | "questions" | "review";
const TITLE: Record<ImportStage, string> = {
  pick: "import.", notice: "sending.", reading: "reading.", caution: "unclear.", blocked: "stopped.", questions: "settings.", review: "ready.",
};
/* The plain notice: what leaves the phone, where it goes, and what happens before anything changes. */
export const NOTICE = [
  "To read your plan, Element 26 sends it to an AI service: the file you picked or the text you pasted, and nothing else. Not your name, your account or your workouts.",
  "The service reads it and sends back the sessions and exercises it found. You see all of it, and nothing changes in your plan until you add it.",
  "Rather not? You can type your plan in by hand in the Plan tab.",
];
const restWord = (sec: number) => (sec >= 60 ? (sec % 60 ? Math.floor(sec / 60) + " min " + (sec % 60) + " s" : sec / 60 + " min") : sec + " s");

export function ImportPlanSheet({ visible, onClose, onAdopted }: { visible: boolean; onClose: () => void; onAdopted?: (planName: string) => void }) {
  const app = useApp();
  const [stage, setStage] = useState<ImportStage>("pick");
  const [text, setText] = useState("");
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [err, setErr] = useState("");
  const [diag, setDiag] = useState<LastError | null>(null);
  const [step, setStep] = useState(0);
  const [retryNote, setRetryNote] = useState<string | null>(null);
  const [check, setCheck] = useState<Any>(null);
  const [blockedSummary, setBlockedSummary] = useState("");
  const [questions, setQuestions] = useState<ImportQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, Any>>({});
  const [qi, setQi] = useState(0);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const run = useRef<{ parts: Part[] | null; reader: Reader | null; doc: Any; nameFix: Record<string, string>; abort: AbortController | null; tick: Any }>(
    { parts: null, reader: null, doc: null, nameFix: {}, abort: null, tick: null });

  const stopTick = () => { if (run.current.tick) clearInterval(run.current.tick); run.current.tick = null; };
  const reset = () => {
    stopTick(); run.current.abort?.abort();
    run.current = { parts: null, reader: null, doc: null, nameFix: {}, abort: null, tick: null };
    setStage("pick"); setText(""); setFiles([]); setErr(""); setDiag(null); setStep(0); setRetryNote(null);
    setCheck(null); setBlockedSummary(""); setQuestions([]); setAnswers({}); setQi(0); setResult(null); setBusy(false);
  };
  useEffect(() => { if (!visible) reset(); }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { stopTick(); run.current.abort?.abort(); }, []);
  const close = () => { reset(); onClose(); };
  const fail = (e: unknown, back: ImportStage = "pick") => {
    stopTick(); setBusy(false);
    if (e instanceof ImportError && e.kind === "cancelled") return;
    const m = (e && (e as Any).message) || "Something went wrong reading that.";
    setErr(m); setStage(back); buzz.warn(); announce(m);
  };
  const callOpts = (): CallOpts => ({
    signal: run.current.abort?.signal, onRetry: setRetryNote, onError: setDiag, now: () => Date.now(),
  });

  /* ---- pick ---- */
  const canRead = files.length > 0 || !!text.trim();
  const choose = async () => {
    setErr(""); setDiag(null);
    try {
      const got = await pickPlanFiles();
      if (got && got.length) { setFiles((f) => f.concat(got)); run.current.parts = null; }
    } catch (e) { fail(e); }
  };
  const toNotice = () => {
    if (!canRead) { setErr("Attach your plan, or paste it, first."); return; }
    try { run.current.parts = buildParts(text, files); }
    catch (e) { fail(e); return; }
    setErr(""); setStage("notice");
  };

  /* ---- stage 1, screening (index.html aiRun) ---- */
  const send = async () => {
    if (busy) return;
    const net = await NetInfo.fetch().catch(() => null);
    if (net && net.isConnected === false) { fail(new ImportError("offline", "You're offline, so nothing was sent. Connect and try again.")); return; }
    run.current.abort = new AbortController();
    setBusy(true); setErr(""); setDiag(null); setStep(0); setStage("reading");
    try {
      const parts = run.current.parts || buildParts(text, files);
      run.current.parts = parts;
      const sc = await screen(parts, callOpts());
      setCheck(sc.check);
      if (sc.verdict === "blocked") { setBusy(false); setStage("blocked"); buzz.warn(); return; }
      if (sc.verdict === "caution") { setBusy(false); setStage("caution"); return; }
      await readNow();
    } catch (e) { fail(e); }
  };
  /* ---- stages 2 and 3, the reading and the names (index.html aiExtractNow) ---- */
  const readNow = async () => {
    if (!run.current.abort || run.current.abort.signal.aborted) run.current.abort = new AbortController();
    setBusy(true); setErr(""); setStage("reading"); setStep((s) => Math.max(1, s));
    stopTick();
    const last = importSteps().length - 1;
    run.current.tick = setInterval(() => setStep((s) => (s < last ? s + 1 : s)), 2200);
    try {
      const reader = readerFor(app.state, Date.now());
      run.current.reader = reader;
      const out = await extract(run.current.parts as Part[], reader, callOpts());
      stopTick();
      if (out.blocked) { setBlockedSummary(out.summary); setBusy(false); setStage("blocked"); buzz.warn(); return; }
      run.current.doc = out.doc;
      setStep(importSteps().length);
      run.current.nameFix = await resolveNames(reader, out.result, callOpts());
      setResult(out.result); setQuestions(out.questions); setAnswers({}); setQi(0); setBusy(false);
      const open = visibleQuestions(out.questions, {}).length;
      setStage(open ? "questions" : "review");
      announce(open ? "Your plan's been read. " + open + " questions it doesn't answer." : "Your plan's been read.");
    } catch (e) { fail(e); }
  };
  const cancelReading = () => { stopTick(); run.current.abort?.abort(); setBusy(false); setRetryNote(null); setStage("pick"); };

  /* ---- the questions (index.html aiQNext, aiQAuto) ---- */
  const rebuild = (ans: Record<string, Any>): ImportResult | null => {
    const rd = run.current.reader;
    if (!rd) return null;
    try { const r = buildResult(rd, run.current.doc, ans, run.current.nameFix); setErr(""); return r; }
    catch (e) { setErr((e && (e as Any).message) || "That plan couldn't be turned into a programme."); return null; }
  };
  const vis = visibleQuestions(questions, answers);
  const qIndex = Math.max(0, Math.min(qi, vis.length - 1));
  const q = vis[qIndex];
  const next = (ans: Record<string, Any> = answers) => {
    const rd = run.current.reader;
    if (!q || !rd) return;
    if (!answered(rd, q, ans)) { setErr(q.type === "number" ? "Put a number in first." : "Pick one to carry on."); return; }
    setErr("");
    const after = visibleQuestions(questions, ans);
    const at = after.findIndex((x) => x.id === q.id);
    if (at > -1 && at < after.length - 1) { setQi(at + 1); return; }
    const r = rebuild(ans);
    if (r) { setResult(r); setStage("review"); }
  };
  const pickOption = (v: Any) => {
    if (!q) return;
    const ans = { ...answers, [q.id]: v };
    setAnswers(ans);
    setTimeout(() => next(ans), 260);
  };
  const chooseForMe = () => {
    const rd = run.current.reader;
    if (!rd) return;
    const ans = { ...answers };
    const n = applyAllRecommended(rd, questions, ans);
    setAnswers(ans);
    const r = rebuild(ans);
    if (r) { setResult(r); setStage("review"); }
    announce(n === 1 ? "Recommended answer filled in." : "Recommended answers filled in.");
  };

  /* ---- adopting (index.html aiUsePlan) ---- */
  const add = async () => {
    if (!result || busy) return;
    setBusy(true);
    try {
      const name = result.customSplit.name;
      await app.replaceState((st) => adoptImport(st, result, answers.goal, Date.now()).state);
      buzz.success();
      announce("Plan added. It's all yours to edit.");
      reset();
      onAdopted?.(name);
      onClose();
    } catch (e) { setBusy(false); fail(e, "review"); }
  };

  /* ---- the screens ---- */
  const errLine = err ? (
    <View testID="import-error" accessibilityLiveRegion="polite" style={{ marginVertical: SP.sm }}>
      <Text style={[ETYPE.callout, { color: E.danger }]}>{err}</Text>
      {diag && Date.now() - diag.at < 5 * 60e3 ? (
        <Text style={[ETYPE.label, { marginTop: SP.xs }]}>{["HTTP " + diag.status, diag.model ? "served by " + diag.model : "", diag.said ? String(diag.said).replace(/\s+/g, " ").slice(0, 160) : ""].filter(Boolean).join(" · ")}</Text>
      ) : null}
    </View>
  ) : null;

  let body: ReactNode = null;
  if (stage === "pick") {
    body = (
      <View testID="import-pick">
        <Text style={[ETYPE.body, { marginBottom: SP.md }]}>Element 26 runs the plan you already have: a coach's PDF, a spreadsheet, or a photo of the sheet in your gym bag. Add it and we'll do the setup.</Text>
        {files.map((f, i) => (
          <HairlineRow key={f.name + i} testID={`import-file-${i}`} label={f.name} value="Remove" spoken={`${f.name}. Remove`}
            onPress={() => { setFiles((x) => x.filter((_, k) => k !== i)); run.current.parts = null; }} />
        ))}
        <Field testID="import-text" label="Or paste it as text" multiline numberOfLines={6} textAlignVertical="top" value={text} onChangeText={(t) => { setText(t); run.current.parts = null; }}
          accessibilityLabel="Your plan, typed or pasted" placeholder={"Mon: Push. Bench 4x6-8, Incline DB 3x10\nWed: Pull. Deadlift 3x5, Pull-ups 4xAMRAP"}
          autoCorrect={false} spellCheck={false} style={{ marginTop: SP.md }} />
        {errLine}
        <Text style={[ETYPE.label, { marginBottom: SP.sm }]}>We check the document first, and nothing is added to your workouts until you've seen it.</Text>
        {canRead ? (
          <>
            <PrimaryButton testID="import-read" title="Read my plan" onPress={toNotice} block />
            <SecondaryButton testID="import-choose" title={files.length ? "Add another file" : "Choose a file"} onPress={choose} />
          </>
        ) : (
          <PrimaryButton testID="import-choose" title="Choose a file" onPress={choose} block />
        )}
        <Text style={[ETYPE.label, { marginTop: SP.xs }]}>A PDF, a photo or a text file from your phone.</Text>
        <Button kind="quiet" testID="import-close" title="Not now" onPress={close} />
      </View>
    );
  } else if (stage === "notice") {
    body = (
      <View testID="import-notice">
        {NOTICE.map((p, i) => <Text key={i} style={[i === 0 ? ETYPE.bodyStrong : ETYPE.body, { marginBottom: SP.md }]}>{p}</Text>)}
        <PrimaryButton testID="import-send" title="Send it to be read" onPress={send} block />
        <SecondaryButton testID="import-notnow" title="Not now" onPress={() => setStage("pick")} />
      </View>
    );
  } else if (stage === "reading") {
    const steps = importSteps();
    body = (
      <View testID="import-reading" accessibilityLiveRegion="polite">
        <Text style={[ETYPE.body, { marginBottom: SP.md }]}>{retryNote || "Finding workouts, exercises, sets and instructions."}</Text>
        {steps.map((s, i) => (
          <View key={s.k} style={{ flexDirection: "row", alignItems: "center", paddingVertical: SP.sm, borderBottomWidth: 1, borderBottomColor: E.hair }}
            accessible accessibilityLabel={`${s.k}${i < step ? ", done" : i === step ? ", in progress" : ""}`}>
            <View style={{ width: 36 }}>{i < step ? <DoneCheck size={22} /> : null}</View>
            <View style={{ flex: 1 }}>
              <Text style={[ETYPE.body, { color: i <= step ? E.ink : E.ink3 }]}>{s.k}</Text>
              <Text style={ETYPE.label}>{s.s}</Text>
            </View>
          </View>
        ))}
        <SecondaryButton testID="import-cancel" title="Cancel" onPress={cancelReading} />
      </View>
    );
  } else if (stage === "caution") {
    const c = check || {};
    const problems: string[] = (c.problems || []).map((p: Any) => String(p || "").trim().slice(0, 160)).filter(Boolean);
    const samples: string[] = (c.exerciseSamples || []).slice(0, 5).map((x: Any) => String(x).slice(0, 40));
    body = (
      <View testID="import-caution">
        <Text style={[ETYPE.title, { marginBottom: SP.xs }]}>Worth a look first</Text>
        <Text style={[ETYPE.body, { marginBottom: SP.md }]}>{c.summary || "Some of this document is unclear."}</Text>
        {problems.map((p, i) => <HairlineRow key={i} label={p} />)}
        {samples.length ? <Text style={[ETYPE.callout, { marginTop: SP.md }]}>What we could make out: {samples.join(", ")}{c.workoutsSeen ? " · " + c.workoutsSeen + " session" + (c.workoutsSeen === 1 ? "" : "s") : ""}</Text> : null}
        <Text style={[ETYPE.callout, { marginVertical: SP.md }]}>You can carry on. Anything we couldn't read is flagged before your plan is created, and you'll see every exercise first. Or attach a clearer copy.</Text>
        {errLine}
        <PrimaryButton testID="import-force" title="Read it anyway" onPress={readNow} block />
        <SecondaryButton testID="import-again" title="Use a different document" onPress={reset} />
        <Button kind="quiet" title="Cancel" onPress={close} />
      </View>
    );
  } else if (stage === "blocked") {
    const c = check || {};
    const problems: string[] = blockedSummary ? [] : (c.problems || []).map((p: Any) => String(p || "").trim().slice(0, 160)).filter(Boolean);
    const checks: Array<[string, Any]> = [["Readable", c.readable], ["A training plan", c.isTrainingPlan], ["Exercises named", c.hasExercises], ["Sets or reps", c.hasSetsOrReps], ["Enough structure", c.hasStructure]];
    body = (
      <View testID="import-blocked">
        <Text style={[ETYPE.title, { marginBottom: SP.xs }]}>We couldn't use this one</Text>
        <Text style={[ETYPE.body, { marginBottom: SP.md }]}>{blockedSummary || c.summary || "This doesn't appear to contain enough information to create a training plan."}</Text>
        {problems.map((p, i) => <HairlineRow key={i} label={p} />)}
        {!blockedSummary ? checks.map(([k, v], i) => <HairlineRow key={k} label={k} value={v ? "Yes" : "No"} last={i === checks.length - 1} />) : null}
        {c.needed && !blockedSummary ? <Text style={[ETYPE.callout, { marginTop: SP.md }]}>What would work: {String(c.needed).slice(0, 240)}</Text> : null}
        <Text style={[ETYPE.callout, { marginVertical: SP.md }]}>Nothing was imported and your current plan is untouched.</Text>
        <PrimaryButton testID="import-again" title="Try another document" onPress={reset} block />
        <Button kind="quiet" title="Close" onPress={close} />
      </View>
    );
  } else if (stage === "questions" && q) {
    const rd = run.current.reader;
    const val = answers[q.id];
    const first = qIndex === 0;
    const isNum = q.type === "number";
    const days = (result && result.customSplit.days) || [];
    const exN = days.reduce((t, d) => t + (((result && result.program[d.id]) || []) as Any[]).length, 0);
    body = (
      <View testID="import-questions">
        {first ? (
          <Text style={[ETYPE.callout, { marginBottom: SP.md }]}>Your plan's been read: {days.length} workout{days.length === 1 ? "" : "s"}, {exN} exercise{exN === 1 ? "" : "s"}, kept exactly as your document writes them. {vis.length === 1 ? "One thing" : vis.length + " things"} it doesn't specify, and a recommendation on each.</Text>
        ) : null}
        <Text style={ETYPE.label}>{qIndex + 1} of {vis.length}</Text>
        <Text accessibilityRole="header" style={[ETYPE.title, { marginTop: SP.xs }]}>{q.title}</Text>
        {q.detected ? <Text style={[ETYPE.label, { marginTop: SP.xs }]}>{q.detected}</Text> : null}
        {q.sub ? <Text style={[ETYPE.callout, { marginTop: SP.sm, marginBottom: SP.md }]}>{plainText(q.sub)}</Text> : null}
        {isNum ? (
          <View>
            <Field testID="import-number" keyboardType="decimal-pad" label={q.unit ? `In ${q.unit}` : undefined}
              value={val == null ? (q.def == null ? "" : String(q.def)) : String(val)} placeholder={q.def == null ? "" : String(q.def)}
              onChangeText={(t) => setAnswers({ ...answers, [q.id]: t })} />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm }}>
              {(q.picks || []).map((p: Any) => {
                const on = rd ? rd.engine.aiQNum(val, q.def) === p : false;
                return (
                  <PressableScale key={String(p)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={String(p) + (q.unit ? " " + q.unit : "")}
                    feel="select" onPress={() => setAnswers({ ...answers, [q.id]: String(p) })}
                    contentStyle={{ paddingHorizontal: SP.lg, paddingVertical: SP.sm, borderRadius: 999, borderWidth: 1, borderColor: on ? E.ink : E.hair, backgroundColor: on ? E.ink : "transparent" }}>
                    <Text style={[ETYPE.bodyStrong, { color: on ? E.bg : E.ink }]}>{String(p)}</Text>
                  </PressableScale>
                );
              })}
            </View>
          </View>
        ) : (
          (q.options || []).map((o, i) => {
            const on = val === o.v;
            const isRec = !!(q.rec && q.rec.v === o.v);
            const why = isRec && q.rec && q.rec.why ? "Because " + q.rec.why + "." : "";
            const sub = [plainText(String(o.s || "")), isRec ? (q.rec && q.rec.why ? "Recommended, because " + q.rec.why + "." : "Recommended.") : ""].filter(Boolean).join(" ");
            return (
              <PressableScale key={String(o.v)} testID={`import-opt-${String(o.v)}`} accessibilityRole="radio" accessibilityState={{ checked: on }}
                accessibilityLabel={[o.t, isRec ? "recommended" : "", plainText(String(o.s || "")), why].filter(Boolean).join(". ")}
                scale={false} feel="select" onPress={() => pickOption(o.v)}>
                <View style={{ flexDirection: "row", alignItems: "center", paddingVertical: SP.md, borderBottomWidth: i === (q.options || []).length - 1 ? 0 : 1, borderBottomColor: E.hair }}>
                  <View style={{ flex: 1 }}>
                    <Text style={ETYPE.bodyStrong}>{o.t}</Text>
                    {sub ? <Text style={[ETYPE.label, { marginTop: 2 }]}>{sub}</Text> : null}
                  </View>
                  {on ? <Text style={[ETYPE.bodyStrong, { marginLeft: SP.md }]} importantForAccessibility="no">✓</Text> : null}
                </View>
              </PressableScale>
            );
          })
        )}
        {errLine}
        <PrimaryButton testID="import-next" title={qIndex === vis.length - 1 ? "Review my plan" : "Continue"} onPress={() => next()} block />
        <SecondaryButton testID="import-back" title={first ? "Start over" : "Back"} onPress={() => (first ? reset() : setQi(qIndex - 1))} />
        <Button kind="quiet" testID="import-auto" title="I don't know. Choose for me" onPress={chooseForMe} />
        <Text style={ETYPE.label}>Picks the recommended answer for {vis.length - qIndex === 1 ? "this" : "every remaining"} question. All of them are ordinary settings you can change later.</Text>
      </View>
    );
  } else if (stage === "review" && result) {
    const r = result;
    const m: Any = r.meta || {};
    const days = r.customSplit.days;
    const all: Any[] = days.reduce((t: Any[], d) => t.concat(r.program[d.id] || []), []);
    const ask = confirmWords(r);
    const unit = (app.state as Any).prefs && (app.state as Any).prefs.units === "kg" ? "kg" : "lb";
    const rules: Array<[string, string]> = [];
    if ((m.progression || []).length) rules.push(["Progression", m.progression.map((x: Any) => (x.applies ? x.applies + ": " : "") + x.rule).join(" · ")]);
    if ((m.deloadWeeks || []).length) rules.push(["Deload", m.deloadWeeks.map((x: Any) => "Week " + x.week + (x.instruction ? ": " + x.instruction : "")).join(" · ")]);
    if ((m.phases || []).length) rules.push(["Phases", m.phases.map((x: Any) => x.name + (x.weeks ? " (" + x.weeks + ")" : "")).join(" · ")]);
    const supersets = all.filter((e) => e.superset).length;
    if (supersets) rules.push(["Supersets", supersets + " pair" + (supersets === 1 ? "" : "s") + ", kept in the order your plan runs them"]);
    const warnings: string[] = (r.warnings || []).map((w: Any) => (typeof w === "string" ? w : (w && (w.text || w.msg)) || "")).filter(Boolean);
    const triplet = [
      ...(m.weeks ? [{ value: Number(m.weeks), caption: "weeks" }] : []),
      { value: days.length, caption: days.length === 1 ? "workout" : "workouts" },
      { value: all.length, caption: "exercises" },
    ];
    body = (
      <View testID="import-review">
        <Text style={[ETYPE.title, { marginBottom: SP.xs }]}>{r.customSplit.name}</Text>
        <Text style={[ETYPE.callout, { marginBottom: SP.md }]}>Everything's set. Have a look before we add it.</Text>
        <StatTriplet testID="import-stats" items={triplet} />
        {days.map((d, di) => {
          const list: Any[] = r.program[d.id] || [];
          return (
            <View key={d.id} testID={`import-day-${di}`}>
              <SectionLabel first={di === 0}>{d.name} · {list.length} exercises · {list.reduce((t, e) => t + (e.sets || 0), 0)} sets</SectionLabel>
              {list.map((e, i) => {
                const bits: string[] = [];
                if (e.superset) bits.push("superset");
                if ((e.warmups || []).length) bits.push("warm-ups");
                if (e.sideMode === "both") bits.push("both sides per set");
                if (Array.isArray(e.rest)) bits.push(restWord(e.rest[0]) + " rest");
                if (e.weight != null) bits.push(e.weight + " " + unit);
                else if (e.pct > 0) bits.push(Math.round(e.pct * 100) + "%" + (e.pctOf === "tm" ? " of training max" : ""));
                return <HairlineRow key={d.id + i} label={e.name} value={`${e.sets}×${e.reps}${e.rpe && !e.rpeAssumed ? " @" + e.rpe : ""}`}
                  sub={bits.join(" · ") || undefined} last={i === list.length - 1} />;
              })}
            </View>
          );
        })}
        {rules.length ? <SectionLabel>From your plan</SectionLabel> : null}
        {rules.map(([k, v]) => <HairlineRow key={k} label={k} sub={v} />)}
        {warnings.length ? <SectionLabel>What we couldn't be sure of</SectionLabel> : null}
        {warnings.map((w, i) => <HairlineRow key={i} label={w} />)}
        {vis.length ? <Button kind="quiet" testID="import-change" title="Change my answers" onPress={() => { setQi(0); setStage("questions"); }} /> : null}
        <Text accessibilityRole="header" style={[ETYPE.title, { marginTop: SP.lg }]}>{ask.title}</Text>
        <Text style={[ETYPE.callout, { marginVertical: SP.sm }]}>{ask.body}</Text>
        {errLine}
        <PrimaryButton testID="import-add" title={ask.yes} onPress={add} disabled={busy} block />
        <SecondaryButton testID="import-keep" title={ask.no} onPress={close} />
      </View>
    );
  }

  return (
    <Sheet visible={visible} onClose={close} title={TITLE[stage]} keyboard testID="import-sheet">
      {body}
    </Sheet>
  );
}
