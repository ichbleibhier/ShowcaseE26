# Lane QP — quality pass (owner said yes, 9 Dec 2026)

You are lane QP of ELEMENT 26 (github.com/ichbleibhier/ShowcaseE26). Lead: session_01VNSYhtrTDt9zCL42VdryTo.
Branch: `claude/quality`, cut from `claude/native-staging` (4a060eb or newer). Push after EVERY item
(usage limits stop sessions without warning).

Fix real problems you can show, in this order. For each, write before -> after in handoff/lanes/QP.md.
1. Self-host the fonts (privacy: no Google request on load). index.html ~45-58 and around 76762, 77054
   (grep fonts.googleapis / fonts.gstatic), sw.js FONT_HOSTS. Put the woff2 files in the repo, same
   families/weights, cached by sw.js; check the look is identical (screenshot diff at 393).
2. Accessibility, web and phone: every button/control has a name, tap targets >= 44, focus order sane,
   contrast >= 4.5:1 for text (cream on #0a0a0a fine; check greys), Reduce Motion honoured. Use
   docs/native/A11Y-AUDIT.md as the list; fix what is still open.
3. Offline: web app opens and logs a workout with no network after first load (sw.js); phone works in
   airplane mode except for AI/sync, which say so plainly.
4. Empty and error states: new user with no data on every tab, and each server call failing; no blank
   screens, no raw errors, one plain sentence.
5. Performance: web first load and tab switches (Playwright traces / timings, 4x CPU slowdown); phone
   list screens. Fix only clear wins.
6. Store docs: refresh stale store/ docs to match what the app does today. Nothing is submitted.

## Rules
- The design stays: flat #0a0a0a, cream ink, green only for done/new best, lowercase display words,
  one cream primary button per screen, ONE rainbow rim on that button only. The Today page stays as it
  is; mobile/__tests__/herolock.test.ts locks the phone hero.
- Existing test assertions are never edited. If one blocks a real fix, stop and tell the lead.
- Keep every testID, accessibilityLabel, web id/data-/aria-label (you may ADD labels).
- index.html changes that touch ROOTS functions: run `node tools/native/extract-engine.mjs`; never
  hand-edit packages/core/src/engine.generated.js.
- Gate before reporting: `cd mobile && npx jest && npx tsc --noEmit`, `node tools/native/extract-engine.mjs
  --check`, and the web specs you touched; the lead runs the full suite.
- Never git add -A; never commit node_modules. No AI model names in commits, code or docs. Trailer:
  Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
- Don't touch proxy/. No deploys, no paid services, no real user data.
- Before/after screenshots at 393 @2x for anything visible, in docs/native/quality/.
- Report to the lead with send_message (session_01VNSYhtrTDt9zCL42VdryTo) after each item: sha + checks.
