# Lane CS: coach sharing on the phone (branch claude/native-share)

Status: done and pushed. Gate: `cd mobile && npx jest && npx tsc --noEmit` = 61 suites, 476 tests pass (60 suites / 459 tests before, +1 suite / +17 tests), tsc clean.
herolock untouched. Owner decision #6: links open in a browser (no universal links).

## What it is
Settings has one hairline row, "Share with a coach" (testID `open-share`, "needs an account" when signed out). It opens a sheet (kit `Sheet`, no new route):
* one plain line on what a coach sees; read-only, no account needed;
* how long: 7 / 30 / 90 days, 30 by default (radio group);
* four extras, body, sleep, injuries, notes, all OFF by default, each with the web's own description and "In the link / Not in the link";
* **Make a link** (the one cream button): an alert reads back what goes in and for how long first ("Make a share link?", the web's wording), then builds the snapshot with the engine's `buildShareSnapshot`, runs the web's forbidden-pattern check (account ID, long hex, "key", "token", "keyHash", "endpoint", ghp_, BEARER; also over 1 MB) and POSTs `/share`;
* the new link shown (selectable text) with "Send or copy the link" = React Native `Share.share` (the system sheet, which has Copy);
* live links (GET `/shares`) with expiry ("Stops working Jan 4, in 29 days"), Send or copy, and Revoke (confirm first: "Revoke this link?"; DELETE `/share/<token>`), plus Refresh;
* signed out: says sharing needs an account, calls nothing; offline (NetInfo or a failed fetch): says so, sends nothing; 401/404/409/429/500 each said in plain words (404 = "this account service does not do sharing yet", as the web).
Choices (days, extras) are stored in `state.shareOpts` through `app.replaceState`, the same field as the web's `S.shareOpts`, so they sync.

## Files
New: `mobile/src/ui/shares/client.ts` (routes, snapshot guard, option helpers, link URL), `ShareSheet.tsx`, `index.ts`; `mobile/__tests__/shares.test.tsx`; `docs/native/redesign/phone/cs/` (shots.mjs + 5 browser previews).
Edited: `mobile/src/app/settings.tsx` (+5 lines: two imports, `shareOpen` state, the row and the sheet).
Nothing in state/lib/packages/proxy was touched.

## Checks (real output)
* `npx jest __tests__/shares.test.tsx`: 17 passed. Covers: defaults (30 days, extras off), create with defaults (confirm first, nothing sent before the yes, Authorization header, `data.of` all false, no body/sleep/injuries/notes keys, no key or ID in the payload, link shown, system share called), extras on (read-back text, sent), snapshot guard refuses an account-ID-looking name, list + revoke (confirm first, DELETE path), Keep it revokes nothing, signed out, offline, network failure mid-way, 500/401/404/429/409, failed revoke keeps the link, no secret in any console call (and no console.* in the new files), VoiceOver labels.
* Full gate: 61 suites / 476 tests pass; `npx tsc --noEmit` clean.
* Browser previews (BROWSER PREVIEW, not an iPhone; the account service is a Playwright route stub, no real network): `docs/native/redesign/phone/cs/1-signed-out.png ... 5-server-error.png`. Regenerate: `cd mobile && EXPO_OFFLINE=1 npx expo export --platform web --output-dir .expo-export/web`, then `node docs/native/redesign/phone/cs/shots.mjs`.

## Spec changes old vs new
None. No existing assertion edited.

## Decisions and gaps for the lead
1. **Link base URL.** The phone has no `location`, so `SHARE_PAGE` in client.ts is `https://ichbleibhier.github.io/ShowcaseE26/` (+ `#share=<token>`, what the web viewer reads). That is my best reading of the repo (docs/history/HANDOFF-dark-glass.md says hosted at ichbleibhier.github.io; index.html says the app lives under /ShowcaseE26/). **Confirm the live address**; it is one constant.
2. **Copy.** No clipboard package is installed (expo-clipboard is not in mobile/package.json; I could not add packages). So "Copy" is the system share sheet's own Copy, and the link text is selectable (press and hold). If you want a one-tap Copy button, add `expo-clipboard` and call it in `send`.
3. The list of live links is fetched when the sheet opens and held in the sheet (the web keeps it in `S.shareSeen`; not persisted here, since state is read-only for me). It is reloaded after every create and revoke.
4. Label: the Worker accepts a label; the web sends "" and so does this.
5. Settings still uses the old look elsewhere; the new row is editorial (HairlineRow) so it will sit right once the Settings lane migrates the page. If that lane replaces the page, keep `open-share` and `<ShareSheet visible onClose />`.
6. Not run on an iPhone: the system share sheet, haptics and blur are untested on device.
