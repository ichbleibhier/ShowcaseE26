/* ELEMENT 26 — DESIGN DECISIONS AND PREFERENCES.

   The project's memory of what the owner has approved, rejected and prefers, and why.
   Read before proposing anything: a question already answered here is not asked again,
   and a stated preference is applied to similar screens — with judgement, not blindly.

   Kept as a .js file holding JSON so the review center can load it when opened straight
   from disk (browsers refuse fetch() on file://). The object literal is valid JSON.

   by: "owner" = the owner decided; "claude" = decided on the owner's behalf under the
   standing instruction to fix obvious faults, open to reversal; "pending" = asked, no
   answer yet. Owner answers arrive in review/feedback/feedback.json and are copied here. */
window.E26_DECISIONS = {
  "updated": "2026-12-06",
  "preferences": {
    "identity": [
      {"rule": "Keep the liquid-glass identity: refracting 3D glass shapes over oversized lowercase type, prism rim on the one primary action, dark ground, cream ink.", "source": "owner brief, 2026-12-06", "by": "owner"},
      {"rule": "Every new screen, sheet or announcement uses the liquid-glass theme (glass shapes + oversized lowercase word), never a flat panel.", "source": "owner, 2026-12-06 (move announcement)", "by": "owner"},
      {"rule": "Glass shapes must never cover words a person needs to read.", "source": "owner brief §5 ('shapes that obstruct text')", "by": "owner"},
      {"rule": "Muscle codes styled like element symbols (Ch, LB, Ob…) are part of the brand (Element 26 = iron); always show them beside the full name.", "source": "observed in the design; kept", "by": "claude"}
    ],
    "language": [
      {"rule": "Plain words first; jargon (RPE, e1RM, MEV) only with a one-tap explanation.", "source": "owner brief §7-8", "by": "owner"},
      {"rule": "Status headlines are instructions where possible ('Ease off', 'Train as normal') so a beginner knows what to do without decoding a colour.", "source": "Body verdict fix, 2026-12-06", "by": "claude"}
    ],
    "layout": [
      {"rule": "One way back on every secondary page: a chevron before the title in the header.", "source": "Settings header unification, 2026-12-06", "by": "claude"},
      {"rule": "Touch targets at least 44px; grow the hit area invisibly rather than the drawing when the design is small on purpose.", "source": "Apple HIG / WCAG 2.5.8; existing C2 rule", "by": "claude"},
      {"rule": "Running text never under 14px; 12-13px only for captions and labels.", "source": "type scale fix, 2026-12-06", "by": "claude"}
    ],
    "typography": [], "color": [], "animation": [], "navigation": []
  },
  "decisions": [
    {"id": "D-001", "topic": "Session volume counts both sides of a one-limb pair", "by": "claude", "status": "done",
     "why": "Paired sets contributed 0 lb; a calculation error, not a preference."},
    {"id": "D-002", "topic": "Switching lb/kg with a log asks first and says it relabels, not converts", "by": "claude", "status": "done, owner review R05",
     "why": "The page promised a conversion the app does not do. A true conversion is a product decision (R05)."},
    {"id": "D-003", "topic": "Today: duration said once, not twice", "by": "claude", "status": "done"},
    {"id": "D-004", "topic": "History hero caption hidden visually (screen readers keep it)", "by": "claude", "status": "done",
     "why": "A front glass shape covered it and it duplicated the header's count."},
    {"id": "D-005", "topic": "Body amber verdict reads 'Train as normal' instead of 'Doing fine'", "by": "claude", "status": "done, owner review R03"},
    {"id": "D-006", "topic": "Workout tool row labelled; effort chip reads 'aim RPE 7' and explains on tap", "by": "claude", "status": "done, owner review R02"},
    {"id": "D-007", "topic": "Settings pages share one header and one back control; one icon per tile", "by": "claude", "status": "done, owner review R01"},
    {"id": "D-008", "topic": "Small body text 13 -> 14px", "by": "claude", "status": "done, owner review R04"},
    {"id": "D-009", "topic": "Rest timer: no disabled 'Use automatic rest' button; plain explanation instead", "by": "claude", "status": "done"},
    {"id": "D-010", "topic": "Plan: row label 'Session' -> 'Packed day'", "by": "claude", "status": "done"},
    {"id": "D-011", "topic": "Announce the move to the App Store and Google Play: glass screen ('moving.') at launch for every user, with Download my data and a support form", "by": "owner", "status": "done (deadline MOVE_BY = 2026-12-14, chosen by Claude from 'the next week or so')",
     "why": "Owner request 2026-12-06. Reopens daily until the data is downloaded; 'Remind me later' holds it for the day; always in Settings -> Help and support."},
    {"id": "D-012", "topic": "'Report a problem' becomes 'Contact support' with an 'I need help' option, at the top of Help and support", "by": "owner", "status": "done",
     "why": "Owner asked that support be reachable from Settings. Questions are filed as 'other' because the account service maps unknown kinds to 'bug'."},
    {"id": "D-013", "topic": "Glass on every tab again: Plan (ppl. capsules), Settings (glass cube), Research (refracting sheet over the count, or 'lab.' with none), Workout (clock under glass), Body (new 'body.' hero with a turning torus)", "by": "owner", "status": "done",
     "why": "Owner, 2026-12-06: the overall theme should have the shapes everywhere and they should look stunning like Today's X. Reverses redesign decision 1 (glass on Today and History only). Pages under a tab (settings pages, day editor, record book) stay plain because shapes landed on the values they show."},
    {"id": "D-014", "topic": "Redesign direction: A+C. Coach's structure and plain language (3 tabs, one set at a time, effort asked in words, progress as a story, settings as questions) drawn in Gallery's editorial style (no boxes, large glass pieces, glass navigation). Live liquid kept for the finish-workout moment", "by": "owner", "status": "in progress",
     "why": "Owner chose the recommended combination in R10, 2026-12-06. Next: prototype A+C on Today, Workout, Progress and Settings, and review it against the current app before building it into index.html."},
    {"id": "D-015", "topic": "Build A+C into the app, KEEPING FIVE TABS (Today, History, Body, Plan, Research + Settings). Revise the glass shapes: they must look amazing and satisfying to look at. Keep the rainbow (prism) highlight throughout the app: around primary buttons and other key controls", "by": "owner", "status": "in progress",
     "why": "Owner, 2026-12-06, answering R11: 'build it keep the 5 tabs and revise the shapes they don't look great they should look amazing and satisfying to look at, do whatever you can to make it so appealing, and also make sure the rainbow highlight color throughout the app is still there like around the buttons and stuff'. Rejects the 3-tab IA."},
    {"id": "D-016", "topic": "Live glass shapes everywhere (glass3d.js): every tab's hero gets an interactive, real-time refracting shape, including a new live X on Today. Pre-rendered clips stay only as the fallback where WebGL is missing", "by": "owner", "status": "revised by D-017",
     "why": "Owner chose the recommended option after seeing the shape lab and the current X side by side, 2026-12-06."},
    {"id": "D-017", "topic": "Today gets the ORIGINAL pre-rendered X back. Every other glass shape must reach that X's quality ('very high quality and satisfying looking like the original X')", "by": "owner", "status": "in progress",
     "why": "Owner, review R11 (revise), 2026-12-06 06:27Z: 'its good but first of all the shapes have to be very high quality and satisfying looking like the original x in the today tab, also bring back the original x in the today tab'."},
    {"id": "D-018", "topic": "Review answers 2026-12-06: R01 one back control, R02 named tools, R04 14px text, R09 'Packed day' approved as built; R03 'Train as normal' (A, as built); R06 keep the day artwork as it is (A); R07 yes, add a publish step for faster opening (A); R08 Body: summary first (A); R05 convert units properly (B)", "by": "owner", "status": "R03/R06 done; R05 built (tests/specs/unitconvert.mjs, docs/UNIT-CONVERSION.md); R07 built, not wired to deployment (docs/PUBLISHING.md); R08 built, owner review R13",
     "why": "Owner's review-center answers, feedback.json saved 2026-12-06T06:27Z."},
    {"id": "D-019", "topic": "Glass look: GREY SMOKE (look 11 in design/shapes/looks.html) on every live shape; Today keeps the original pre-rendered X", "by": "owner", "status": "revised by D-020",
     "why": "Owner, 2026-12-06, after the 12-look picker (R14): 'i like the gray smoke and original'."},
    {"id": "D-020", "topic": "Original pre-rendered glass on Today (X), Plan (pills), Research (torus) and Body (torus); live shapes elsewhere (History, Settings, Workout, the move notice) in the 'xmatch' look, built to match the original X's shading. Revised 6 Dec by the owner (\"the shading is off, look at the original X, that should be the shading for all shapes\"): the xmatch look now ports the original renderer's shading (tools/glass clear.py) into the live shader; guarded by tests/specs/glassoriginal.mjs. Config: GLASS_CONFIG.prerendered and GLASS_CONFIG.live3dLook in glass/glass-config.js", "by": "owner", "status": "done",
     "why": "Owner, 2026-12-06: 'I like the original better' then 'I meant original shade not shapes... I like the pills on the plan tab and torus on the lab tab better and the torus'."},
    {"id": "D-021", "topic": "App text must not read as AI-written, web and native. Checklist: the humanizer skill (blader/humanizer v4.0.0, MIT), mechanical rules in tools/copy/tells.mjs. Rolled out screen by screen with before/after review; cleaned screens are guarded by tests/specs/copytells.mjs (web) and mobile/__tests__/copy.test.tsx (native)", "by": "owner", "status": "pass 1 approved by owner (R15 A, 2026-12-06); next History, Plan, Body, Research, Settings", "why": "Owner, 2026-12-06: find an anti-slop skill so no text in the app sounds or reads as AI; apply to the current web app and the upcoming native app; screen by screen (A)."}
  ],
  "rejected": ["R03 B/C", "R05 A (relabel only)", "R06 B/C", "R08 B/C"],
  "requested_changes": ["R11: original X back on Today; all shapes to the X's quality"],
  "open_questions": []
};
