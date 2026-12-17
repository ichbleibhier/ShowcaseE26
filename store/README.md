# ELEMENT 26 store documents

Drafts for the iPhone app on `claude/native-mobile`, reviewed against source on 6 December 2026. The owner must approve the legal text and verify the final release build. Sources: `handoff/PARALLEL.md` (L3 brief); `docs/native/ASSESSMENT.md` (store blockers); `mobile/app.json`.

- [Privacy policy](privacy-policy.md)
- [Terms](terms.md)
- [Account deletion](account-deletion.md)
- [Apple App Privacy answers](app-privacy-answers.md)
- [Privacy manifest notes](privacy-manifest-notes.md): the manifest itself is `ios.privacyManifests` in `mobile/app.json`, tested by `mobile/__tests__/privacy.test.ts`
- [App Store listing draft](app-store-listing.md) — new owner fields: `[OWNER TO FILL: App Review test account ID and recovery key with a sample plan and sample sessions]`; `[OWNER TO FILL: public support URL with contact information]`; `[OWNER TO FILL: public marketing URL, or omit this optional field]`; `[OWNER TO FILL: copyright year and rights holder]`.

## Every owner placeholder

1. `[OWNER TO FILL: publisher legal name and data-controller identity]`
2. `[OWNER TO FILL: publisher postal address and jurisdiction]`
3. `[OWNER TO FILL: privacy and support contact email or URL]`
4. `[OWNER TO FILL: public privacy policy URL]`
5. `[OWNER TO FILL: public account deletion instructions URL]`
6. `[OWNER TO FILL: policy effective date]`
7. `[OWNER TO FILL: governing law and dispute venue]`
8. `[OWNER TO FILL: minimum user age and any age restrictions]`
9. `[OWNER TO FILL: retention and backup deletion period for account data]`
10. `[OWNER TO FILL: Cloudflare operational log and IP-address retention]`
11. `[OWNER TO FILL: final iPhone feature and SDK inventory before submission]`
12. `[OWNER TO FILL: final App Store Connect privacy answers after release-build audit]`
13. `[OWNER TO FILL: final PrivacyInfo.xcprivacy after required-reason API and SDK audit]` (manifest drafted in `mobile/app.json`; no iOS build checked yet)
14. `[OWNER TO FILL: decide whether to declare Health and Crash Data in the manifest]` (see `privacy-manifest-notes.md`)
15. `[OWNER TO FILL: confirm the release build excludes dev-client code]`

The account record and data blob have no TTL in `proxy/accountworker.js`.

**Refreshed 9 December 2026 (lane QP).** The phone now has a plan builder and plan import, the Research tab, coach share links and local reminders (see the policy's feature paragraph). The earlier drafts said these were web-only; the policy, terms, listing, privacy answers and manifest notes now match the code. Still the owner's: every placeholder above, the final App Store Connect answers (plan import to Google Gemini is the one to look at twice), and a check of the release build. Nothing has been submitted.

## Refreshed 17 December 2026 (the release migration)

The web-to-native migration is finished: 62 of the 64 portable screens are built, and the two that
are not are blocked on owner decisions 9 and 11, not on work (`docs/native/FEATURE-GAPS.md`). What
that means for these documents:

**Nothing in them needs rewriting for it.** The screens added in the migration (the priority-block
flow, the plan check, the glossary, the release notes, the support export, the set-aside-records
report, the bar and sides sheets, the body fixes) all read and write data the policy already
describes, and not one of them added a dependency. `mobile/package.json` holds the same packages it
held on 9 December, so the SDK inventory behind placeholder 11 and the required-reason API audit
behind 13 are unchanged, and `mobile/__tests__/privacy.test.ts` still passes against the answers.

Two things the release notes are worth a second look for: the phone now carries the web's own `NEWS`,
read off the engine, and one entry of it ("Element 26 is moving") is dropped on the phone because it
tells a reader on the website to download their data before the site closes. If the App Store listing
or the review notes ever quote the release notes, quote the phone's, not the web's.

**Placeholder 15** (confirm the release build excludes dev-client code) can be answered from the
source, though not yet from a build: nothing under `mobile/src` imports `expo-dev-client`, the
`production` profile in `eas.json` does not set `developmentClient`, and the dev launcher's native
code is compiled for Debug configurations only. It is in `dependencies` rather than
`devDependencies`; moving it would be tidier but changes how EAS resolves the development profile,
and no build has been run here to check that, so it was left alone deliberately.

**Done since the last refresh:** `ITSAppUsesNonExemptEncryption: false` is now in
`ios.infoPlist` (`mobile/app.json`), which is the export-compliance question App Store Connect
otherwise asks on every upload and holds the build for. It is the correct answer rather than a
shortcut: the only cryptography in the app is HTTPS to its own worker and the platform keychain.
`mobile/__tests__/privacy.test.ts` asserts it, so a later edit that drops it fails a test.

Still nothing has been bought, built or submitted.
