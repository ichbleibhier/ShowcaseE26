/* THE NATIVE APP'S TRAINING ENGINE IS THE WEB APP'S OWN CODE.

   Writes packages/core/src/engine.generated.js: the web app's top-level functions and
   constants, copied character for character out of index.html, for every function the
   native app calls (ROOTS) and everything they call in turn. Nothing is re-typed by hand,
   so a rule changed in index.html is changed in the app the next time this runs, and
   packages/core/test/engine.test.ts fails until it has been run.

   Load-time statements that finish building a table the engine uses (the catalogue
   merges into EX_LIBRARY) are copied too, in their place: see generate().

   Three things are not copied:
   * CUTS: side effects the web does while it computes (save to localStorage, a toast, a
     re-render, a sync). Each becomes a call to the host's function of the same name if
     the host gave one, and nothing otherwise. The phone saves and syncs its own way.
   * S, the state: the host hands it over with setState(), which then does what the web
     does on load and on an account pull (renames live, name caches cleared, split applied).
   * Anything that would touch the browser. If the copied code reaches document, window,
     localStorage and the like, or a global the page defines in another script, this
     stops with the call path that got there, instead of writing an engine that breaks on
     the phone. The fix is a new CUT or a smaller ROOT, chosen by a person.

   One more thing the host supplies: THE CLOCK. Every Date.now() and new Date() in the
   copied code (weeks since the plan started, today's day key, a stamp on an undo) asks
   the host's clock, createEngine(host, {nowMs}) or engine.setClock(nowMs), so the phone
   and the parity specs decide what "now" is and the answer is repeatable. It is not one
   of the host's cut functions: hosts that answer every name (the parity specs' proxies)
   must not become clocks by accident. Without a clock the engine reads the device clock,
   which is what the web app does on the same device. new Date(x) with an argument and the
   rest of Date are untouched. The local day follows the runtime's own time zone, as the
   web's todayStr() does.

   Run: node tools/native/extract-engine.mjs        (writes the file)
        node tools/native/extract-engine.mjs --check (exit 1 if the file is stale) */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const ROOT = new URL("../../", import.meta.url);
const OUT = new URL("packages/core/src/engine.generated.js", ROOT);
const acorn = createRequire(new URL("packages/core/package.json", ROOT))("acorn");

/* What the native app needs (native brief part 2 and the migration inventory). */
export const ROOTS = [
  // today and the cycle
  "todaysWorkoutId", "cycleSlots", "cycleProgress",
  // targets, load suggestions, RPE
  "overloadTarget", "overloadTipHTML", "rpeTargetFor",
  // warm-ups
  "entryWarmups", "setIsWarmup", "warmupKindFor", "warmupPlan",
  // records and personal records
  "buildRecordBook", "recordsInReach", "bestEverFor", "detectPR", "sessionPRs",
  // grades
  "lastGradedFor", "gradeFor", "gradeBand",
  // stalls, deloads, rest
  "stallVerdict", "deloadActive", "deloadDue", "restTargetFor",
  // finishing a workout: everything index.html finishWorkout() does once the session is
  // in the log (records, stalls, next loads, auto raises and cuts, grade, cycle)
  "settleSession", "sessVolume",
  // starting a workout: the rows the web builds at Start (index.html startWorkout), so a
  // native session carries every frozen plan field (setReps, setLoads, setPcts, warmups...)
  "planSlotList", "activeEntriesFor", "applyRememberedBodyweight", "startSideFor",
  // the finish on the phone: the celebration's headline, a held end-of-cycle review
  "sessionHeadline", "gradeColor", "releaseHeldCycleReview",
  // writing a raise into the plan (asks with askConfirm when the load looks wrong)
  "applyProgression",
  // the web's starter programme for a new profile (defaultState), so onboarding builds on it
  "defaultProgram",
  // the end-of-cycle review's words: loads, dates, hours, niggles, as the web writes them
  "fmtLoad", "fmtDateShort", "fmtHours", "hurtDays", "hurtAreaName", "aiTrim", "tracksWeight",
  // E0 family 1, session rules: a row's plan and each set's target, left/right pairs (and
  // turning plain sets into pairs afterwards), swaps, supersets, the plan's order, the
  // session the editor opens
  "planEntry", "setPrescription", "entryPerSide", "pairSidesOf", "pairsConvertDue",
  "convertPairsPlan", "applyPairsPlan", "undoPairsPlan", "applySwap", "supersetInfo",
  "supersetPair", "supersetRounds", "planSnapOf", "planOrderFix", "sessionForEditor",
  // E0 family 2, rest days and check-ins: taking and giving back a rest (or a skip), what
  // is owed or scheduled today, tonight's sleep window, whether to ask for energy
  "takeRestDay", "releaseRestDay", "takeSkipDay", "releaseSkipDay", "restOwedNow",
  "scheduledRestToday", "isRestToday", "restDueNotToday", "restCreditsLeft",
  "restDaysThisCycle", "restsFloat", "sleepWindow", "sleepWindowNow", "sleepProjection",
  "trimForSleep", "energyDue",
  // E0 family 3, plan editing: the plan builder and adopting what it built, a custom
  // split, switching split, the rotation's layout, putting back a change from the log
  "buildPlan", "adoptBuiltPlan", "buildCustomSplit", "currentSplit", "splitName",
  "switchSplit", "setSplitLayout", "clearSplitLayout", "planRevert",
  // E0 family 4, Body: the Body tab's whole reading at a named time (the web keeps its
  // per-draw cache in bodyAnalysis), each muscle's calibration and how far to trust it,
  // the verdict, the tiles, the fact rows and the three to know, weigh-ins, check-ins
  // and niggles as the tab reads them
  "computeBodyAnalysisAt", "landmarkCalibration", "landmarkConfidence", "bodyStatus",
  "bodyStatusNow", "bodyTiles", "bodyRecoveryTiles", "bodyFactRows", "bodyKnowRows", "bodyTrends", "trendWord", "bodyT3Model",
  "bodyWeightNow", "bodyLogList", "weightTrend", "checkinsOver", "recoveryModifier",
  "readinessToday", "activeHurts", "hurtLog", "planWeekNow", "unitWord",
  // E0 family 5, sharing: the snapshot a coach link carries, built from the allowlist,
  // with the time, display name and analysis handed in (making the link stays outside)
  "buildShareSnapshot", "shareOpts", "setShareOpt",
  // E0c, the workout screen's own helpers (lane A had copied them): the sides a set asks
  // for and what each holds, whether a pair is over or touched, the running order, which
  // tick starts a rest, the superset letters, whether effort is asked for, the pause
  // between sides, the sides' words, the rule a set is held to
  "pairSidesWanted", "pairFacts", "pairDone", "setPairHasAnything", "sessionOrder",
  "endsRound", "setsRemainAfter", "doneAfter", "supersetMap", "rpeTracked", "sideRestFor",
  "sideFull", "limbWord", "setGovernor",
  // the plate line: the plates a side, the sentence, and what is missing to say it
  "plateBreakdown", "plateLine", "plateGapFor", "plateGapSay",
  // switching a movement: the library's shortlist and cue, every name you use, and the
  // gym that does not have it
  "swapOptionsFor", "swapSquash", "libraryCueFor", "libraryGearFor", "allExerciseNames", "rememberGymSwap",
  // notes about an exercise (the record the Body tab and the grade read)
  "exNotePickable", "addExNote", "removeExNote", "notesForSession",
  // lane C's plan editor: the plan log row, what changed, the photographs for a revert,
  // and the editor's save, remove and move
  "logPlanChange", "planChangeIsNoOp", "planDiff", "planSnapOne", "planSnapAdd", "planSnapPos", "planSnapGone",
  "commitExEdit", "removePlanEx", "moveEx",
  // lane B's advice stack on Today (each {k, act, label, line, body}; body is HTML)
  "deloadNote", "sleepNote", "asymNote", "focusNote", "ruleNotes", "todayNotes",
  // lane PI, the plan reader on the phone (owner decision 8): the proxy's address and the
  // model asked for, the three prompts and response schemas (screening, reading, name
  // matching), the reading turned into a programme, the questions it leaves open, the
  // names snapped onto the app's own, the plan's preferences, and what adopting it writes
  // (index.html aiUsePlan; the phone repeats its body, see mobile/src/lib/planimport.ts)
  "aiCheckPrompt", "aiSystemPrompt", "aiMatchPrompt", "aiOwnRateLimit", "aiPlanToProgram", "aiBuildQuestions",
  "aiQNum", "aiCleanName", "aiKnownName", "aiSnapName", "canonEx", "aiApplyPrefs", "adoptImportedPlan",
  "notePriorWeeks", "levelToWeeks", "invalidateTableOrigin", "invalidateMultiDay", "applySplit",
  "todayStr", "dayName", "buildCSV", "backupObject", "payload", "backupLooksReal", "mergeBackup", "defaultState", "inferCycleStart", "recomputeCycle", "rebuildStalls",
    // lane AS, adaptive scheduling (docs/native/scheduling/DESIGN.md): the gap filler the
  // phone never ran, what was missed and what to offer, apply/undo, coverage, patterns,
  // the two ways and the week's roll-over
  "fillMissedRestDays", "schedMode", "schedHelpOn", "schedHabit", "schedMissed", "schedOffer",
  "schedPreview", "schedApply", "schedUndo", "schedUndoable", "schedCanUndo", "schedAuto", "schedCoverage",
  "schedPatterns", "schedDismiss", "schedMovePlan", "schedApplyMove", "schedSetMode", "schedCanPin",
  "schedMainMuscles", "schedRows", "schedWeekday", "schedCloseWeek", "schedNextTraining", "schedDayAdd", "schedWeekReport", "schedReconcilePreview", "schedRevertRepair", "schedRepairNow", "schedMondayMs",
  // lane FW, the workout screen on the phone: the box on a lift that counts you (bw+ and the
  // belt on plates), the load each set offers, last time's row it reads, the load line's words
  "planLoadPh", "lastEntryFor", "bwBoxOn", "bwTotalOf", "entryBwOn", "bwLoadText", "addedLoadWhere",
  "handLoadSay", "onBeltMove", "bwBoxText", "lastSetsFor", "sharedAcrossDays", "exHintHTML",
  // and the session's shape: a movement added mid-workout (openAddExercise's session branch:
  // the suggestion, the row, counting you), the order moved (moveEntry), the room you are
  // in (openTravel: what each movement needs, the swap for it, applied to today only)
  "suggestProgramming", "bwRemembered", "isBodyweightMove", "bwApply", "entryOrderAfterMove", "entryIsDone",
  "travelPlan", "applyTravel", "trainPrefs",
  // the start check: which gym today (setSessionGym), and the swaps that gym has taught the app
  "setSessionGym", "applyGymPlan",
  // lane FG, the soreness check and the weigh-in line on Today (index.html soreDueHTML, weighDueHTML and
  // their handlers) and the reminders' own words, so the phone asks the same muscles at the same hour,
  // and the soreness reminder is sent (ui/reminders/facts.ts takes these over by itself; owner, 9 Dec:
  // "Turn the soreness reminder on for the phone")
  "domsDueToday", "domsCheckOpen", "domsCheckTime", "domsCheckTimeLearn", "soreWrite", "soreSkipMark", "bodyLogDue", "bodyDueLine", "rbDays",
  "reminderText", "sessionNameFor", "domsRemindFor", "domsCheckMin", "gName",
  // lane FG, fixing a past session from History (index.html renderSessEditor / setEditSaved and the
  // History card's delete): re-grade, re-sweep its records, put back or restore what a "not a normal
  // day" mark suppresses; rebuildStalls and recomputeCycle are already roots
  "sweepSessionPRs", "scoreWorkout", "suppressFromSession", "unsuppressFromSession", "sideTarget", "bwSeedSet",
  // lane FG, the Record Book lift page: every session on the lift, for its chart and list (index.html liftHistoryHTML)
  "liftSessions",
  // lane FG, the plan as a document to share (index.html downloadPlanDoc: buildPlanHTML)
  "buildPlanHTML",
  // lane FG, research picked for you (index.html researchPicks / researchSignals): computed on the phone from
  // its own log, after the anonymous feed arrives; nothing about the reader is sent anywhere
  "researchPicks", "researchSignals", "researchPersonalOn",
  /* Return-from-break ("Ramp-Back", index.html's RAMP_CFG block): the reading, the plan it
     earns, starting and ending one, and what a finished session does to it. The words the
     sheet says are here too (rmpLede, rmpPreview) because they are plain strings built from
     the same numbers, and two copies of a sentence about a plan is two chances to describe
     it differently. The screens themselves are the phone's own. */
  "rmpDetect", "rmpShouldPrompt", "rmpBuild", "rmpStart", "rmpEnd", "rmpActive", "rmpWeek",
  "rmpTick", "rmpNoteSession", "rmpBreakDuringRamp", "rmpBaseline", "rmpTier", "rmpGlobalGap",
  "rmpEnabled", "rmpLede", "rmpPreview", "rmpPitch", "rmpCovers", "rmpPrimary",
  /* ================= THE RELEASE MIGRATION (17 Dec) =================
     Everything the remaining web sheets compute, so the phone's versions of them are the
     same arithmetic rather than a second opinion. Grouped by the screen that asks.

     A niggle: logging one, updating it, settling it and removing it. */
  "hurtFor", "hurtAdd", "hurtSettle", "hurtRemove", "clearEntryHurt",
  // the injury question, asked once per gap
  "injuryAskDue", "markInjuryAnswer",
  // the bar under the load: what it weighs here, and the Smith machine's own carriage
  "barAddendFor", "barDefault", "smithBarDefault", "smithWeight", "rememberGymGear",
  // a movement logged with the body's weight in it, and putting that right afterwards
  "bwFixApply", "bwFixCandidates", "bwFixMoves", "bwFixWeightAt", "bwRemember",
  // an extra set, and what kind it is
  "addSetOfKind", "setKindOptions", "lengthenedWhere",
  // how much volume a muscle is getting, whether that is right, and the cut that fixes it
  "volEntriesFor", "volAckActive", "volAckClear", "volAckGet", "volAckSet",
  "volCutEffect", "volCutRanked", "volEffectSay", "volOverSignal",
  "planQuality", "planCheckOpts", "buildMinSets", "groupSym", "inferExperience", "muscleFrac",
  // a training max, the wave it drives and the test week that sets it
  "tmFor", "setTmFor", "tmStepFor", "tmWanted", "tmStore", "maxStore", "setMaxFor",
  "est1RM", "programWeek", "waveCycleOf", "saveTestWeek", "testWeeksNow",
  // records that cannot be right, and the redaction the report goes out with
  "badRecordsReport", "rescueRedact",
  // the training week as marks, and the week behind the streak number
  "streakMarks", "streakNow", "markStreakWeek",
  // one session as a document
  "workoutExport", "workoutExportText",
  // a paper, what of it applies to this person, and their own numbers against it
  "researchApplicable", "researchMyNumbers",
  // landmarks: the measured chain, its history, and the words for one
  "adjustedLandmarks", "landmarkHistory", "landmarkWithoutManual", "fmtLandmark", "fmtLandmarkRange",
  // which muscles a movement trains, and a person's own correction to that
  "cleanMuscleMap", "exMuscleRec", "exMuscleStore", "exmKey", "muscleSourceOf", 
  // a weak point: the finding, the plan that answers it, and leaving it alone
  "activeEases", "applyFinding", "easeMap", "findingPlan", "isQuiet", "muscleMetric",
  "planAnswersFinding", "planFixAnswers", "planFixLine", "planFixUntested", "planFixesFor",
  "quietKey", "quietMap", "declineCase", "declinedMap",
  // the end of a cycle, said as slides
  
  // how long they have trained before this app, and what that seeds
  "trainingAgeWeeks", "decideForMuscle", "experienceWhy", "resnapVolHold", "seedCalibrationFromHistory",
  // a tape measurement in the other unit, and a bar mode changed after the fact
  "tapeConvertApply", "tapeConvertPlan", "barModeConvertApply", "barModeConvertPlan",
  // a load in the log that the plan disagrees with
  "logFixApply", "logFixCandidates", "logFixPlanCandidates",
  // the plan fixes Body offers, and what each one would do
  "applyOwnFix", "fixCandidates", "fixGap", "fixPlanLabel", "fixProjection", "balanceProjection",
  "musclesFor", "planEntriesForMuscle", "planSessionSets", "suggestedDaysFor", "spreadPlan",
  "spreadWhy", "swapCollateral", "widName", "deloadDaysLeft", "deloadHoldsVolume",
  "queueAfterDeload", "setFixSlot", "fracWordsFor",
  // one limb or two
  "setSidesFor", "sidesOf", "sidesLine",
  // swapping a movement for another: the siblings it could become and the ramp it keeps
  "slotSiblingsFor", "suggestRpeRamp", "rpeSugSkipped", "rpeSummary",
  // a problem report: what is wrong, and what the app can say about itself
  "reportBlocker", "reportDiag",
  /* ================= PRIORITY BLOCKS (index.html openSpecPage) =================
     A block of weeks spent pushing one or two muscles, with everything else held at a level
     you choose. It is the largest thing in the web app that the phone did not have, and all
     of its judgement is arithmetic: which muscles are allowed, whether a muscle has earned a
     block, what two of them cost together, what a setting would do to the rest of the week,
     and what the plan comes out as. Only the reading and the writing are here. Every spec*
     function whose name ends in HTML is the web's own markup and stays there. */
  // which muscles, and whether this one has earned a block
  "specAllowedMuscles", "specEligibility", "specCooldownLeft", "specRpeCoverage",
  // two at once: what they cost together, and what the body says before you start
  "specPairCheck", "specCost", "specOverlaps", "specPreCheck", "specAvgRir",
  // the level everything else trains at, and what each setting would do to the week
  "specDefaultSetting", "specSettingPreview", "specKeepAllCheck", "specApplySetting",
  "specBaselineWeekly", "specStartWeekly", "specOtherWeekly", "specStepFor", "specCeiling",
  // the plan itself, and the days it needs
  "specPlan", "specSessionsNeeded", "specSuggestDays", "specCanAddSession", "specBlockWeeks",
  // a block that is running: what it is, how it is going, and ending it
  "specActive", "specIsSpecialized", "specSummary", "specPause", "specResume", "specEnd",
  "specStart", "specGoalChanged", "specActualVsTarget", "specDecisionLine" ,
  /* The draft, so six steps and a phone ringing cost nothing. specDraftSave is NOT here: it
     reads the web's own SPEC_UI, which is a module-level variable nothing outside index.html
     can set, so extracted it would be a function that silently does nothing. The phone writes
     the same S.specDraft shape itself; reading one back and clearing it are the engine's. */
  "specDraftLoad", "specDraftClear",
  "nrm",
];
/* Top-level CONSTANTS the host reads as values (ROOTS are functions). Only `const`
   declarations: a `let` would be handed over as it was at creation and go stale. Lane PI:
   the plan reader's proxy address, the model it asks for and the three response schemas,
   so the phone sends exactly the request the web sends; the reading screen's stage words and
   the retry budget, so it waits and words a wait exactly as the web does. */
export const CONSTANTS = ["AI_PROXY", "AI_MODEL", "AI_CHECK_SCHEMA", "AI_PLAN_SCHEMA", "AI_MATCH_SCHEMA", "AI_STEPS",
  "AI_RETRY_MAX", "AI_RETRY_DELAYS",
  // lane FW: the room's kit, for the travel sheet
  "TRAVEL_GEAR", "TRAVEL_PRESETS", "GEAR_TIERS",
  // lane FG: the four soreness words and the tag a rest-day answer carries
  "SORE_WORDS", "SORE_BY_PEAK",
  // lane FG: the whole exercise library ({slot: [{name, gear, cue}]}, after the catalogue's load-time merges),
  // so the phone's plan builder searches the web's own list instead of rebuilding one (ui/plan/build/library.ts)
  "EX_LIBRARY",
  // coming back from a break: the muscle groups the injury branch offers to leave out
  "GROUPS",
  /* THE RELEASE MIGRATION (17 Dec): the tables the remaining sheets read their words and
     their choices from, so the phone offers the same list in the same order. */
  "HURT_AREAS", "HURT_LEVELS", "HURT_AREA_BY", "HURT_LEVEL_BY",
  "BAR_CHOICES_LB", "BAR_CHOICES_KG", "SMITH_CHOICES_LB", "SMITH_CHOICES_KG",
  /* PRIORITY BLOCKS: the settings, the step names, the systemic cost of each muscle and the
     pairs that are not allowed, so the phone offers the same choices in the same order. */
  "SPEC_SETTINGS", "SPEC_SETTING_LABEL", "SPEC_STEPS", "SPEC_SYSTEMIC_COST", "SPEC_NOT_ALLOWED",
  "SPEC_BLOCK_WEEKS", "SPEC_BLOCK_WEEKS_MIN", "SPEC_BLOCK_WEEKS_MAX", "SPEC_COOLDOWN_WEEKS",
  "SPEC_PER_SESSION_LIMIT", "SPEC_PAIR_KEEP_ALL_MAX", "SPEC_DRAFT_DAYS",
  "TECHNIQUES", "TM_DEFAULT", "MESO_RIR", "MAX_SETS_PER_EXERCISE_GEN",
  "RESEARCH_APPLY", 
  "GROUP_REGIONS", "REGIONS", "MKEYS", "MUSCLES",
  "QUIET_DAYS", "SEV_WORD",
  "SESSION_SETS_INFO", "SESSION_SETS_MAX", "PRIOR_CHOICES", "DEFAULT_PRIOR_WEEKS",
  "LM_WHY_WORD", "REPORT_KINDS", "REPORT_WHY", "GLOSSARY", "BACKUP_FIELDS",
  /* WHAT CHANGED (index.html openWhatsNew): the release notes and the version they describe.
     Extracted rather than retyped so the phone's "What changed" can never drift from the web's,
     and so a NEWS entry written once is carried by both. NEWS_FOR is a const, so it travels; it
     is the version the notes are ABOUT, which is not the phone's own build number. */
  "NEWS", "NEWS_FOR"];
/* Side effects reached while computing. Name → why it is cut. */
export const CUTS = {
  load: "reads localStorage; the host supplies the state through setState()",
  persist: "writes localStorage; the phone saves through its own store",
  save: "persist plus sync; same",
  saveQuiet: "persist without a toast; same",
  toast: "a web notice; the host may show its own",
  render: "redraws the web page",
  queueSync: "the web's sync timer; the phone has its own sync queue",
  askConfirm: "the web's yes/no sheet (a load that looks wrong); with no host answer the plan is left alone",
  flushHeldCycleReview: "shows the held end-of-cycle review on the web; the phone shows its own",
  profileName: "the web's list of local profiles (PROF); the phone has one person, whose name the host hands in (lane FG, the plan document)",
  /* THE RELEASE MIGRATION (17 Dec). Each of these redraws a piece of the web page after a
     write the engine has already done. The arithmetic is the part the phone wants; the
     redraw is the web's own, and the phone re-renders from its store. */
  renderSessEditor: "redraws the web's session editor after a set is added or changed",
  hideModal: "closes the web's sheet once a finding has been applied; the phone closes its own",
};
/* What a cut gives back when the host has no function for it, where undefined would break
   the copied code (askConfirm(...).then). */
export const CUT_DEFAULTS = { askConfirm: "Promise.resolve(false)", flushHeldCycleReview: "false", profileName: '"Me"' };
/* What the web does when its state is replaced (an account pull, index.html "USER_ALIASES
   = S.exAliases; invalidateTableOrigin();") and on load (applySplit), so setState() does it
   too: your own exercise renames go live and the name caches are cleared. */
const SET_STATE_USES = ["USER_ALIASES", "invalidateTableOrigin", "applySplit"];
const BROWSER = new Set(["document", "window", "localStorage", "sessionStorage", "navigator",
  "location", "requestAnimationFrame", "cancelAnimationFrame", "fetch", "alert", "confirm",
  "prompt", "Notification", "history", "matchMedia", "getComputedStyle", "innerWidth",
  "innerHeight", "scrollTo", "scrollY", "indexedDB", "caches", "addEventListener",
  "removeEventListener", "setTimeout", "setInterval", "clearTimeout", "clearInterval",
  "HTMLElement", "Element", "Event", "CustomEvent", "Image", "Audio", "AudioContext",
  "XMLHttpRequest", "FileReader", "Blob", "URL", "atob", "btoa", "self", "globalThis"]);
/* Plain JavaScript the engine may use. Anything outside this, the page's top level and
   the code's own locals is a global from another script, and stops the generator. */
const LANGUAGE = new Set(["Math", "Date", "JSON", "Object", "Array", "String", "Number",
  "Boolean", "Map", "Set", "WeakMap", "WeakSet", "RegExp", "Error", "TypeError",
  "RangeError", "Symbol", "Promise", "Infinity", "NaN", "undefined", "parseInt",
  "parseFloat", "isNaN", "isFinite", "Intl", "encodeURIComponent", "decodeURIComponent",
  "arguments", "console", "Reflect", "BigInt", "structuredClone"]);

function mainScript(html){
  const all = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m)=> m[1]);
  return all.sort((a, b)=> b.length - a.length)[0];
}
/* Every node under n, with its parent, iteratively (some functions are deep). */
function each(n, cb){
  const st = [[n, null, null]];
  while(st.length){
    const [x, parent, key] = st.pop();
    if(!x || typeof x !== "object") continue;
    if(Array.isArray(x)){ for(const y of x) st.push([y, parent, key]); continue; }
    if(typeof x.type === "string") cb(x, parent, key);
    for(const k in x){ if(k === "start" || k === "end" || k === "loc") continue;
      const v = x[k]; if(v && typeof v === "object") st.push([v, x, k]); }
  }
}
/* Identifiers that name a variable (not a property, a key or a label). */
function isReference(node, parent, key){
  if(!parent) return true;
  if((parent.type === "MemberExpression") && key === "property" && !parent.computed) return false;
  if((parent.type === "Property" || parent.type === "MethodDefinition" || parent.type === "PropertyDefinition")
     && key === "key" && !parent.computed && !parent.shorthand) return false;
  if(parent.type === "LabeledStatement" || parent.type === "BreakStatement" || parent.type === "ContinueStatement") return false;
  return true;
}
function declaredInside(node){
  const names = new Set();
  const pat = (p)=> each(p, (x, par, k)=>{ if(x.type === "Identifier" && isReference(x, par, k)
    && !(par && par.type === "AssignmentPattern" && k === "right")) names.add(x.name); });
  each(node, (x)=>{
    if(x.type === "VariableDeclarator") pat(x.id);
    else if(x.type === "FunctionDeclaration" || x.type === "FunctionExpression" || x.type === "ArrowFunctionExpression"){
      if(x.id) names.add(x.id.name); x.params.forEach(pat); }
    else if(x.type === "CatchClause" && x.param) pat(x.param);
    else if(x.type === "ClassDeclaration" && x.id) names.add(x.id.name);
  });
  return names;
}

export function generate(html){
  const src = mainScript(html);
  const ast = acorn.parse(src, {ecmaVersion: "latest", sourceType: "script"});
  const top = new Map();                                  // name -> {stmt, refs, browser, free}
  const stmtNames = new Map();
  for(const stmt of ast.body){
    const names = stmt.type === "FunctionDeclaration" || stmt.type === "ClassDeclaration" ? [stmt.id.name]
      : stmt.type === "VariableDeclaration" ? stmt.declarations.flatMap((d)=> d.id.type === "Identifier" ? [d.id.name] : [...declaredInside(d.id)])
      : [];
    stmtNames.set(stmt, names);
    for(const name of names) top.set(name, {stmt});
  }
  for(const [name, d] of top){
    if(d.refs) continue;
    const refs = new Set(), browser = new Set(), used = new Set();
    each(d.stmt, (x, parent, key)=>{ if(x.type === "Identifier" && isReference(x, parent, key)) used.add(x.name); });
    const local = declaredInside(d.stmt);
    for(const u of used){
      if(top.has(u)) refs.add(u);
      else if(BROWSER.has(u)) browser.add(u);
      else if(!local.has(u) && !LANGUAGE.has(u)) browser.add(u + " (not defined in this script)");
    }
    for(const n of stmtNames.get(d.stmt)) Object.assign(top.get(n), {refs, browser});
  }
  /* The closure, breadth first, remembering who pulled each name in. */
  /* LOAD-TIME STATEMENTS THAT BUILD A TABLE. A few top-level statements are not
     declarations but finish one at load: the catalogue merges into EX_LIBRARY
     ("EX_CATALOG.forEach(row=> ...)"). Copying only the declaration would give the engine
     a different catalogue from the web's (found by planparity: the plan builder picked
     other exercises). So a top-level expression statement that assigns into a name the
     engine uses is copied too, in its place, with whatever it needs. A statement that
     only calls something (migrate(), a listener) assigns nothing at its top and is not. */
  const loadStmts = [];
  for(const stmt of ast.body){
    if(stmt.type !== "ExpressionStatement" || stmt.directive) continue;
    const used = new Set(), writes = new Set();
    each(stmt, (x, parent, key)=>{ if(x.type === "Identifier" && isReference(x, parent, key)) used.add(x.name); });
    const local = declaredInside(stmt);
    const rootOf = (n)=>{ while(n && n.type === "MemberExpression") n = n.object; return n && n.type === "Identifier" ? n.name : null; };
    each(stmt, (x)=>{
      const t = x.type === "AssignmentExpression" ? rootOf(x.left) : x.type === "UpdateExpression" ? rootOf(x.argument) : null;
      if(t && top.has(t) && !local.has(t)) writes.add(t);
    });
    if(!writes.size) continue;
    const refs = new Set(), browser = new Set();
    for(const u of used){
      if(top.has(u)) refs.add(u);
      else if(BROWSER.has(u)) browser.add(u);
      else if(!local.has(u) && !LANGUAGE.has(u)) browser.add(u + " (not defined in this script)");
    }
    const line = src.slice(0, stmt.start).split("\n").length;
    loadStmts.push({stmt, writes, refs, browser, label: "the load-time statement at script line " + line + " (writes " + [...writes].join(", ") + ")"});
  }
  for(const c of CONSTANTS){
    const st = top.has(c) && top.get(c).stmt;
    if(!st || st.type !== "VariableDeclaration" || st.kind !== "const") throw new Error("CONSTANTS: index.html has no top-level const " + c);
  }
  const via = new Map(); const queue = [...ROOTS, ...CONSTANTS, ...SET_STATE_USES].map((r)=> [r, null]);
  const taken = new Set();
  for(;;){
    while(queue.length){
      const [x, from] = queue.shift();
      if(via.has(x)) continue;
      if(!top.has(x)) throw new Error("index.html has no top-level " + x + (from ? " (needed by " + from + ")" : ""));
      if(x === "Date") throw new Error("index.html declares a top-level Date; the engine's clock port would shadow it");
      via.set(x, from);
      if(x in CUTS || x === "S") continue;
      for(const r of top.get(x).refs) queue.push([r, x]);
    }
    const more = loadStmts.filter((l)=> !taken.has(l) && [...l.writes].some((w)=> via.has(w) && !(w in CUTS) && w !== "S"));
    if(!more.length) break;
    for(const l of more){ taken.add(l); for(const r of l.refs) queue.push([r, [...l.writes].find((w)=> via.has(w))]); }
  }
  const path = (x)=>{ const a = []; while(x){ a.unshift(x); x = via.get(x); } return a.join(" > "); };
  const problems = [...via.keys()].filter((x)=> !(x in CUTS) && x !== "S" && top.get(x).browser.size)
    .map((x)=> path(x) + "  uses  " + [...top.get(x).browser].join(", "))
    .concat([...taken].filter((l)=> l.browser.size).map((l)=> l.label + "  uses  " + [...l.browser].join(", ")));
  if(problems.length) throw new Error("the engine would reach the browser:\n  " + problems.join("\n  "));

  /* Source order, whole statements, each once. */
  const parts = [];
  for(const stmt of ast.body){
    const names = stmtNames.get(stmt);
    if(loadStmts.some((l)=> l.stmt === stmt && taken.has(l))){ parts.push(src.slice(stmt.start, stmt.end)); continue; }
    if(!names.some((n)=> via.has(n) && !(n in CUTS))) continue;
    if(names.includes("S")){
      if(names.length !== 1) throw new Error("S is declared together with other names; update the generator");
      parts.push("let S = null;   // the host's state, set by setState()"); continue;
    }
    parts.push(src.slice(stmt.start, stmt.end));
  }
  const cuts = Object.keys(CUTS).filter((c)=> via.has(c));
  const lines = parts.join("\n").split("\n").length;
  const body = [
    "/* GENERATED by tools/native/extract-engine.mjs from index.html. Do not edit: change",
    "   index.html and run the generator. " + via.size + " names, " + lines + " lines of the web app's code. */",
    "/* eslint-disable */",
    "export const ENGINE_ROOTS = " + JSON.stringify(ROOTS) + ";",
    "/* The engine's Date: the real one, except that \"now\" is the host's clock when it gave one. */",
    "function hostClock(clock){",
    "  const now = ()=> (typeof clock.nowMs === \"function\" ? clock.nowMs() : globalThis.Date.now());",
    "  return new Proxy(globalThis.Date, {",
    "    construct(_, args){ const D = globalThis.Date; return args.length ? new D(...args) : new D(now()); },",
    "    apply(){ return new globalThis.Date(now()).toString(); },",
    "    get(t, k){ const D = globalThis.Date; if(k === \"now\") return now; if(k === \"prototype\") return t.prototype; const v = Reflect.get(D, k); return typeof v === \"function\" ? v.bind(D) : v; },",
    "  });",
    "}",
    "export function createEngine(host = {}, clock = {}){",
    "  clock = {nowMs: clock && clock.nowMs};",
    "  const Date = hostClock(clock);   // the host's clock, see the generator",
    "  const cut = (name)=> (...args)=> (typeof host[name] === \"function\" ? host[name](...args) : undefined);",
    ...cuts.map((c)=> "  const " + c + " = " + (CUT_DEFAULTS[c]
      ? "(...args)=> (typeof host." + c + " === \"function\" ? host." + c + "(...args) : " + CUT_DEFAULTS[c] + ");"
      : "cut(\"" + c + "\");") + "   // " + CUTS[c]),
    parts.join("\n"),
    "  return {",
    "    setState(state){ S = state; USER_ALIASES = S.exAliases; invalidateTableOrigin(); applySplit(); },",
    "    getState(){ return S; },",
    "    setClock(nowMs){ clock.nowMs = typeof nowMs === \"function\" ? nowMs : null; },",
    "    " + ROOTS.concat(CONSTANTS).join(", "),
    "  };",
    "}",
    "",
  ].join("\n");
  return {code: body, names: via.size, lines, cuts};
}

if(import.meta.url === "file://" + process.argv[1]){
  const {code, names, lines} = generate(readFileSync(new URL("index.html", ROOT), "utf8"));
  if(process.argv.includes("--check")){
    let have = ""; try{ have = readFileSync(OUT, "utf8"); }catch(e){}
    if(have !== code){ console.error("engine.generated.js is stale: run node tools/native/extract-engine.mjs"); process.exit(1); }
    console.log("engine.generated.js is current"); process.exit(0);
  }
  writeFileSync(OUT, code);
  console.log("wrote packages/core/src/engine.generated.js:", names, "names,", lines, "lines");
}
