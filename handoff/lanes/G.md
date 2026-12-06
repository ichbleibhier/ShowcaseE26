# Lane G: the guided first run on the phone

Branch `claude/native-onboarding`, base `claude/native-staging` at f2c6262 (the commit that lists
lane G in PARALLEL.md). Opus session.

## What the web actually does (read before reviewing)

The brief describes the OLD web wizard (goal, experience, split, equipment, units, name). index.html
no longer has it: `startOnboarding()` goes straight to the AI importer ("Bring in your plan", the
comment above `OB_STEPS` explains why), and `OB_STEPS` ("plan", "where", "weight", "remind",
"done") only run after an import. For somebody with no plan the web's first run is:

1. account: create (name, then the ID panel) or sign in;
2. **"Pounds or kilos?"** (viewAccount step "units", only after creating an account);
3. the importer's opening screen, **"Bring in your plan"**, with **"Build me a plan"** ("Eight
   short questions. No document needed.");
4. the builder page (`openBuildPage`): eight questions `BUILD_QUESTIONS` = goal, eat, age, days,
   minutes, gear, focus (push/protect), you (bodyweight, man/woman), each with Back, Next and a
   Skip; then the preview (`buildPreviewHTML`): days, sets a week against targets, the time-budget
   choice, "What it did", "Change answers", **"Use this plan"** -> `adoptBuiltPlan` (plan, split,
   meso, profile from the answers, cycle restarted at day one, planLog "built").

The phone now does exactly 2-4 (1 was already there). "Name if the web asks": the web asks a name
only when creating the account; the phone's create panel already asks it. Goal, experience
(training age), days/split, equipment and units are all asked, as the web asks them.

## What I did

* `mobile/src/ui/onboarding/flow.ts`: the rules, pure (state in, new state out), the engine on a
  copy at a given clock: `workState` (the web's starter programme, see finding 1), `setUnits`,
  `freshAnswers` (BUILD_DEFAULTS), `pick` (the web's data-buildset handler, including the refusal
  of a third priority muscle in the web's words), `withBodyweight` (read on Next/Back, not Skip, as
  the web), `build` / `choose` (buildPlan, the choice's rebuild on a copy of the answers),
  `adopt` / `adoptOnto` (adoptBuiltPlan onto the state as it is at "Use this plan", keeping the
  builds' trace), and the preview's words (`summary`, `dayMinutesOf`, `volumeRows`, `choiceWords`).
* `mobile/src/ui/onboarding/words.json`: the option tables the engine does not export (GOALS,
  EAT_PHASES, GEAR_LABEL, the days with their split names and blurbs, minutes, training age, the
  muscles, protect areas, the preview's muscle list, BUILD_DEFAULTS, BUILD_QUESTIONS). Generated
  from the web; onboardparity checks every option word for word against the live web page.
* `mobile/src/ui/onboarding/Builder.tsx`: the eight questions and the preview.
* `mobile/src/ui/onboarding/Onboarding.tsx`: the screen: "Pounds or kilos?" (after Create or
  "Use on this phone only"; not after sign-in, as on the web), "Bring in your plan" with "Build me
  a plan", then the builder. No way out but a plan, as on the web. After "Use this plan" the
  profile exists, so `onboarding` turns off and the routes show Today (announced "Your plan is
  ready", the web's toast).
* `mobile/src/state/AppState.tsx` (granted): `needsOnboarding(state)` (the web's rule: no
  `setup` and no sessions), `onboarding` (= mode "ready" and needsOnboarding), `firstRun`
  ("units" after `enter()` / `useOnThisPhone()`, else "plan"; reset on sign-out). Nothing else
  changed; account creation, sign-in and the recovery key panel are untouched (finish2-create
  passes as it is).
* `mobile/src/app/welcome.tsx`: NOT changed. It needs nothing: the gate does the rest once wired.
* `tests/specs/onboardparity.mjs` (a spec, not a jest golden): see Checks.
* `mobile/__tests__/onboarding.test.tsx`: 9 tests (below).

Skipped as the brief says: the tour, the importer (upload/paste/backup restore), and the web's
import-only steps ("Have you already started this plan?", "Track your bodyweight?", reminders,
"You're set up").

## What the lead must wire (two files, plus three test seeds)

1. New route file `mobile/src/app/onboarding.tsx`:
   ```tsx
   export { default } from "../ui/onboarding/Onboarding";
   ```
2. `mobile/src/app/_layout.tsx` (tested exactly like this, locally, then reverted):
   ```diff
   -  const { mode, reviewDue, clearReviewDue, news } = useApp();
   +  const { mode, reviewDue, clearReviewDue, news, onboarding } = useApp();
   ...
   -    if (!ready || mode !== "ready" || reviewDue !== "held" || news) return;
   +    if (!ready || mode !== "ready" || onboarding || reviewDue !== "held" || news) return;
   ...
   -  }, [ready, mode, reviewDue, news, clearReviewDue]);
   +  }, [ready, mode, onboarding, reviewDue, news, clearReviewDue]);
   ...
   -      <Stack.Protected guard={mode === "ready"}>
   +      <Stack.Protected guard={mode === "ready" && onboarding}>
   +        <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
   +      </Stack.Protected>
   +      <Stack.Protected guard={mode === "ready" && !onboarding}>
            <Stack.Screen name="(tabs)" />
   ```
3. With that wiring, three existing tests seed a state with no profile and nothing logged (a
   brand-new user by the web's rule), so they open on the first run instead of the tabs. No
   assertion needs changing; give their seeds a profile:
   * `mobile/__tests__/researchtab.test.tsx` lines 10 and 26:
     `{ setup: { name: "Me" }, prefs: { units: "lb" }, sessions: [] }`
   * `mobile/__tests__/units.test.tsx` line 138:
     `openSettings({ setup: { name: "Me" }, sessions: [], program: {}, prefs: { units: "lb" } })`
   With 1-3 applied locally: jest 34 suites, 306/306 pass, tsc clean.
4. Add `onboardparity` to REQUIRED in `tests/run.js`.
5. Engine (lead's file, optional but better): add `"defaultProgram"` to ROOTS in
   `tools/native/extract-engine.mjs`; then `flow.ts workState` can call `engine.defaultProgram()`
   instead of making the starter through `switchSplit` on a scratch copy (finding 1). The spec
   would keep checking it.

Until 1-2 are in, the branch behaves exactly as before (the flag is there, nothing routes to it).

## Findings

1. **The plan depends on the starting state.** A fresh web profile is never empty: `defaultState()`
   carries the starter programme (`defaultProgram()` = `buildProgram("ul4", "full",
   "intermediate")`) and buildPlan reads it (buildTargets -> bodyAnalysis). From the phone's empty
   state the engine built a different plan (different sets, targets). `workState` gives the builder
   the web's starter (made by the engine's own buildProgram through `switchSplit` on a scratch copy
   at level "intermediate"; only `.program` is kept); the spec checks it equals the web's
   `defaultProgram()` exactly. Only the programme mattered (bisected key by key).
2. **Web bug: after "Use this plan" in the first run the web drops you back on "Bring in your
   plan".** `bindBuildPage` data-buildadopt calls `closeBuildPage()` -> `render()`, and `OB` is
   still set with nothing imported, so render reopens the importer (the plan IS saved; a reload
   reaches Today). Seen in Chromium. The phone ends on Today as the brief asks. Suggested web fix
   (index.html, lead): in the adopt handler, `if(OB){ OB = null; TAB = "today"; }` before
   `closeBuildPage()`.
3. **Web bug: a typed bodyweight is lost if you then tap Man or Woman.** Tapping an option
   re-renders the builder page without reading the box (`step()` runs only on Next/Back). The
   phone keeps what was typed; the spec types after the tap so both sides see the same answers.
4. **Web quirk: building leaves `S.setup = {name: "Me"}` behind** (buildTargets' `finally` restores
   the goal, not the missing profile). On the web that means closing the builder without adopting
   and reloading skips the first run. The phone builds on a working copy and stores nothing until
   "Use this plan"; the trace is carried into the adopt so the stored state equals the web's.
5. The engine's notes ("What it did") carry dashes; shown with full stops (D-021), as the cycle
   review does. The "Keep N minutes" answer's dash is a full stop too.

## Words that differ from the web (all small, all mine to own)

* "Pounds or kilos?" footnote: "Change it any time in Settings." (web: "Settings -> How you
  train", a page the phone does not have; units are in Settings).
* "Bring in your plan": the upload button, paste box and backup restore are left out (importer is
  a later lane). In their place one line: "Bringing in a plan from a file is in the web app for
  now." plus, when signed in, "Add it there, signed in to this account, and it comes across."
* The third-priority refusal is shown under the options (web: a toast) and announced.

## Checks (this container, real numbers)

* `cd mobile && npx tsc --noEmit`: clean.
* `cd mobile && npx jest`: **34 suites, 306 tests, all pass** (was 297; +9 onboarding).
* `npx eslint` on my files: clean except two `require()` warnings in the test (as other tests). One
  pre-existing error in AppState.tsx line 110 (`react-hooks/refs`, the SyncQueue useMemo), code
  I did not touch.
* `node tests/specs/onboardparity.mjs`: **42 checks, all good**. What it does: the real web app in
  Chromium, page clock fixed, driven by taps through its own screens (units step, Continue,
  "Build me a plan", options, Next/Skip/Back, the bodyweight box, the preview's choice, "Use this
  plan"); the phone side is `flow.ts` itself (Node strips its types; imports pointed at
  packages/core), from the phone's empty first-run state, with the same taps and clock. Three runs
  (all defaults; kilos with every question answered and a refused third muscle; a 30-minute budget
  on 5 days that raises the choice, answered "Add a training day", with Skip and Back). Required:
  every field the web's first run wrote is equal on the phone (setup, splitId, customSplit,
  program, prefs.units, cycleStart, importMeta, planLog, declined, afterDeload, quiet, meso,
  planStart, blockStart, builtPlan, priorTrainingWeeks, sex, eatPhase), and the phone wrote nothing
  the web did not; the preview's title, days, exercises, volume rows and choice read as the web's
  screen; every option word for word; every question's title, explanation and skip line present in
  Builder.tsx; the starter equals `defaultProgram()`. Controls: the same run built for 3 days gives
  a different plan; a day later gives a different state.
* `mobile/__tests__/onboarding.test.tsx` (router = the real screens plus the wiring in "What the
  lead must wire"): phone only -> units (kg) -> Bring in your plan -> 8 questions -> preview
  (nothing stored yet) -> Use this plan -> Today ("Upper A"), stored program/split equal to
  flow.ts's for the same answers, cycle at day one, planLog "built", the tells.mjs copy rules on
  every screen; Create -> ID/key (still on /welcome) -> units; sign in to an empty account -> plan
  step, no units; an account with a plan -> Today, no first run; reopening part way -> plan step;
  Skip keeps the selection, Back; two muscles at most with the web's words, radio/checkbox roles
  and states; the bodyweight box read on Build it and shown again on Change answers, ✕ stores
  nothing; the tight budget's question and "Add a training day" rebuilding to PPL x2.
* Full suite `node tests/run.js`: 372 specs passed, exit 0 (see the end of this note).

## On-iPhone checks (for docs/native/DEVICE-CHECKS.md, once wired)

1. Fresh install, "Use on this phone only": "Pounds or kilos?" appears, not Today. Tap kg,
   Continue: "Bring in your plan". No tab bar on these screens. Swipe-back does nothing.
2. "Build me a plan": "Question 1 of 8". Answer, Skip and Back on a few; the keyboard on the
   bodyweight question shows a decimal pad and does not cover "Build it".
3. Preview: days, sets a week, "Use this plan" -> Today shows the plan's first day; Plan tab shows
   the built split. Kill and reopen the app: Today again, no first run.
4. Create an account: ID and key shown, "I have written them down" -> "Pounds or kilos?".
5. Sign out, sign in with an account that has a plan (made on the web): straight to Today.
6. VoiceOver: each question's title is read on arrival; options read "Build muscle, Get bigger...,
   radio button, selected"; muscles as checkboxes; the "Two is the limit" line is announced.
7. Larger Text (accessibility sizes): option rows and the unit cards grow, nothing clipped.

## Left

* The importer (upload, paste, backup restore) and the import-only steps ("where", "weight",
  reminders, "You're set up"), the tour: later lanes.
* defaultProgram as an engine root (lead, point 5).
* The web bugs in findings 2-3 are not fixed (index.html is the lead's).

## Full suite

`node tests/run.js` from the root on 64fd1df (this branch's code commit, unwired): **372 specs
passed, exit 0**, onboardparity included (picked up from disk; not yet in REQUIRED). No flakes
seen (redesign5 and altadd passed).
