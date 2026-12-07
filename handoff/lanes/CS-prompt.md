# Lane CS: coach sharing on the phone (Sonnet)
Branch `claude/native-share` from `claude/native-staging`. Lane note `handoff/lanes/CS.md`.
Owner decision #6 (docs/native/OWNER-DECISIONS.md): "Yes links open in browser".

YOU OWN: new `mobile/src/ui/shares/**` (screens + the share-route client, e.g. ui/shares/client.ts),
ONE entry row in `mobile/src/app/settings.tsx` ("Share with a coach", hairline row, opens your sheet),
new tests `mobile/__tests__/shares*.test.tsx`, `docs/native/redesign/phone/cs/`, `handoff/lanes/CS.md`.
NOT a new route file under mobile/src/app (a new route changes which screen the router tests open
first; use a full-screen modal/sheet), NOT state/lib/packages (read-only; if an API is missing, write
it in CS.md), NOT proxy/* (no Worker change; the account Worker already has share routes:
proxy/accountworker.js ~614-715).

Copy the web's behaviour exactly (index.html ~67001-67229: expiry windows with the usual 30 days,
extras body/sleep/injury/notes OFF by default, credential checks, create/list/revoke calls, the
snapshot via the engine's `buildShareSnapshot`, `shareOpts`, `setShareOpt` which are already in
@element26/core). Use the phone's existing signed-in credentials the same way the rest of the app
calls the account Worker (find the existing client, e.g. lib/sync or state; reuse it read-only).
BUILD: a "Share with a coach" sheet: explain in one plain line what a coach sees; choose what to
include (extras off by default) and how long; Create -> show the link with Copy and the system share
sheet (React Native Share); the list of live links with expiry and Revoke (confirm first); signed-out
state explains that sharing needs an account; offline and server-error states. Links open in a
browser (no universal links). Editorial look (mobile/src/ui/editorial/*, E/ETYPE; handoff/lanes/RK.md);
VoiceOver labels; largest text. Tests with the network mocked: create with defaults (extras off),
revoke, list, signed-out, offline, server error; and that no secret is logged. No real user data, no
real network in tests, no deploys. `cd mobile && npx jest && npx tsc --noEmit` must pass. Browser
previews into docs/native/redesign/phone/cs/ (BROWSER PREVIEW). Push after every step. Read
handoff/lanes/_common.md for the general rules.
